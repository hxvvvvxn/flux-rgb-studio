"use strict";

const mutedKeys = new Set();
function setMuted(i, value) {
  if (value) mutedKeys.add(i);
  else mutedKeys.delete(i);
  profile().offKeys = [...mutedKeys];
  leds[i].classList.toggle("mutedLED", value);
}
function askName(label, initial, max, save) {
  const dialog = $("naming"),
    input = $("nameInput");
  $("nameTitle").textContent = label;
  input.value = initial;
  input.maxLength = max;
  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const name = input.value.trim().slice(0, max);
    if (!name) return input.focus();
    dialog.close();
    save(name);
  };
  $("nameCancel").onclick = () => dialog.close();
  dialog.showModal();
  input.select();
}
function newBlank() {
  const p = fresh();
  p.name = "Чистый лист";
  let n = 1;
  while (profiles.some((other) => other.name === p.name))
    p.name = "Чистый лист " + ++n;
  p.stack = [];
  p.active = -1;
  p.background = false;
  p.map = profile().map.slice();
  stopSource();
  if (testing) $("cal").click();
  if (paused) $("pause").click();
  profiles.push(p);
  switchProfile(profiles.length - 1);
  fadeFrom = null;
  if (!$("catalog").hidden) $("catalogClose").click();
  tab(false);
  $("ontoLayer").checked = false;
  notifyUser("Чистый лист · выберите эффект или начните рисовать кистью");
}
function syncDesktop() {
  const p = profile();
  $("lighting").title = p.blackout
    ? "Включить подсветку"
    : "Выключить всю подсветку";
  mutedKeys.clear();
  for (const id of p.offKeys || []) mutedKeys.add(id);
  leds.forEach((el, i) => el.classList.toggle("mutedLED", mutedKeys.has(i)));
  $("unmute").hidden = !mutedKeys.size;
  $("muteSelection").classList.toggle(
    "active",
    [...selected].every((i) => mutedKeys.has(i)),
  );
  $("muteSelection").title = $("muteSelection").classList.contains("active")
    ? "Включить выделенные LED"
    : "Выключить выделенные LED на всех слоях";
  $("useLayer").disabled = !activeLayer().pixels.some(
    (s) => s && !isRoute(s.fx),
  );
  $("useLayer").hidden = !profile().stack.length;

  $("unmute").textContent = "Вкл. все · " + mutedKeys.size;
  $("editing").textContent =
    tool === "base"
      ? "Фон"
      : tool === "brush"
        ? "Кисть"
        : tool === "muteKeys"
          ? "Выключение LED"
          : (activeLayer().name || "Новый слой") +
            "  /  " +
            selected.size +
            " LED";
  if (
    !playMode &&
    !p.blackout &&
    !p.background &&
    !p.stack.length &&
    tool === "select"
  )
    $("hint").textContent =
      "Выберите эффект для выделения или включите кисть для рисования.";
  for (const el of document.querySelectorAll("input[type=range]:not(#hue)"))
    tintRange(el);
}
function tintRange(el) {
  const min = +el.min || 0,
    max = +el.max || 100;
  el.style.setProperty(
    "--amount",
    (100 * (el.value - min)) / (max - min) + "%",
  );
}

function reorderLayer(from, to) {
  const p = profile();
  if (p.stack[from]?.locked || from === to || !p.stack[from] || !p.stack[to])
    return;
  checkpoint();
  const chosen = activeLayer();
  p.stack.splice(to, 0, p.stack.splice(from, 1)[0]);
  p.active = p.stack.indexOf(chosen);
  refresh();
}
let draggedLayer = null;
function bindLayerRow(row, button, index) {
  row.draggable = !profile().stack[index].locked;
  button.ondblclick = () => stackAction("rename");
  row.ondragstart = (e) => {
    if (profile().stack[index]?.locked) return e.preventDefault();
    draggedLayer = index;
    e.dataTransfer.setData("text/plain", String(index));
    e.dataTransfer.effectAllowed = "move";
    row.classList.add("moving");
  };
  row.ondragover = (e) => {
    if (draggedLayer === null || draggedLayer === index) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    row.dataset.drop = draggedLayer < index ? "before" : "after";
  };
  row.ondragleave = (e) => {
    if (!row.contains(e.relatedTarget)) delete row.dataset.drop;
  };
  row.ondrop = (e) => {
    e.preventDefault();
    delete row.dataset.drop;
    if (draggedLayer !== null) reorderLayer(draggedLayer, index);
    draggedLayer = null;
  };
  row.ondragend = () => {
    row.classList.remove("moving");
    for (const r of $("stack").children) delete r.dataset.drop;
    draggedLayer = null;
  };
}
function wantsLayer(e) {
  return e.altKey || $("ontoLayer").checked;
}
function layerStyle(s, id, reaction) {
  const response = reaction || id === 10 || id === 11;
  return {
    ...defaults,
    colors: s.colors.some((c) => c !== "#000000") ? s.colors : defaults.colors,
    speed: s.speed || defaults.speed,
    angle: reaction && id === 32 ? 0 : s.angle,
    size: s.size,
    level: s.level || 90,
    ...(reaction
      ? {
          fx: 9,
          react: id,
          only: true,
          trigger: s.trigger,
          decay: s.decay,
          power: s.power || 100,
          accent: s.accent,
        }
      : { ...motionChange(id), react: 0 }),
    blend: response || id !== 9 ? "screen" : "normal",
    opacity: 100,
  };
}
function previewLayer(id, reaction, i) {
  const base = prepare(layerStyle(config(), id, reaction));
  base.under = compiled[i];
  return base;
}
function addEffectLayer(id, reaction) {
  if (profile().stack.length >= limitLayers)
    return notifyUser(
      "Уже 8 слоёв. Удалите один или примените эффект к текущему.",
    );
  const layer = emptyLayer(all.length, reaction ? reactions[id] : fxName(id));
  const style = layerStyle(config(), id, reaction);
  for (const i of selected) layer.pixels[i] = structuredClone(style);
  checkpoint();
  profile().stack.push(layer);
  activate(profile().stack.length - 1);
  if (reaction || [10, 11].includes(id)) $("demo").click();
}

// Swatches sample the same color function as the LEDs. Only the hovered tile animates.
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const swatchThemes = Object.values(presets);
let hoveredTile = null,
  swatchTime = 0;
function effectTile(b, id, name, reaction) {
  const canvas = add(b, "canvas");
  canvas.width = 156;
  canvas.height = 52;
  canvas.setAttribute("aria-hidden", "true");
  add(b, "span", name);
  b.title = name + " · Alt + клик — отдельный слой";
  const colors =
    !reaction && id >= 36
      ? fxPalette(id)
      : swatchThemes[(id * 5 + (reaction ? 3 : 0)) % swatchThemes.length];
  const cfg = prepare({
    ...defaults,
    colors,
    level: 100,
    fx: reaction ? 9 : id,
    react: reaction ? id : 0,
    only: reaction,
    accent: reaction && [1, 2, 3, 4, 7, 8].includes(id) ? colors[0] : null,
  });
  const ctx = canvas.getContext("2d");
  function render(t) {
    ctx.clearRect(0, 0, 156, 52);
    const hits = [
      {
        time: 0,
        up: reaction && id >= 31 ? 0.92 : 0.22,
        x: 8,
        y: 2.5,
        ids: [38, 39],
      },
    ];
    if (reaction && pairedEffect(id))
      hits.push({ time: 0.05, up: 0.9, x: 2, y: 2.5, ids: [28] });
    for (let x = 0; x < 26; x++) {
      let rgb = [0, 0, 0];
      for (let y = 0; y < 3; y++) {
        const c = color(
          cfg,
          { x: 0.5 + x * 0.6, y: 1.5 + y },
          y * 26 + x,
          t,
          hits,
        );
        rgb = rgb.map((v, k) => Math.max(v, c[k]));
      }
      const intensity = Math.max(...rgb) / 255;
      const h =
        5 + intensity * (26 + 13 * wave((x / 26) * ((id % 4) + 1) + t * 0.6));
      ctx.fillStyle =
        intensity < 0.04 ? "#4a4b51" : "rgb(" + rgb.join(",") + ")";
      ctx.beginPath();
      ctx.roundRect(1 + x * 6, (52 - h) / 2, 4, h, 2);
      ctx.fill();
    }
  }
  const initial = reaction || id === 10 || id === 11 ? 0.16 : 0.53 + id * 0.14;
  b.paintTile = render;
  render(initial);
  b.addEventListener("pointerenter", () => {
    hoveredTile = { render, start: performance.now() };
  });
  b.addEventListener("pointerleave", () => {
    if (hoveredTile?.render === render) hoveredTile = null;
    render(initial);
  });
}
function animateTiles(now) {
  if (paused || now - swatchTime < 80 || !$("catalog").hidden || $("lab").open)
    return;
  swatchTime = now;
  if (hoveredTile)
    hoveredTile.render(((now - hoveredTile.start) / 1000) % 1.65);
  else if (!reduceMotion.matches) {
    const active = (reactTab ? $("reactGrid") : $("effects")).querySelector(
      ".active",
    );
    active?.paintTile?.(reactTab ? (now / 1000) % 2 : now / 1000);
  }
}
function catalogShape(btn, item, styles = recipe(board,item)) {
  const canvas = add(btn, "canvas");
  canvas.width = 236;
  canvas.height = 84;
  canvas.setAttribute("aria-hidden", "true");
  const c = canvas.getContext("2d"),
    settings = styles.map(prepare);
  const origin = board.lamps[board.keys.find((k) => k.code === "KeyG").ids[0]];
  function draw(time) {
    for (const k of board.keys) {
      const i = k.ids[0],
        s = settings[i];
      const rgb = color(s, board.lamps[i], i, time, [
        { time: 0, up: 0.22, x: origin.x, y: origin.y, ids: [i] },
      ]);
      c.fillStyle =
        Math.max(...rgb) < 12 ? "#36383c" : "rgb(" + rgb.join(",") + ")";
      c.beginPath();
      c.roundRect(
        2 + k.x * 14.5,
        4 + k.y * (model === "68" ? 15 : 12),
        k.w * 14.5 - 2,
        model === "68" ? 12 : 10,
        2,
      );
      c.fill();
    }
  }
  draw(item.react && item.reel ? (item.pull ? 0.22 : 0.15) : 0.76);
  btn.addEventListener("pointerenter", () => {
    const start = performance.now();
    let last = -100;
    function tick(now) {
      if (!btn.isConnected || !btn.matches(":hover") || paused) return;
      if (now - last > 65) {
        draw(((now - start) % 2200) / 1000);
        last = now;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}
function dressBoard(root, position) {
  root.classList.toggle("centauri", model !== "68");
  if (model === "68") return;
  for (const [cls, x, y, w, h] of [
    ["oled", 15.05, 1.31, 1.91, 1.92],
    ["dial", 15.97, 3.37, 0.91, 0.91],
    ["switchcap", 16.05, 4.43, 0.75, 0.75],
  ]) {
    const el = add(root, "div", "", "trim " + cls);
    position(el, x, y, w, h);
    if (cls === "oled")
      el.innerHTML =
        '<svg viewBox="0 0 36 34" fill="none" stroke="currentColor" stroke-width="3"><path d="M3 30 18 4l15 26H14l4-7h4l-4-7-8 14"/></svg>';
  }
}
function iconButton(id, path, title) {
  const b = $(id);
  b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
  if (title) b.title = title;
  b.setAttribute("aria-label", b.title);
}
function showPause() {
  iconButton(
    "pause",
    paused ? "M7 4v16l13-8Z" : "M8 5v14m8-14v14",
    paused ? "Продолжить" : "Пауза",
  );
}
function searchActions() {
  const commands = [];
  function addAction(type, name, run) {
    commands.push({ type, name, run });
  }
  for (const [id, title] of Object.entries({
    trialOpen: "Быстрый режим",
    openLab: "Конструктор эффектов",
    blank: "Пустой профиль",
    newLayer: "Добавить слой",
    brush: "Кисть",
    erase: "Ластик",
    muteKeys: "Выключить клавиши",
    lighting: "Включить / выключить подсветку",
    caseOpen: "Корпус",
    routeOpen: "Маршрут",
    play: "Тест клавиш",
    focusMode: "Фокус",
    files: "Импорт и экспорт",
    save: "Копия профиля",
    clear: "Очистить всё",
  })) {
    if (!$(id).disabled) addAction("Действие", title, () => $(id).click());
  }
  for (const [i, l] of profile().stack.entries())
    addAction("Слой", l.name, () => activate(i));
  for (const [i, p] of profiles.entries())
    addAction("Профиль", p.name, () => switchProfile(i));
  for (const [i, id] of motionIds.entries())
    addAction("Эффект", fxName(id), (e) => {
      $("motionTab").click();
      $("effects").children[i].onclick(e);
    });
  reactions.slice(1).forEach((name, i) =>
    addAction("Отклик", name, (e) => {
      $("reactionTab").click();
      $("reactGrid").children[i].onclick(e);
    }),
  );
  for (const item of [...reel, ...scenes, ...pictures, ...trails])
    addAction("Пресет", item.name, () => {
      $("catalogClose").click();
      $("preset").value = item.name;
      $("preset").dispatchEvent(new Event("change"));
    });
  return commands;
}
function openSearch() {
  if (drag || document.querySelector("dialog[open]")) return;
  const commands = searchActions(),
    box = $("searchBox"),
    input = $("lookup"),
    list = $("matches");
  let index;
  const move = (n) => {
    if (!list.children.length) return;
    index = (n + list.children.length) % list.children.length;
    [...list.children].forEach((el, i) =>
      el.classList.toggle("active", index === i),
    );
    list.children[index].scrollIntoView({ block: "nearest" });
  };
  function render() {
    const q = input.value.toLowerCase().trim().replaceAll("ё", "е");
    list.replaceChildren();
    index = 0;
    const match = commands.filter((c) =>
      (c.name + " " + c.type).toLowerCase().replaceAll("ё", "е").includes(q),
    );
    match.sort(
      (a, b) =>
        Number(b.name.toLowerCase().startsWith(q)) -
        Number(a.name.toLowerCase().startsWith(q)),
    );
    for (const cmd of match) {
      const b = add(list, "button", cmd.name);
      add(b, "small", cmd.type);
      b.onclick = (e) => {
        box.close();
        cmd.run(e);
      };
    }
    if (!match.length) list.textContent = "Ничего не найдено";
    move(0);
  }
  input.oninput = render;
  input.value = "";
  input.onkeydown = (e) => {
    if (["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) {
      e.preventDefault();
      if (e.key === "Enter") list.children[index]?.onclick(e);
      else move(index + (e.key === "ArrowDown" ? 1 : -1));
    }
  };
  box.showModal();
  render();
  input.focus();
}
function deskShortcut(e) {
  if ($("searchBox").open || $("naming").open) return true;
  if (
    drag ||
    document.querySelector("dialog[open]") ||
    e.target.matches(
      "input[type=text],input[type=search],input[type=number],textarea",
    )
  )
    return false;
  if (e.key === "Escape" && !$("catalog").hidden) {
    $("catalogClose").click();
    return true;
  }
  if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") {
    e.preventDefault();
    openSearch();
    return true;
  }
  if (playMode || testing || e.repeat) return false;
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === "KeyN") {
    e.preventDefault();
    $("newLayer").click();
    return true;
  }
  return false;
}
function paintLikeLayer() {
  const layer = activeLayer();
  const src =
    [...selected]
      .map((i) => layer.pixels[i])
      .find((s) => s && !isRoute(s.fx)) ||
    layer.pixels.find((s) => s && !isRoute(s.fx));
  if (!src) return;
  brush = structuredClone(src);
  delete brush.part;
  $("ontoLayer").checked = false;
  changeTool("brush");
  notifyUser("В кисти · " + fxName(brush.fx) + " · ПКМ стирает мазок");
}
function setupDesktop() {
  $("useLayer").onclick = paintLikeLayer;
  $("muteSelection").onclick = () => {
    checkpoint();
    const off = ![...selected].every((i) => mutedKeys.has(i));
    for (const id of selected) setMuted(id, off);
    refresh();
  };

  $("blank").onclick = newBlank;
  $("firstLayer").onclick = () => $("newLayer").click();
  $("ontoLayer").onchange = () => {
    if ($("ontoLayer").checked && tool !== "select") changeTool("select");
    endPreview();
  };
  $("unmute").onclick = () => {
    checkpoint();
    profile().offKeys = [];
    refresh();
  };
  $("find").onclick = openSearch;
  $("searchEnd").onclick = () => $("searchBox").close();
  for (const id of ["motionTab", "reactionTab"])
    $(id).addEventListener("click", () => $("catalogClose").click());
  iconButton(
    "muteSelection",
    "M12 2v10M6 5a9 9 0 1 0 12 0",
    "Выключить выделенные LED на всех слоях",
  );
  iconButton(
    "undo",
    "M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2",
    "Отменить · Ctrl + Z",
  );
  iconButton(
    "redo",
    "m15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2",
    "Повторить · Ctrl + Y",
  );
  iconButton("raise", "m5 15 7-7 7 7");
  iconButton("lower", "m5 9 7 7 7-7");
  iconButton("rename", "m16 4 4 4m-6-2 4-4 4 4L8 20l-6 2 2-6Z");
  iconButton("deleteLayer", "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7");
  iconButton("newLayer", "M5 12h14M12 5v14", "Добавить слой");
  showPause();
  document.addEventListener("input", (e) => {
    if (e.target.type === "range") tintRange(e.target);
  });
  for (const [id, caption] of [
    ["play", "Тест клавиш"],
    ["focusMode", "Фокус"],
    ["routeOpen", "Маршрут"],
    ["clear", "Очистить"],
    ["muteKeys", "Выключить клавиши"],
  ])
    $(id).ariaLabel = caption;
}
