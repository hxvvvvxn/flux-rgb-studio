"use strict";
const caseZones = ["Слева", "Панель", "Справа"];
const caseModes = {
  layers: "По слоям",
  off: "Выключено",
  solid: "Цвет",
  breath: "Дыхание",
  spectrum: "Радуга",
  pulse: "От нажатия",
  aurora: "Аврора Pro",
  flow: "Поток RGB",
  holo: "Голограмма",
  pull: "Притяжение",
  silver: "Ртуть",
  ice: "Сияние льда",
};
const percent = (v) => Number.isInteger(v) && v >= 0 && v <= 100;
function validCase(zones) {
  return (
    zones === undefined ||
    (Array.isArray(zones) &&
      zones.length === 3 &&
      zones.every(
        (s) =>
          s &&
          Object.hasOwn(caseModes, s.mode) &&
          validHex(s.color) &&
          percent(s.level) &&
          percent(s.speed),
      ))
  );
}
const defaultCase = () =>
  ["#ff7848", "#6b73ff", "#ff7848"].map((color) => ({
    mode: "layers",
    color,
    level: 100,
    speed: 45,
  }));
let caseDots = [],
  caseStyles = [],
  caseRows = [],
  caseCounts = [];

// Preserve the unmapped bank. Append only the LEDs from a validated Hive map.
function extendBank(id, extra) {
  const raw = readBank("prism.v1." + id);
  if (!raw) return null;
  const bank = checkBank("prism.v1." + id, JSON.parse(raw));
  for (const p of bank.profiles) {
    const recipeItem = [...reel, ...pictures, ...scenes, ...trails].find(
      (r) => r.name === p.piece,
    );
    const settings = recipeItem && recipe(board, recipeItem);
    for (const lamp of extra) {
      const i = p.settings.length;
      p.map.push(i);
      p.settings.push(structuredClone(settings?.[i] ?? p.settings[0]));
      for (const layer of p.stack) layer.pixels.push(null);
      for (const f of p.clip?.frames || []) f.rgb += "000000";
    }
  }
  return JSON.stringify(bank);
}

function layoutCase(root, position) {
  caseDots = [];
  caseCounts = caseZones.map(
    (zone) => board.lamps.filter((l) => l.zone === zone).length,
  );
  $("casePanel").hidden = true;
  $("caseOpen").setAttribute("aria-expanded", "false");
  if (model === "68" || housing) return;
  // These are display samples only. They are never added to board.lamps or the USB map.
  caseZones.forEach((zone, j) => {
    const rear = j === 1,
      n = rear ? 48 : 18;
    for (let k = 0; k < n; k++) {
      const part = (k + 0.5) / n;
      const x = rear ? part * 16 : j === 0 ? -0.25 : 16.25;
      const y = rear ? -0.52 : part * 6.2;
      const w = rear ? 0.31 : 0.16,
        h = rear ? 0.48 : 0.31;
      const dot = add(root, "i", "", "caseDot");
      position(dot, casePosition(x, zone, false) - w / 2, y - h / 2, w, h);
      dot.dataset.zone = j;
      dot.onclick = () => {
        if (!testing && !playMode && !choosingCenter) focusZone(j);
      };
      dot.title = zone + " · макет";
      const closest = board.lamps.reduce(
        (a, l, i) =>
          Math.hypot(l.x - x, l.y - y) <
          Math.hypot(board.lamps[a].x - x, board.lamps[a].y - y)
            ? i
            : a,
        0,
      );
      caseDots.push({ dot, closest, l: { x, y, zone } });
    }
  });
}
function outputRGB(l, i, cfg, events) {
  const p = profile();
  if (
    p.blackout ||
    p.master === 0 ||
    p.disabled.includes(l.zone) ||
    (board.lamps[i] === l && mutedKeys.has(i))
  )
    return [0, 0, 0];
  const zone = caseStyles[caseZones.indexOf(l.zone)];
  if (zone?.mode === "off") return [0, 0, 0];
  if(home.open && soloLayer && solo()) {
    if(board.lamps[i]!==l)return darkPixel;
    return renderPixel(cfg,i,events).map(v=>Math.round(v*p.master/100));
  }
  if (home.sample) {
    if (l.zone !== "Клавиши") return darkPixel;
    return renderPixel(home.sample[i], i, events).map(v=>Math.round(v*p.master/100));
  }
  const separate = zone && zone.mode !== "layers";
  const external =
    board.lamps[i] === l && (!separate || p.syncCase) && sequenceRGB?.[i];
  const rgb =
    external ||
    (separate ? color(zone, l, i, clock, events) : renderPixel(cfg, i, events));
  const scale =
    (p.master * (zone && (!separate || external) ? zone.level : 100)) / 10000;
  return scale === 1 ? rgb : rgb.map((v) => Math.round(v * scale));
}
function renderCasePreview(previewHits) {
  for (const { dot, closest, l } of caseDots) {
    const rgb = testing
      ? [0, 0, 0]
      : outputRGB(
          l,
          closest,
          preview?.cfg[closest] ?? demoBrush?.s ?? compiled[closest],
          preview?.cfg[closest] ? previewHits : hits,
        );
    const css = "rgb(" + corrected(rgb).join(",") + ")";
    if (dot.rgb !== css) {
      dot.style.setProperty("--rgb", css);
      dot.classList.toggle("unlit", !rgb.some(Boolean));
      dot.rgb = css;
    }
  }
}
function renderCase() {
  const p = profile(),
    mapped = model === "68" || housing;
  const states = p.shell ?? defaultCase();
  $("caseHelp").hidden = !!mapped;
  $("caseStatus").textContent = mapped
    ? "По карте · " + caseCounts.reduce((a, b) => a + b, 0) + " LED"
    : "Макет · USB управляет только клавишами";
  $("caseOpen").querySelector("small").textContent = mapped
    ? "3 зоны"
    : "Макет";
  $("mapOpen").disabled = $("hive").disabled;
  caseStyles = states.map((s, i) => {
    const { mode, level, speed, color: hex } = s;
    const row = caseRows[i];
    row.mode.value = mode;
    row.color.value = hex;
    row.level.value = level;
    row.speed.value = speed;
    row.light.value = level + "%";
    row.rate.value = speed + "%";
    const muted = p.disabled.includes(caseZones[i]);
    row.count.textContent = muted
      ? "Зона отключена"
      : mapped
        ? caseCounts[i] + " LED"
        : "Макет";
    row.color.disabled = !["solid", "breath", "pulse"].includes(mode);
    row.speed.disabled = ["layers", "off", "solid"].includes(mode);
    row.level.disabled = mode === "off";
    const effect =
      {
        spectrum: 36,
        breath: 4,
        aurora: 56,
        flow: 54,
        holo: 55,
        silver: 57,
        ice: 58,
      }[mode] ?? 9;
    return prepare({
      ...defaults,
      mode,
      fx: effect,
      level,
      speed,
      angle: i === 1 ? 0 : 90,
      react: mode === "pulse" ? 23 : mode === "pull" ? 31 : 0,
      only: mode === "pulse" || mode === "pull",
      colors: effect >= 36 ? fxPalette(effect) : [hex, hex, hex],
    });
  });
}
function setupCase() {
  function open(on) {
    $("casePanel").hidden = !on;
    $("caseOpen").setAttribute("aria-expanded", on);
    setZoneFocus(null);
    if (on) {
      renderCase();
      document.querySelector(".panels").scrollTop = 0;
    }
  }
  $("caseOpen").onclick = () => open($("casePanel").hidden);
  $("caseClose").onclick = () => open(false);
  $("copyPath").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("cachePath").textContent);
      notifyUser("Путь скопирован");
    } catch {
      window.getSelection().selectAllChildren($("cachePath"));
      notifyUser("Нажмите Ctrl+C");
    }
  };
  $("mapOpen").onclick = () => $("hive").click();
  $("matchSides").onclick = () => {
    checkpoint();
    const settings = (profile().shell ??= defaultCase());
    settings[2] = structuredClone(settings[0]);
    const disabled = profile().disabled.filter((z) => z !== "Справа");
    if (disabled.includes("Слева")) disabled.push("Справа");
    profile().disabled = disabled;
    renderRail();
    store();
  };
  $("caseReset").onclick = () => {
    checkpoint();
    delete profile().shell;
    renderCase();
    store();
  };
  ["Левый бок", "Задняя панель", "Правый бок"].forEach((title, i) => {
    const card = add($("caseRows"), "div", "", "caseCard");
    const head = add(card, "div", "", "line");
    add(head, "strong", title);
    const count = add(head, "small");
    const group = add(card, "div", "", "line");
    const mode = add(group, "select"),
      color = add(group, "input");
    for (const [id, name] of Object.entries(caseModes))
      mode.add(new Option(name, id));
    color.type = "color";
    function bind(el, key, label) {
      el.id = "case-" + key + "-" + i;
      el.setAttribute("aria-label", title + " · " + label);
      let moving = false;
      el.oninput = () => {
        if (!moving) checkpoint();
        moving = true;
        const settings = (profile().shell ??= defaultCase());
        settings[i][key] = el.type === "range" ? Number(el.value) : el.value;
        renderCase();
        store();
      };
      el.onchange = () => (moving = false);
    }
    bind(mode, "mode", "Эффект");
    bind(color, "color", "Цвет");
    function slider(label, key) {
      const holder = add(card, "label", label);
      const el = add(holder, "input");
      el.type = "range";
      el.min = 0;
      el.max = 100;
      bind(el, key, label);
      return [el, add(holder, "output")];
    }
    const [level, light] = slider("Яркость", "level"),
      [speed, rate] = slider("Скорость", "speed");
    caseRows.push({ mode, color, count, level, speed, light, rate });
  });
}

function collectionLayer(item) {
  const settings = recipe(board, item);
  const layer = emptyLayer(all.length, item.name);
  for (const i of selected)
    layer.pixels[i] = {
      ...settings[i],
      blend: settings[i].only ? "screen" : "normal",
    };
  return layer;
}

function setupCatalog() {
  const categories = [
    ["Захват RGB", pullScenes],
    ["Из ролика", firstReel],
    ["Сцены", scenes],
    ["Рисунки", pictures],
    ["Маршруты", trails],
  ];
  const stock = categories.flatMap((c) => c[1]);
  const starIndex = categories.length;
  categories.push(["★", []], ["Недавние", []]);
  let category = 0;
  function show(on) {
    endPreview();
    $("catalogOpen").setAttribute("aria-expanded", on);
    $("catalog").hidden = !on;
    if (on) draw();
  }
  function draw() {
    endPreview();
    const favorites = readNames("stars");
    for (const [idx, names] of [
      [starIndex, favorites],
      [starIndex + 1, readNames("history")],
    ]) {
      const list = names
        .map((n) => stock.find((item) => item.name === n))
        .filter(Boolean);
      categories[idx][1] = list;
      $("categories").children[idx].textContent =
        categories[idx][0] + " · " + list.length;
    }
    const q = $("query").value.trim().toLowerCase();
    [...$("categories").children].forEach((btn, i) =>
      btn.classList.toggle("active", !q && category === i),
    );
    const list = q
      ? stock.filter((item) => item.name.toLowerCase().includes(q))
      : categories[category][1];
    const root = $("choices");
    root.replaceChildren();
    if (!list.length) add(root, "small", "Ничего не найдено");
    for (const item of list) {
      const btn = add(root, "button");
      const strip = add(btn, "i");
      catalogShape(btn, item);
      const star = add(
        btn,
        "b",
        favorites.includes(item.name) ? "★" : "☆",
        "star",
      );
      star.title = "Избранное";
      star.tabIndex = 0;
      star.setAttribute("role", "button");
      star.setAttribute("aria-label", "Избранное · " + item.name);
      star.onclick = (e) => {
        e.stopPropagation();
        toggleStar(item.name);
        draw();
      };
      star.onkeydown = (e) => {
        if (["Enter", " "].includes(e.key)) {
          e.preventDefault();
          star.click();
        }
      };
      strip.style.background =
        "linear-gradient(100deg," +
        (item.fx >= reelStart
          ? ["#ff413c", "#ffdb37", "#00dd79", "#5198ff", "#bc55ff"]
          : item.colors
        ).join(",") +
        ")";
      add(btn, "span", item.name);
      add(
        btn,
        "small",
        item.pull && item.react
          ? reactions[item.react]
          : item.reel && item.react
            ? "При нажатии"
            : fxName(item.fx),
      );
      if (item.reel)
        btn.title = "Alt + клик — на новый слой в пределах выделения";
      btn.classList.toggle("active", profile().piece === item.name);
      btn.onpointerenter = (e) => {
        if (e.pointerType === "touch" || testing || paused) return;
        endPreview();
        const layer = item.reel && wantsLayer(e) ? collectionLayer(item) : null;
        const origin =
          layer && selected.size !== all.length
            ? selected.values().next().value
            : board.keys.find((k) => k.code === "KeyG").ids[0];
        preview = {
          cfg: layer
            ? layer.pixels.map(
                (s, i) => s && { ...prepare(s), under: compiled[i] },
              )
            : recipe(board, item).map(prepare),
          origin,
          ...board.lamps[origin],
          start: clock,
          example: !!item.react,
          hold: item.pull && !!item.react,
        };
      };
      btn.onpointerleave = endPreview;
      btn.onclick = (event) => {
        show(false);
        if (item.reel && wantsLayer(event)) {
          if (profile().stack.length >= limitLayers)
            return notifyUser(
              "Уже 8 слоёв. Удалите один, чтобы добавить новый.",
            );
          if (testing) $("cal").click();
          const layer = collectionLayer(item);
          checkpoint();
          rememberPreset(item.name);
          profile().stack.push(layer);
          activate(profile().stack.length - 1);
          tab(!!item.react);
          if (item.react) $("demo").click();
          return;
        }
        $("preset").value = item.name;
        $("preset").dispatchEvent(new Event("change"));
        if (item.reel && !item.pull && item.react)
          notifyUser("Нажмите клавишу для вспышки");
      };
    }
  }
  categories.forEach(([label, list], i) => {
    add($("categories"), "button", label + " · " + list.length).onclick =
      () => {
        category = i;
        $("query").value = "";
        draw();
      };
  });
  $("catalogOpen").onclick = () => show($("catalog").hidden);
  $("catalogClose").onclick = () => show(false);
  $("query").oninput = draw;
  $("query").onkeydown = (e) => {
    if (e.key === "Escape") show(false);
  };
}
function setupConsole() {
  setupCase();
  setupCatalog();
  $("lighting").onclick = () => {
    checkpoint();
    profile().blackout = !profile().blackout;
    refresh();
  };
  $("darken").onclick = () => {
    const mask = {
      ...defaults,
      fx: 9,
      react: 0,
      level: 100,
      colors: ["#000000", "#000000", "#000000"],
    };
    if (tool === "base") edit({ ...mask, only: false });
    else paintSelection(mask);
  };
  $("layerBlend").onchange = (e) => {
    checkpoint();
    if (e.target.value) activeLayer().blend = e.target.value;
    else delete activeLayer().blend;
    refresh();
  };
  let adjusting = false;
  $("layerOpacity").oninput = (e) => {
    if (!adjusting) checkpoint();
    adjusting = true;
    activeLayer().opacity = +e.target.value;
    for (const i of all) compile(i);
    $("layerVal").value = activeLayer().opacity + "%";
    store();
  };
  $("layerOpacity").onchange = () => (adjusting = false);
}
function renderConsole() {
  const p = profile(),
    enabled = !p.blackout;
  $("lighting").setAttribute("aria-checked", enabled);
  $("lighting").querySelector("span").textContent = enabled
    ? "Свет включён"
    : "Без подсветки";
  $("board").classList.toggle("dark", !enabled);
  $("layerLevel").hidden = tool === "base";
  $("layerBlend").value = activeLayer().blend ?? "";
  $("blend").disabled = !!activeLayer().blend;
  $("blend").title = activeLayer().blend
    ? "Режим задаётся для всего слоя. Выберите «По настройкам LED» в панели слоёв."
    : "Наложение выделенных LED";
  $("layerOpacity").value = activeLayer().opacity ?? 100;
  $("layerVal").value = $("layerOpacity").value + "%";
  if (!enabled)
    $("hint").textContent =
      "Подсветка выключена. Включите свет в верхнем меню, чтобы увидеть изменения.";
  else if (tool !== "base" && !activeLayer().enabled)
    $("hint").textContent =
      "Слой скрыт. Чтобы увидеть правки, нажмите на глаз рядом с его названием.";
  renderCase();
}
