"use strict";

// The main workspace edits the same profile and uses the same output path as Pro.
// Merely browsing a section must not write, select a layer or simulate a hit.
const home = {
  open: false,
  page: "light",
  category: 0,
  zone: 1,
  hex: "#ff734b",
  pen: "color",
  query: "",
  isolate: false,
  selectedResponse: null,
};
const homePages = {
  light: ["Подсветка", "M2 12h3l3-9 5 18 3-13 3 4h3"],
  response: ["При нажатии", "M4 5h16v13H4z M8 10v4h8v-4 M12 2v5"],
  themes: ["Темы", "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"],
  ink: ["Закраска", "M9 14 18 3q4-2 3 3L11 16 M4 17q2-5 6-1t-8 5z"],
  shell: ["Корпус", "M3 8h18v9H3z M6 4h12 M6 21h12"],
  layers: ["Слои", "M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5"],
  profiles: ["Профили", "M3 5h6l2 2h10v13H3z M7 12h10 M7 16h6"],
  device: ["Устройство", "M2 5h20v14H2z M6 9h1m4 0h1m4 0h1M7 15h10"],
};
const homeThemes = [
  ["Сцены", scenes],
  ["Рисунки", pictures],
  ["RGB", reel],
  ["Маршруты", trails],
  ["Зоны", areaStarters],
];
const homeColors = [
  "#ff5544",
  "#ff9c36",
  "#ffda54",
  "#7bea72",
  "#22ebba",
  "#30caff",
  "#536dff",
  "#aa72ff",
  "#ff55ac",
  "#ffffff",
];
const homeReact = (s) => s && (s.fx === 10 ? 1 : s.fx === 11 ? 2 : s.react);
const homeTiles = new Map();
const homeInk = () => profile().stack.find((l) => l.role === "paint");
const homePure = (l) =>
  l.pixels.some(homeReact) &&
  l.pixels.every((s) => !s || s.only || [10, 11].includes(s.fx));
function homeResponses() {
  const p = profile(),
    list = p.stack.filter(homePure);
  if (p.background && p.settings.some(homeReact))
    list.unshift({ base: true, pixels: p.settings, enabled: true });
  return list;
}
function homeTarget() {
  const list = homeResponses();
  return (
    list.find(
      (l) =>
        l === home.selectedResponse || (l.base && home.selectedResponse?.base),
    ) ||
    list.find((l) => l.enabled) ||
    list[0]
  );
}
function homeDescribe(styles, response) {
  const names = new Set();
  for (const s of styles) {
    if (!s || !s.level || s.opacity === 0) continue;
    if (response && homeReact(s)) names.add(reactions[homeReact(s)]);
    if (!response && !s.only && ![10, 11].includes(s.fx))
      names.add(fxName(s.fx));
  }
  return [...names];
}
const homeNames = (names) =>
  names.length
    ? names[0] + (names.length > 1 ? " +" + (names.length - 1) : "")
    : "Выкл.";
function homeNote(message) {
  $("homeNote").textContent = message;
}
function homeGuard(layer) {
  if (layer?.locked) {
    homeNote("Слой защищён. Снимите защиту в разделе «Слои».");
    return false;
  }
  if (!layer && profile().stack.length >= limitLayers) {
    homeNote("Заняты все 8 слоёв. Освободите один в разделе «Слои».");
    return false;
  }
  return true;
}
function homeEdit(fn, record = true, rebuild = true) {
  if (record) checkpoint();
  fn(profile());
  fadeFrom = null;
  home.quiet = !rebuild;
  try {
    refresh();
  } finally {
    home.quiet = false;
  }
}
// A legacy background may contain a reaction. Extract it lazily, preserving
// each pixel's palette and timing, before changing either half independently.
function homeExtract(p) {
  if (!p.background || !p.settings.some(homeReact)) return null;
  const layer = emptyLayer(all.length, "При нажатии");
  layer.pixels = p.settings.map((s) =>
    homeReact(s)
      ? { ...s, fx: 9, react: homeReact(s), only: true, blend: "screen" }
      : null,
  );
  p.settings = p.settings.map((s) =>
    homeReact(s)
      ? {
          ...s,
          fx: [10, 11].includes(s.fx) ? 9 : s.fx,
          level: s.only || [10, 11].includes(s.fx) ? 0 : s.level,
          only: false,
          react: 0,
        }
      : s,
  );
  p.stack.push(layer);
  p.active = p.stack.length - 1;
  return layer;
}
function homeLight(changes, record = true, rebuild = true) {
  const zone = currentArea();
  if (zone) return areaEdit(zone, changes, record, rebuild);
  const p = profile();
  if (p.background && p.settings.some(homeReact) && !homeGuard(null)) return;
  homeEdit(
    (p) => {
      const layer = homeExtract(p);
      if (layer) home.selectedResponse = layer;
      if (changes === null) {
        p.background = false;
        return;
      }
      const source = p.settings.find((s) => s.level && !s.only) || defaults;
      if (changes.fx != null) {
        delete p.piece;
        const style = {
          ...defaults,
          ...motionChange(changes.fx),
          react: 0,
          level: source.level || 85,
          speed: source.speed,
          size: source.size,
          angle: changes.fx === 60 && source.fx !== 60 ? 90 : source.angle,
          colors:
            changes.fx >= reelStart ? fxPalette(changes.fx) : source.colors,
          reverse: source.reverse,
          trail: source.trail,
          ...changes,
        };
        p.settings = all.map(() => structuredClone(style));
      } else
        p.settings = p.settings.map((s) => ({ ...s, react: 0, ...changes }));
      p.background = true;
    },
    record,
    rebuild,
  );
}
function homeResponse(changes, record = true, rebuild = true) {
  let layer = homeTarget();
  if (!homeGuard(layer?.base ? null : layer)) return;
  homeEdit(
    (p) => {
      if (layer?.base) layer = homeExtract(p);
      if (!layer) {
        layer = emptyLayer(all.length, "При нажатии");
        for (const k of board.keys)
          for (const i of k.ids)
            layer.pixels[i] = {
              ...defaults,
              fx: 9,
              level: 100,
              react: 1,
              only: true,
              blend: "screen",
            };
        p.stack.push(layer);
      }
      home.selectedResponse = layer;
      p.active = p.stack.indexOf(layer);
      layer.enabled = changes !== null;
      if (!changes) return;
      if (changes.react) {
        const name = areaTitle(areaKeys(layer));
        layer.name =
          reactions[changes.react] + (name === "Все" ? "" : " · " + name);
      }
      layer.pixels = layer.pixels.map((s) =>
        s ? { ...s, fx: 9, only: true, blend: "screen", ...changes } : null,
      );
    },
    record,
    rebuild,
  );
}
function homeTheme(item) {
  if (profile().stack.some((l) => l.locked && l.role !== "paint"))
    return homeNote(
      "Тема заменит защищённые слои. Сначала снимите защиту или создайте пустой профиль.",
    );
  if (item.zones) return applyAreaStarter(item);
  homeEdit((p) => {
    resetSequence();
    const ink = homeInk();
    p.stack = ink ? [ink] : [];
    p.active = p.stack.length - 1;
    p.settings = recipe(board, item);
    p.background = true;
    p.piece = item.name;
    home.selectedResponse = homeExtract(p);
    rememberPreset(item.name);
  });
}
// Pick a source and destination without leaving the profile or opening a dialog.
// Only pointer clicks edit groups. Real keys always audition the current routing.
function homeCodes(layer, field) {
  return board.keys
    .filter((k) =>
      field === "source"
        ? !layer.sourceKeys || layer.sourceKeys.includes(k.code)
        : k.ids.some(
            (i) =>
              homeReact(layer.pixels[i]) &&
              (!layer.mask || layer.mask.includes(i)),
          ),
    )
    .map((k) => k.code);
}
function homeRoute(field, codes) {
  let layer = homeTarget();
  if (!layer?.enabled || !homeGuard(layer.base ? null : layer)) return;
  if (!codes.length)
    return homeNote("Оставьте хотя бы одну клавишу или отключите отклик.");
  if (
    field === "source" &&
    codes.length === 1 &&
    pairedEffect(homeReact(layer.pixels.find(homeReact)))
  )
    return homeNote("Для этого отклика нужны две клавиши запуска.");
  homeNote("");
  home.routing = field;
  homeEdit((p) => {
    if (layer.base) layer = homeExtract(p);
    home.selectedResponse = layer;
    p.active = p.stack.indexOf(layer);
    if (field === "source") {
      if (codes.length === board.keys.length) delete layer.sourceKeys;
      else layer.sourceKeys = codes;
    } else {
      // Retain original pixel settings outside the mask for subsequent expansion.
      const sample = layer.pixels.find(homeReact);
      const ids = board.keys
        .filter((k) => codes.includes(k.code))
        .flatMap((k) => k.ids);
      for (const i of ids)
        if (!layer.pixels[i]) layer.pixels[i] = structuredClone(sample);
      layer.mask = ids;
      const currentName = reactions[homeReact(sample)];
      if (layer.name.startsWith(currentName + " · "))
        layer.name = currentName + " · " + areaTitle(areaKeys(layer));
    }
  });
}
function homeRouteKey(k) {
  const codes = homeCodes(homeTarget(), home.routing);
  const next =
    codes.length === board.keys.length
      ? [k.code]
      : codes.includes(k.code)
        ? codes.filter((c) => c !== k.code)
        : [...codes, k.code];
  homeRoute(home.routing, next);
}
function homeRoutePanel(root, layer) {
  const row = add(root, "div", "", "hRouteTabs");
  for (const [field, title] of [
    ["source", "Что запускает"],
    ["target", "Где светится"],
  ]) {
    const codes = homeCodes(layer, field);
    const b = homeButton(
      row,
      "",
      () => {
        home.routing = field;
        homeSync();
      },
      home.routing === field,
    );
    b.dataset.route = field;
    add(b, "b", title);
    add(
      b,
      "small",
      codes.length === board.keys.length
        ? "Все клавиши"
        : codes.length > 6
          ? "Клавиш · " + codes.length
          : keyNames(codes),
    );
  }
  const group = add(root, "div", "", "hOptions");
  const selected = new Set(homeCodes(layer, home.routing));
  for (const [title, re] of [
    ["Все", /.*/],
    ["WASD", /^Key[WASD]$/],
    ["Стрелки", /^Arrow/],
    ["Пробел", /^Space$/],
    ["Цифры", /^Digit/],
  ]) {
    const codes = board.keys.filter((k) => re.test(k.code)).map((k) => k.code);
    homeButton(
      group,
      title,
      () => homeRoute(home.routing, codes),
      codes.length === selected.size && codes.every((c) => selected.has(c)),
    );
  }
  for (const k of board.keys)
    k.caption.parentElement.classList.toggle("routed", selected.has(k.code));
  add(
    root,
    "p",
    "Выберите группу или отметьте клавиши на макете. На физической клавиатуре можно сразу проверить отклик.",
  );
  const actions = add(root, "div", "", "hOptions");
  homeButton(actions, "Проверить", homeDemo);
  homeButton(actions, "К эффектам", () => {
    home.routing = null;
    homeSync(true);
  });
}

function homeDemo() {
  const layer = homeTarget();
  if (!layer?.enabled) return;
  const react = homeReact(layer.pixels.find(homeReact));
  const keys = homeCodes(layer, "target");
  hits = [];
  for (const k of demoCodes({ react, keys, sourceKeys: layer.sourceKeys })) {
    const event = hit(k.ids);
    event.up = clock + 0.78;
  }
}
// Isolated audition is transient. It respects hard mutes, map and master brightness.
function homeSample() {
  home.sample = null;
  if (!home.open || !home.isolate) return;
  const l = homeTarget();
  if (!l?.enabled) return;
  home.sample = all.map((i) => {
    const s = l.pixels[i];
    if (!homeReact(s) || (l.mask && !l.mask.includes(i))) return null;
    return {
      ...prepare({
        ...s,
        fx: 9,
        react: homeReact(s),
        only: true,
        delayMs: l.delayMs || 0,
        durationMs: l.durationMs || 0,
        speed: (s.speed * (l.rate ?? 100)) / 100,
        angle: s.angle + (l.rotation ?? 0),
        reverse: !!s.reverse !== !!l.rev,
      }),
      gate: l.sourceKeys,
      opacity: ((l.opacity ?? 100) * (s.opacity ?? 100)) / 100,
    };
  });
}
function homeInkStroke(keys, pen, record) {
  const ids = keys.flatMap((k) => k.ids),
    ink = homeInk();
  if (!ids.length || (pen === "erase" && !ink)) return false;
  if ((pen === "color" || pen === "erase") && !homeGuard(ink)) return false;
  const p = profile();
  const split = pen === "color" && p.background && p.settings.some(homeReact);
  if (split && p.stack.length + (ink ? 1 : 2) > limitLayers) {
    homeNote("Освободите место для отдельного слоя закраски и отклика.");
    return false;
  }
  if (record) checkpoint();
  if (split) home.selectedResponse = homeExtract(p);
  let layer = ink;
  if (pen === "color" && !layer) {
    layer = emptyLayer(all.length, "Закраска");
    layer.role = "paint";
    const index = p.stack.findIndex(homePure);
    p.stack.splice(index < 0 ? p.stack.length : index, 0, layer);
    p.active = p.stack.indexOf(layer);
  }
  if (pen === "color") layer.enabled = true;
  for (const i of ids) {
    if (pen === "color") {
      setMuted(i, false);
      layer.pixels[i] = {
        ...defaults,
        level: 100,
        fx: 9,
        react: 0,
        colors: Array(3).fill(home.hex),
      };
    } else if (pen === "erase") layer.pixels[i] = null;
    else setMuted(i, pen === "off");
    compile(i);
  }
  return true;
}
function homeBrushEnd(e) {
  const stroke = home.stroke;
  if (!stroke || (e?.pointerId != null && stroke.id !== e.pointerId)) return;
  home.stroke = null;
  if (stroke.changed) refresh();
}
function homeBoard() {
  const root = $("board");
  const keyAt = (el) =>
    board.keys.find((k) => k.caption.parentElement === el?.closest(".key"));
  root.addEventListener(
    "pointerdown",
    (e) => {
      if (!home.open) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (home.stroke || ![0, 2].includes(e.button)) return;
      const k = keyAt(e.target);
      cancelAudition();
      if (home.cinema) {
        if (k) {
          root.setPointerCapture(e.pointerId);
          press(k, "home" + e.pointerId);
        }
        return;
      }
      if (!k) {
        const led = e.target.closest(".led"),
          dot = e.target.closest(".caseDot");
        const zone = dot
          ? +dot.dataset.zone
          : led
            ? caseZones.indexOf(board.lamps[+led.dataset.id].zone)
            : -1;
        if (zone >= 0) {
          home.zone = zone;
          homePage("shell");
        }
        return;
      }
      if (home.page === "inspect") {
        if (home.stamp && e.button === 0) stampKey(home.stamp, k);
        else {
          home.stamp = null;
          inspectKey(k);
        }
        return;
      }
      if (
        e.button === 2 &&
        home.page !== "ink" &&
        !home.picking &&
        !home.routing
      ) {
        inspectKey(k);
        return;
      }
      if (home.routing) {
        homeRouteKey(k);
        return;
      }
      root.setPointerCapture(e.pointerId);
      if (home.picking) return areaStartStroke(k, e);
      if (home.page !== "ink") {
        press(k, "home" + e.pointerId);
        return;
      }
      const pen = e.button === 2 ? "erase" : home.pen;
      const changed = homeInkStroke([k], pen, true);
      if (changed)
        home.stroke = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          changed,
          pen,
          visited: new Set([k]),
        };
    },
    true,
  );
  root.addEventListener(
    "click",
    (e) => {
      if (home.open) e.stopImmediatePropagation();
    },
    true,
  );
  root.addEventListener("pointermove", (e) => {
    const d = home.stroke;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    const count = Math.ceil(
      Math.hypot(dx, dy) / Math.max(4, root.clientWidth / 55),
    );
    for (let i = 1; i <= count; i++) {
      const k = keyAt(
        document.elementFromPoint(
          d.x + (dx * i) / count,
          d.y + (dy * i) / count,
        ),
      );
      if (k && !d.visited.has(k)) {
        d.visited.add(k);
        if (d.pick) areaMark(k, d);
        else homeInkStroke([k], d.pen, false);
      }
    }
    d.x = e.clientX;
    d.y = e.clientY;
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    root.addEventListener(name, (e) => {
      release("home" + e.pointerId);
      homeBrushEnd(e);
    });
  window.addEventListener("blur", homeBrushEnd);
}

function homeButton(parent, label, fn, active, cls = "") {
  const b = add(parent, "button", label, cls);
  b.onclick = fn;
  if (active != null) b.setAttribute("aria-pressed", active);
  return b;
}
function homeGroup(root, label) {
  const block = add(root, "div", "", "hGroup");
  add(block, "strong", label);
  return add(block, "div", "", "hOptions");
}
function homeRange(parent, label, value, fn, max = 100, min = 0) {
  const row = add(parent, "label", "", "hRange");
  add(row, "span", label);
  const out = add(row, "output", value + "%");
  const input = add(row, "input");
  input.type = "range";
  input.min = min;
  input.max = max;
  input.value = value;
  input.setAttribute("aria-label", label);
  tintRange(input);
  let fresh = true;
  input.oninput = () => {
    out.value = input.value + "%";
    tintRange(input);
    fn(+input.value, fresh);
    fresh = false;
  };
  input.onchange = () => {
    fresh = true;
  };
}
function homeSwatches(parent, hex, fn, auto = false) {
  const colors = homeGroup(parent, "Цвет");
  colors.classList.add("hSwatches");
  for (const color of homeColors) {
    const b = homeButton(colors, "", () => fn(color), color === hex, "hDot");
    b.style.setProperty("--chip", color);
    b.ariaLabel = color;
  }
  const input = add(colors, "input");
  input.type = "text";
  input.maxLength = 7;
  input.placeholder = "#RRGGBB";
  input.value = hex || "";
  input.ariaLabel = "Цвет HEX";
  input.oninput = () =>
    input.setAttribute("aria-invalid", !validHex(input.value));
  input.onkeydown = (e) => {
    if (e.key === "Enter" && validHex(input.value))
      fn(input.value.toLowerCase());
  };
  homeButton(colors, "Принять", () => {
    if (validHex(input.value)) fn(input.value.toLowerCase());
    else input.focus();
  });
  if (auto) homeButton(colors, "Авто", () => fn(null), !hex);
}
function homeLibrary(root, response) {
  const layer = homeTarget(),
    p = profile();
  const bar = add(root, "div", "", "hOptions hSticky");
  const zone = !response && currentArea();
  if (home.picking) {
    add(
      bar,
      "strong",
      home.picking.layer
        ? "Изменить клавиши"
        : response
          ? "Новый отклик"
          : "Новая зона",
    );
  } else if (response) {
    homeButton(
      bar,
      homeResponses().length > 1 ? "Отключить слой" : "Без отклика",
      () => homeResponse(null),
      !layer?.enabled,
    ).disabled = !layer?.enabled;
    homeButton(
      bar,
      "Только отклик",
      () => {
        home.isolate = !home.isolate;
        hits = [];
        fadeFrom = null;
        homeSync();
        if (home.isolate) homeDemo();
      },
      home.isolate,
    ).disabled = !layer?.enabled;
    homeButton(bar, "Проверить", homeDemo).disabled = !layer?.enabled;
  } else if (zone) {
    homeButton(bar, "К фону", () => areaSelect(null));
    homeButton(bar, "Клавиши", () => areaPick(zone));
    homeButton(bar, zone.enabled ? "Скрыть" : "Включить", () =>
      homeLight(zone.enabled ? null : {}),
    );
  } else
    homeButton(bar, "Без фона", () => homeLight(null), !p.background).disabled =
      !p.background;
  const search = add(bar, "input");
  search.type = "search";
  search.placeholder = "Поиск по названию";
  search.ariaLabel = search.placeholder;
  search.value = home.query;
  const grid = add(root, "div", "", "hGrid");
  const ids = response
    ? reactions.slice(1).map((_, i) => i + 1)
    : motionIds.filter((i) => i !== 10 && i !== 11);
  const first = response ? 41 : 59;
  ids.sort((a, b) => Number(b >= first) - Number(a >= first));
  const names = home.picking
    ? []
    : homeDescribe(
        zone
          ? zone.pixels
          : response
            ? layer?.enabled
              ? layer.pixels
              : []
            : p.background
              ? p.settings
              : [],
        response,
      );
  function filter() {
    home.query = search.value;
    const normalize = (s) => s.toLowerCase().replaceAll("ё", "е").trim();
    for (const b of grid.children)
      b.hidden = !normalize(b.textContent).includes(normalize(home.query));
    empty.hidden = !!grid.querySelector("button:not([hidden])");
  }
  for (const id of ids) {
    const name = response ? reactions[id] : fxName(id);
    const cacheKey = (response ? "r" : "m") + id;
    let b = homeTiles.get(cacheKey);
    if (b) {
      b.setAttribute("aria-pressed", names.includes(name));
      grid.append(b);
      continue;
    }
    b = homeButton(
      grid,
      "",
      () => {
        if (home.picking) return areaCommit(id);
        if (response) {
          homeResponse({ react: id });
          homeDemo();
        } else lightTransition(() => homeLight({ fx: id }));
      },
      names.includes(name),
    );
    effectTile(b, id, name, response);
    b.removeAttribute("title");
    b.dataset.effect = id;
    connectTile(b, id, response);
    homeTiles.set(cacheKey, b);
  }
  const empty = add(root, "p", "Нет совпадений. Попробуйте другое название.");
  search.oninput = filter;
  filter();
}
function homeSettings(root, response) {
  if (home.picking) return areaDetails(root);
  const zone = !response && currentArea();
  if (!response) areaList(root);
  if (zone && !zone.enabled) {
    add(root, "p", "Зона скрыта. Включите её или выберите новый эффект.");
    return;
  }
  const p = profile(),
    layer = homeTarget(),
    list = homeResponses();
  if (response && list.length > 1) {
    const row = homeGroup(root, "Какой отклик изменить");
    for (const l of list)
      homeButton(
        row,
        (l.enabled ? "" : "○ ") + (l.base ? "Встроенный" : l.name),
        () => {
          home.selectedResponse = l;
          homeSync();
        },
        l === layer || (l.base && layer?.base),
      );
  }
  if (response && !layer?.enabled) {
    if (benchSettings(root, null, true, homeResponse)) return;
    add(root, "p", "Нажмите на карточку, затем на любую клавишу.");
    if (layer) homeButton(root, "Вернуть отклик", () => homeResponse({}));
    return;
  }
  if (
    !response &&
    p.stack.some(
      (l) =>
        l.enabled &&
        !isArea(l) &&
        l !== homeInk() &&
        homeDescribe(l.pixels, false).length,
    )
  ) {
    homeButton(root, "Изменить дополнительные слои", () => homePage("layers"));
  }
  if (!response && !zone && !p.background) {
    if (benchSettings(root, null, false, homeLight)) return;
    add(root, "p", "Фон выключен. Закраска и отклики работают независимо.");
    if (p.settings.some((s) => s.level && !s.only))
      homeButton(root, "Вернуть фон", () => homeLight({}));
    return;
  }
  const styles = response
    ? layer.pixels
    : zone
      ? zone.pixels.filter(Boolean)
      : p.settings;
  const s = response
    ? styles.find(homeReact)
    : styles.find((s) => s.level) || styles[0];
  const set = response ? homeResponse : homeLight;
  if (benchSettings(root, s, response, set)) return;
  add(root, "strong", homeNames(homeDescribe(styles, response)), "hNow");
  if (response) {
    const tr = homeGroup(root, "Запуск");
    for (const [id, title] of [
      ["press", "Нажатие"],
      ["hold", "Удержание"],
      ["release", "Отпускание"],
    ])
      homeButton(
        tr,
        title,
        () => {
          set({ trigger: id });
          homeDemo();
        },
        (s.trigger || "press") === id,
      );
    if (layer.sourceKeys)
      add(root, "p", "Клавиши запуска · " + keyNames(layer.sourceKeys));
  }
  homeRange(root, "Яркость", s.level, (level, f) => set({ level }, f, false));
  if (!response && ![8, 9].includes(s.fx))
    homeRange(root, "Скорость", s.speed, (speed, f) =>
      set({ speed }, f, false),
    );
  if (response) {
    homeRange(
      root,
      "Длительность",
      s.decay ?? 100,
      (decay, f) => set({ decay }, f, false),
      200,
      40,
    );
    homeSwatches(
      root,
      s.accent,
      (accent) => {
        set({ accent });
        homeDemo();
      },
      true,
    );
  } else if (s.fx === 9)
    homeSwatches(root, s.colors[0], (hex) =>
      set({ colors: Array(3).fill(hex) }),
    );
  else if (s.fx !== 2 && s.fx < reelStart) {
    const row = homeGroup(root, "Палитра");
    for (const [name, colors] of Object.entries(presets)) {
      const b = homeButton(
        row,
        "",
        () => set({ colors }),
        String(s.colors) === String(colors),
        "hGradient",
      );
      b.ariaLabel = name;
      b.style.setProperty(
        "--gradient",
        "linear-gradient(110deg," + colors.join(",") + ")",
      );
    }
  }
}
function homeThemesPanel(root, side) {
  const row = add(root, "div", "", "hOptions hSticky");
  homeThemes.forEach(([title], i) =>
    homeButton(
      row,
      title,
      () => {
        home.category = i;
        homeSync(true);
      },
      i === home.category,
    ),
  );
  const grid = add(root, "div", "", "hGrid hArt");
  for (const item of homeThemes[home.category][1]) {
    const b = homeButton(
      grid,
      "",
      () => homeTheme(item),
      areaStarterName() === item.name,
    );
    catalogShape(b, item, item.zones ? areaStarterPreview(item) : undefined);
    add(b, "span", item.name);
  }
  add(side, "strong", areaStarterName() || "Темы подсветки", "hNow");
  if (homeThemes[home.category][1] === areaStarters) {
    const starter = areaStarters.find((v) => v.name === areaStarterName());
    add(
      side,
      "p",
      starter?.note || "В каждой теме три независимые зоны и один отклик.",
    );
    if (starter) homeButton(side, "Изменить зоны", () => homePage("light"));
  }
  add(
    side,
    "p",
    "Тема заменит фон и эффекты профиля. Закраска и отключённые клавиши сохранятся.",
  );
  homeButton(side, "Сделать копию профиля", homeCopy);
  const row2 = homeGroup(side, "Оформление приложения");
  [...$("themes").children].forEach((b, i) =>
    homeButton(
      row2,
      ["Графит", "Слоновая кость", "Титан"][i],
      () => {
        b.click();
        homeSync();
      },
      b.dataset.theme === document.body.dataset.finish,
    ),
  );
}
function homePicker(root) {
  const area = add(root, "div", "", "hPick");
  const marker = add(area, "i");
  let [h, s, v] = hsv(home.hex);
  const strip = add(root, "input", "", "hHue");
  strip.type = "range";
  strip.min = 0;
  strip.max = 359;
  strip.value = h;
  strip.ariaLabel = "Оттенок";
  const update = () => {
    area.style.setProperty("--hue", h);
    marker.style.left = s * 100 + "%";
    marker.style.top = (1 - v) * 100 + "%";
    marker.style.background = fromHSV(h, s, v);
  };
  const paint = () => {
    update();
    home.hex = fromHSV(h, s, v);
    const input = root.querySelector("input[type=text]");
    input.value = home.hex;
    input.removeAttribute("aria-invalid");
    for (const b of root.querySelectorAll(".hDot"))
      b.setAttribute("aria-pressed", b.ariaLabel === home.hex);
    if (home.pen !== "color") {
      home.pen = "color";
      homePaintTools($("hLibrary"));
    }
  };
  const choose = (e) => {
    const r = area.getBoundingClientRect();
    s = clamp((e.clientX - r.left) / r.width);
    v = 1 - clamp((e.clientY - r.top) / r.height);
    paint();
  };
  area.onpointerdown = (e) => {
    area.setPointerCapture(e.pointerId);
    choose(e);
  };
  area.onpointermove = (e) => {
    if (area.hasPointerCapture(e.pointerId)) choose(e);
  };
  strip.oninput = () => {
    h = +strip.value;
    if (!s) s = 1;
    if (!v) v = 1;
    paint();
  };
  update();
}
function homePaintTools(root) {
  root.replaceChildren();
  const ink = homeInk();
  const tools = homeGroup(root, "Инструмент");
  for (const [id, label] of [
    ["color", "Кисть"],
    ["erase", "Ластик"],
    ["off", "Выключить"],
    ["on", "Включить"],
  ])
    homeButton(
      tools,
      label,
      () => {
        home.pen = id;
        homeSync();
      },
      home.pen === id,
    );
  add(
    root,
    "p",
    {
      color: "Проведите по клавишам. Правая кнопка стирает краску.",
      erase: "Снимите краску, чтобы вернуть свет нижнего слоя.",
      off: "Клавиша останется тёмной на всех слоях, даже при нажатии.",
      on: "Снимите запрет подсветки с клавиши.",
    }[home.pen],
  );
  const groups = homeGroup(root, "Применить инструмент к группе");
  for (const [name, re] of [
    ["WASD", /^Key[WASD]$/],
    ["Стрелки", /^Arrow/],
    ["Цифры", /^Digit/],
    ["Пробел", /^Space$/],
    ["Все клавиши", /.*/],
  ]) {
    homeButton(groups, name, () => {
      if (
        homeInkStroke(
          board.keys.filter((k) => re.test(k.code)),
          home.pen,
          true,
        )
      )
        refresh();
    });
  }
  const clear = homeGroup(root, "Сброс");
  homeButton(clear, "Убрать закраску", () => {
    if (homeGuard(ink)) homeEdit(() => ink.pixels.fill(null));
  }).disabled = !ink?.pixels.some(Boolean);
  homeButton(clear, "Вернуть выключенные", () =>
    homeEdit((p) => (p.offKeys = [])),
  ).disabled = !mutedKeys.size;
}
function homePaintPanel(root, side) {
  homePaintTools(root);
  homePicker(side);
  homeSwatches(side, home.hex, (hex) => {
    home.hex = hex;
    home.pen = "color";
    homeSync();
  });

  add(side, "p", "Отключено LED · " + mutedKeys.size);
}
function homeShellPanel(root, side) {
  const p = profile(),
    idx = home.zone,
    z = (p.shell ?? defaultCase())[idx],
    zone = caseZones[idx];
  const row = add(root, "div", "", "hOptions hSticky");
  const change = (patch, record = true, rebuild = true) =>
    homeEdit(
      (p) => {
        p.shell ??= defaultCase();
        Object.assign(p.shell[idx], patch);
        if (patch.mode) p.disabled = p.disabled.filter((v) => v !== zone);
      },
      record,
      rebuild,
    );
  zoneLabels.forEach((name, i) =>
    homeButton(
      row,
      name,
      () => {
        home.zone = i;
        homeSync(true);
      },
      i === idx,
    ),
  );
  const buttons = homeGroup(root, "Режим зоны");
  for (const [mode, label] of Object.entries(caseModes))
    homeButton(
      buttons,
      label,
      () => change({ mode }),
      (p.disabled.includes(zone) ? "off" : z.mode) === mode,
    );
  add(root, "p", $("caseStatus").textContent);
  if (model !== "68") {
    homeButton(root, $("hive").textContent, () => $("hive").click()).disabled =
      $("hive").disabled;
    if (!housing)
      add(root, "p", "Для вывода на корпус по USB загрузите карту Hive.");
  }
  add(
    side,
    "strong",
    zoneLabels[idx] +
      " · " +
      caseModes[p.disabled.includes(zone) ? "off" : z.mode],
    "hNow",
  );
  if (z.mode === "off" || p.disabled.includes(zone)) return;
  homeRange(side, "Яркость", z.level, (level, f) =>
    change({ level }, f, false),
  );
  if (!["layers", "solid"].includes(z.mode))
    homeRange(side, "Скорость", z.speed, (speed, f) =>
      change({ speed }, f, false),
    );
  if (["solid", "breath", "pulse"].includes(z.mode))
    homeSwatches(side, z.color, (color) => change({ color }));
}
function homeLayersPanel(root, side) {
  const p = profile();
  const inspected = p.stack.includes(home.inspected)
    ? home.inspected
    : p.stack[p.active];
  add(root, "strong", "Сверху вниз · " + p.stack.length + " / " + limitLayers);
  for (const [i, l] of [...p.stack.entries()].reverse()) {
    const row = add(root, "div", "", "hLine");
    areaHint(row, l);
    row.classList.toggle("inspected", l === inspected);
    const selectLayer = () => {
      if (solo() && solo() !== l) endLayerSolo();
      home.inspected = l;
      homeSync();
      $("hDetails").scrollTop = 0;
    };
    const mark = homeButton(row, "", selectLayer, l === inspected, "layerMark");
    mark.ariaLabel = "Параметры слоя " + l.name;
    const style = l.pixels.find(Boolean);
    if (style)
      mark.style.setProperty(
        "--layerColors",
        style.accent ||
          "linear-gradient(125deg," + style.colors.join(",") + ")",
      );
    row.onclick = (e) => {
      if (!e.target.closest("button")) selectLayer();
    };
    const names = [
      ...homeDescribe(l.pixels, false),
      ...homeDescribe(l.pixels, true),
    ];
    const caption = add(row, "div");
    const type = isArea(l)
      ? "light"
      : homePure(l)
        ? "response"
        : l === homeInk()
          ? "ink"
          : null;
    if (type)
      homeButton(
        caption,
        l.name,
        () => {
          if (type === "light") home.area = l;
          if (type === "response") home.selectedResponse = l;
          homePage(type);
        },
        null,
        "areaJump",
      ).ariaLabel = "Настроить " + l.name;
    else add(caption, "b", l.name);
    add(
      caption,
      "small",
      names.length
        ? names.join(" · ") + " / " + areaTitle(areaKeys(l))
        : "Пусто",
    );
    homeButton(
      row,
      l.enabled ? "Вкл." : "Выкл.",
      () => {
        endLayerSolo();
        homeEdit(() => (l.enabled = !l.enabled));
      },
      l.enabled,
    ).disabled = !!l.locked;
    const act = (op) => {
      endLayerSolo();
      p.active = i;
      stackAction(op);
    };
    for (const [op, label, blocked] of [
      ["raise", "↑", i === p.stack.length - 1],
      ["lower", "↓", i === 0],
      ["delete", "Удалить", false],
    ]) {
      const b = homeButton(row, label, () => act(op));
      b.ariaLabel =
        { raise: "Выше", lower: "Ниже", delete: "Удалить" }[op] +
        " · " +
        l.name;
      b.disabled = !!l.locked || blocked;
    }
  }
  add(
    root,
    "p",
    "Фон · " +
      (p.background ? homeNames(homeDescribe(p.settings, false)) : "Выкл."),
  );
  if (inspected) return layerInspector(side, inspected);
  const links = homeGroup(side, "Добавить на клавиатуру");
  for (const page of ["light", "response", "ink"])
    homeButton(links, homePages[page][0], () => homePage(page));
  add(
    side,
    "p",
    "Для масок, смешивания и точной настройки слоёв откройте Pro.",
  );
  homeButton(side, "Редактор Pro", homePro);
}
function homeCopy() {
  const name = profile().name.slice(0, 35) + " · копия";
  const p = { ...structuredClone(profile()), name, workbench: false };
  for (let i = 2; profiles.some((other) => other.name === p.name); i++)
    p.name = name + " " + i;
  profiles.push(p);
  switchProfile(profiles.length - 1);
  homePage("profiles");
}
function homeProfilesPanel(root, side) {
  const list = add(root, "div", "", "hProfiles");
  profiles.forEach((p, i) => {
    const b = homeButton(
      list,
      "",
      () => {
        if (i !== current) switchProfile(i);
      },
      i === current,
    );
    add(b, "b", $("profile").options[i].textContent);
    add(
      b,
      "small",
      p.blackout ? "Выключен" : p.piece || "Слоёв · " + p.stack.length,
    );
  });
  const row = homeGroup(side, "Название профиля");
  const input = add(row, "input");
  input.type = "text";
  input.ariaLabel = "Название профиля";
  input.value = profile().name;
  input.maxLength = 50;
  const rename = () => {
    if (!input.value.trim()) return;
    profile().name = input.value.trim();
    $("profile").options[current].textContent = profile().name;
    showSlots();
    store();
    homeSync();
  };
  input.onkeydown = (e) => {
    if (e.key === "Enter") rename();
  };
  homeButton(row, "Переименовать", rename);
  const file = homeGroup(side, "Профили");
  homeButton(file, "Пустой профиль", homeBlank);
  homeButton(file, "Копия", homeCopy);
  homeButton(file, "Импорт JSON", () => $("imp").click());
  homeButton(file, "Экспорт JSON", () => $("exp").click());
}
function homeDevicePanel(root, side) {
  const models = homeGroup(root, "Модель клавиатуры");
  for (const opt of $("model").options) {
    const button = homeButton(
      models,
      opt.textContent,
      () => {
        if ($("model").disabled || model === opt.value) return;
        $("model").value = opt.value;
        load();
      },
      opt.value === model,
    );
    button.disabled = $("model").disabled;
  }
  add(
    root,
    "p",
    $("model").disabled
      ? "Перед сменой модели отключите USB в PRISM."
      : "Выберите раскладку до подключения USB. Для каждой раскладки хранятся свои профили.",
  );
  add(root, "p", $("msg").textContent);
  add(side, "strong", $("status").textContent);
  add(
    side,
    "p",
    "Закройте Hive и подключите клавиатуру кабелем. Для точных откликов оставьте окно PRISM активным.",
  );
  homeButton(side, "Настроить корпус", () => homePage("shell"));
}
function resetBench() {
  cancelAudition();
  benchTools.page = "main";
  home.stamp = null;
  for (const k of board.keys)
    k.caption.parentElement.classList.remove("inspecting");
}
function homePage(page) {
  resetBench();
  endLayerSolo();
  homeBrushEnd();
  home.picking = null;
  home.routing = null;
  home.page = page;
  home.query = "";
  home.isolate = false;
  homeNote("");
  homeSync(true);
}
function homeSync(reset = false) {
  if (!home.open) return;
  cancelAudition();
  $("hInspect").setAttribute("aria-pressed", home.page === "inspect");
  compareBar();
  const p = profile(),
    layer = homeTarget(),
    ink = homeInk();
  if (!layer?.enabled) {
    home.isolate = false;
    home.routing = null;
  }
  $("hArea").hidden =
    !!home.picking ||
    !["light", "response"].includes(home.page) ||
    (home.page === "response" && !layer);
  $("hArea").textContent = home.page === "response" ? "+ Отклик" : "+ Зона";
  $("hRoute").hidden =
    home.page !== "response" || !layer?.enabled || !!home.picking;
  $("hRoute").setAttribute("aria-pressed", !!home.routing);
  if (!home.routing && !home.picking)
    for (const k of board.keys)
      k.caption.parentElement.classList.remove("routed");
  $("hRecover").hidden = !p.disabled.includes("Клавиши");
  homeSample();
  $("hUndo").disabled = !historyStack.length;
  $("hRedo").disabled = !redoStack.length;
  $("hPower").setAttribute("aria-pressed", !p.blackout);
  $("hPower").textContent = p.blackout ? "Включить свет" : "Погасить всё";
  $("hMaster").value = p.master;
  $("hValue").value = p.master + "%";
  tintRange($("hMaster"));
  $("hModel").textContent = $("model").selectedOptions[0].textContent;
  $("hProfiles").textContent = p.name;
  $("hDevice").textContent = model === "68" ? "MADE68 Ultra V2" : "Centauri80";

  const active = p.stack.filter((l) => l.enabled && l.opacity !== 0);
  const extra = active.filter(
    (l) => l !== ink && homeDescribe(l.pixels, false).length,
  );
  $("hLight").textContent = homeNames([
    ...new Set([
      ...(p.background ? homeDescribe(p.settings, false) : []),
      ...extra.flatMap((l) => homeDescribe(l.pixels, false)),
    ]),
  ]);
  $("hResponse").textContent = homeNames([
    ...new Set([
      ...(p.background ? homeDescribe(p.settings, true) : []),
      ...active.flatMap((l) => homeDescribe(l.pixels, true)),
    ]),
  ]);
  $("hThemes").textContent = areaStarterName() || "Коллекция";
  const count = board.keys.filter((k) =>
    k.ids.some((i) => ink?.pixels[i]),
  ).length;
  $("hInk").textContent = ink && !ink.enabled ? "Скрыта" : "Клавиш · " + count;
  $("hLayers").textContent =
    "Активно · " + active.filter((l) => l.pixels.some(Boolean)).length;
  $("hShell").textContent = !housing && model !== "68" ? "Макет" : "3 зоны";
  $("hState").textContent = p.blackout
    ? "Подсветка выключена"
    : !p.master
      ? "Общая яркость 0%"
      : p.disabled.includes("Клавиши")
        ? "Клавиши отключены"
        : home.isolate
          ? "Проверка на чёрном фоне"
          : sequenceRGB
            ? "Внешний источник · Pro"
            : home.page === "ink"
              ? "Рисуйте по клавишам"
              : extra.length
                ? "Доп. слои · " + extra.map((l) => l.name).join(", ")
                : "Нажмите клавишу для проверки";
  if (home.routing)
    $("hState").textContent =
      home.routing === "source"
        ? "Выберите клавиши запуска"
        : "Выберите клавиши подсветки";
  if (solo()) $("hState").textContent = "Только слой · " + solo().name;
  $("hStored").textContent = $("storage").textContent;
  if (home.quiet) return;
  areaOutline(null);
  $("home").dataset.page = home.page;
  $("hTitle").textContent =
    home.page === "inspect"
      ? "Клавиша"
      : home.page === "compare"
        ? "Сравнение"
        : homePages[home.page][0];
  for (const b of $("hNav").children)
    b.setAttribute("aria-pressed", b.dataset.page === home.page);
  const root = $("hLibrary"),
    side = $("hDetails");
  const y = root.scrollTop,
    z = side.scrollTop;
  const focus = document.activeElement;
  const buttons = () => [...$("hContent").querySelectorAll("button,input")];
  const idx = focus.matches(":focus-visible") ? buttons().indexOf(focus) : -1;
  hoveredTile = null;
  root.replaceChildren();
  side.replaceChildren();
  if (["light", "response"].includes(home.page)) {
    if (home.picking?.layer) {
      const layer = home.picking.layer;
      const label = add(root, "label", "Название зоны", "areaName");
      const input = add(label, "input");
      input.id = "areaName";
      input.type = "text";
      input.maxLength = 40;
      input.placeholder = "По выбранным клавишам";
      input.value = layer.name === areaTitle(areaKeys(layer)) ? "" : layer.name;
      input.onkeydown = (e) => {
        if (e.code === "Enter") $("areaDone").click();
      };
      add(
        root,
        "p",
        "Измените выделение на клавиатуре и нажмите «Применить». Остальные зоны сохранятся.",
      );
      homeButton(root, "Выбрать заново", () => {
        $("areaClear").click();
      });
    } else if (home.routing) homeRoutePanel(root, layer);
    else homeLibrary(root, home.page === "response");
    homeSettings(side, home.page === "response");
  } else
    ({
      themes: homeThemesPanel,
      ink: homePaintPanel,
      shell: homeShellPanel,
      layers: homeLayersPanel,
      profiles: homeProfilesPanel,
      device: homeDevicePanel,
      inspect: inspectPanel,
      compare: comparePanel,
    })[home.page](root, side);
  root.scrollTop = reset ? 0 : y;
  side.scrollTop = reset ? 0 : z;
  if (!reset && idx >= 0) buttons()[idx]?.focus({ preventScroll: true });
}
function homeBlank() {
  newBlank();
  homePage("light");
}
function homePro() {
  resetBench();
  endLayerSolo();
  homeBrushEnd();
  areaOutline(null);
  for (const k of board.keys)
    k.caption.parentElement.classList.remove("routed");
  home.picking = null;
  home.open = false;
  home.sample = null;
  home.isolate = false;
  home.parent.append($("board"));
  document.body.classList.remove("atHome");
  $("home").hidden = true;
  saveLocal("workspace", "pro");
  saveLocal("editor", true);
  clearPressed();
  hoveredTile = null;
  sync();
}
function homeShow() {
  if (home.open) return;
  if (paused) $("pause").click();
  if (testing) $("cal").click();
  if (playMode) testMode(false);
  if (document.body.classList.contains("focus")) toggleFocus(false);
  closeZoneFocus();
  centerMode(false);
  endPreview();
  clearPressed();
  hits = [];
  demoBrush = null;
  soloLayer = null;
  if (!$("catalog").hidden) $("catalogClose").click();
  tool = "select";
  all.forEach(compile);
  select(all);
  home.open = true;
  $("home").hidden = false;
  document.body.classList.add("atHome");
  $("hBoard").append($("board"));
  saveLocal("workspace", "home");
  homePage(home.page);
}
function homeKey(e) {
  cancelAudition();
  if (home.cinema) {
    if (e.code === "Escape") cinema(false);
    else {
      const key = board.keys.find((k) => k.code === e.code);
      if (key) {
        e.preventDefault();
        if (!e.repeat) press(key, e.code);
      }
    }
    return;
  }
  if (home.page === "inspect" && e.code === "Escape") {
    exitInspect();
    return;
  }
  if (e.code === "Escape" && home.page === "compare") {
    compareExitPage();
    return;
  }
  if (e.code === "Escape" && solo()) {
    endLayerSolo();
    homeSync();
    return;
  }
  if (home.picking && e.code === "Escape") {
    areaCancel();
    return;
  }
  if (home.routing && e.code === "Escape") {
    $("hRoute").click();
    return;
  }
  if (e.target.matches("input[type=text],input[type=search]")) {
    if (e.code === "Escape") {
      e.target.value = "";
      e.target.dispatchEvent(new Event("input"));
      e.target.blur();
    }
    return;
  }
  if ((e.ctrlKey || e.metaKey) && ["KeyZ", "KeyY"].includes(e.code)) {
    e.preventDefault();
    if (!home.stroke)
      $(e.shiftKey || e.code === "KeyY" ? "redo" : "undo").click();
    return;
  }
  if (e.altKey && /^Digit[1-5]$/.test(e.code)) {
    if (!home.stroke) openSlot(+e.code.at(-1) - 1);
    return;
  }
  if (
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    e.key === "Tab" ||
    (e.target.matches("button:focus-visible") &&
      ["Enter", "Space"].includes(e.code)) ||
    (e.target.matches("input") && e.code.startsWith("Arrow"))
  )
    return;
  const k = board.keys.find((k) => k.code === e.code);
  if (k) {
    e.preventDefault();
    if (home.page === "inspect" && !home.stamp && !e.repeat) inspectKey(k);
    if (!e.repeat) press(k, e.code);
  }
}
function setupHome() {
  home.parent = $("board").parentElement;
  homeBoard();
  for (const [page, [label, path]] of Object.entries(homePages)) {
    const b = homeButton($("hNav"), "", () => homePage(page));
    b.dataset.page = page;
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
    const line = add(b, "span");
    add(line, "b", label);
    add(line, "small").id = "h" + page[0].toUpperCase() + page.slice(1);
  }
  $("hArea").onclick = () => areaPick();
  $("hRoute").onclick = () => {
    home.routing = home.routing ? null : "source";
    homeNote("");
    homeSync(true);
  };
  $("hBlank").onclick = homeBlank;
  $("hRecover").onclick = () =>
    homeEdit((p) => (p.disabled = p.disabled.filter((z) => z !== "Клавиши")));
  $("hPro").onclick = homePro;
  $("trialHome").onclick = () => {
    $("trialExit").click();
    homeShow();
  };
  $("toHome").onclick = homeShow;
  $("hTrial").onclick = () => {
    homePro();
    $("trialOpen").click();
  };
  $("hModel").onclick = () => homePage("device");
  $("hUSB").onclick = () => {
    if (!link && model !== "68") {
      homePage("device");
      const side = $("hDetails");
      side.replaceChildren();
      add(side, "strong", "Проверка USB · Centauri80");
      add(
        side,
        "p",
        "Экспериментальный режим RGB. Порядок LED может отличаться.",
      );
      homeButton(side, "Подключить", () => {
        home.confirmed = model;
        $("connect").click();
      });
      homeButton(side, "Отмена", () => homePage("device"));
    } else $("connect").click();
  };
  for (const [id, target] of [
    ["hUndo", "undo"],
    ["hRedo", "redo"],
    ["hPower", "lighting"],
  ])
    $(id).onclick = () => $(target).click();
  const master = $("hMaster");
  let changing = false;
  master.oninput = () => {
    homeEdit((p) => (p.master = +master.value), !changing, false);
    changing = true;
  };
  master.onchange = () => (changing = false);
  function usb() {
    $("hUSB").disabled = $("connect").disabled;
    $("hUSB").textContent = $("connect").textContent;
    $("hLink").textContent = link?.running ? "USB" : "Предпросмотр";
    $("hLink").classList.toggle("linked", !!link?.running);
    if (home.open && home.page === "device") homeSync();
  }
  new MutationObserver(usb).observe($("connect"), {
    attributes: true,
    childList: true,
  });
  usb();
}
