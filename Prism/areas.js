"use strict";

// The selection is temporary. Create a normal, sparse profile layer only when
// the user selects an effect. Cancel and navigation never consume a layer.
const areaGroups = [
  ["WASD", /^Key[WASD]$/],
  ["Стрелки", /^Arrow/],
  ["Пробел", /^Space$/],
  ["Цифры", /^Digit/],
  ["F1–12", /^F\d/],
  ["Все", /.*/],
];
function areaKeys(layer) {
  return board.keys.filter((k) =>
    k.ids.some(
      (i) => layer.pixels[i] && (!layer.mask || layer.mask.includes(i)),
    ),
  );
}
function areaTitle(keys) {
  if (!keys.length) return "Нет клавиш";
  const match = areaGroups.find(
    ([, re]) =>
      keys.every((k) => re.test(k.code)) &&
      board.keys.filter((k) => re.test(k.code)).length === keys.length,
  );
  if (match) return match[0];
  return keys.length <= 3
    ? keyNames(keys.map((k) => k.code))
    : "Клавиш · " + keys.length;
}
function isArea(l) {
  return (
    l?.role === "zone" &&
    l.pixels.some(Boolean) &&
    l.pixels.every((s) => !s || (!s.only && !homeReact(s) && !isRoute(s.fx)))
  );
}
function currentArea() {
  return profile().stack.includes(home.area) && isArea(home.area)
    ? home.area
    : null;
}
function resetArea() {
  home.picking = null;
  home.area = null;
  home.routing = null;
}
function areaPick(layer = null) {
  const reaction = home.page === "response";
  if (!homeGuard(layer)) return;
  home.routing = null;
  home.isolate = false;
  home.query = "";
  home.picking = {
    layer,
    reaction,
    keys: new Set(layer ? areaKeys(layer) : []),
  };
  homeNote("");
  homeSync(true);
}
function areaCancel() {
  home.picking = null;
  homeNote("");
  homeSync(true);
}
function areaRefresh() {
  const { keys } = home.picking;
  for (const k of board.keys)
    k.caption.parentElement.classList.toggle("routed", keys.has(k));
  $("areaCount").textContent = areaTitle([...keys]);
  $("hState").textContent = keys.size
    ? "Выбрано клавиш · " + keys.size
    : "Выберите клавиши на макете";
  for (const b of $("areaGroups").children)
    b.setAttribute(
      "aria-pressed",
      b.codes?.length === keys.size && b.codes.every((k) => keys.has(k)),
    );
  $("areaClear").disabled = !keys.size;
  if ($("areaDone")) $("areaDone").disabled = !keys.size;
  homeNote("");
}
function areaDetails(root) {
  const { layer } = home.picking;
  const heading = add(root, "div", "", "areaHeading");
  add(heading, "strong").id = "areaCount";
  homeButton(heading, "Отмена", areaCancel);
  const row = add(root, "div", "", "hOptions");
  row.id = "areaGroups";
  for (const [name, re] of areaGroups) {
    const group = board.keys.filter((k) => re.test(k.code));
    if (!group.length) continue;
    const b = homeButton(row, name, (e) => {
      if (!e.shiftKey) home.picking.keys.clear();
      for (const k of group) home.picking.keys.add(k);
      areaRefresh();
    });
    b.codes = group;
  }
  homeButton(row, "Сбросить", () => {
    home.picking.keys.clear();
    areaRefresh();
  }).id = "areaClear";
  add(
    root,
    "p",
    "Проведите мышью по клавишам. Правая кнопка убирает их, Shift добавляет группу.",
  );
  if (layer) homeButton(root, "Применить", () => areaCommit()).id = "areaDone";
  else add(root, "b", "Затем выберите эффект слева.");
  areaRefresh();
}
function areaStyle(fx) {
  return {
    ...defaults,
    fx,
    angle: fx === 60 ? 90 : defaults.angle,
    react: 0,
    level: 100,
    blend: "normal",
    colors: [...(fx >= reelStart ? fxPalette(fx) : defaults.colors)],
  };
}
function areaCommit(id) {
  const { keys, layer, reaction } = home.picking;
  if (!keys.size) return homeNote("Сначала выберите клавиши.");
  if (!homeGuard(layer)) return;
  const p = profile();
  // Split an embedded response so a newly added zone cannot obscure it.
  const split = !layer && p.background && p.settings.some(homeReact);
  if (split && p.stack.length + 2 > limitLayers)
    return homeNote("Для зоны и встроенного отклика нужны два свободных слоя.");
  const name = areaTitle([...keys]);
  const ids = new Set([...keys].flatMap((k) => k.ids));
  home.picking = null;
  homeNote("");
  homeEdit((p) => {
    if (split) home.selectedResponse = homeExtract(p);
    const target = layer || emptyLayer(all.length, name);
    if (!layer) {
      if (reaction) {
        target.name = reactions[id] + " · " + name;
        p.stack.push(target);
        home.selectedResponse = target;
      } else {
        target.role = "zone";
        const at = p.stack.findIndex((l) => l === homeInk() || homePure(l));
        p.stack.splice(at < 0 ? p.stack.length : at, 0, target);
      }
    }
    const sample = layer
      ? layer.pixels.find(Boolean)
      : reaction
        ? {
            ...defaults,
            fx: 9,
            react: id,
            only: true,
            level: 100,
            blend: "screen",
          }
        : areaStyle(id);
    if (layer) {
      const value = $("areaName").value.trim();
      target.name = value || name;
    }
    target.pixels = all.map((i) =>
      ids.has(i) ? target.pixels[i] || structuredClone(sample) : null,
    );
    delete target.mask;
    if (!reaction) home.area = target;
    p.active = p.stack.indexOf(target);
  });
  if (reaction) homeDemo();
}
function areaEdit(layer, changes, record, rebuild) {
  if (!homeGuard(layer)) return;
  homeEdit(
    (p) => {
      p.active = p.stack.indexOf(layer);
      layer.enabled = changes !== null;
      if (!changes) return;
      const patch = changes.fx == null ? changes : {
        ...motionChange(changes.fx),
        ...(changes.fx === 60 ? { angle: 90 } : {}),
        ...changes,
      };
      for (const s of layer.pixels)
        if (s) Object.assign(s, structuredClone(patch));
    },
    record,
    rebuild,
  );
}
function areaSelect(l) {
  home.area = l;
  home.query = "";
  homeNote("");
  homeSync(true);
}
function areaList(root) {
  const zones = profile().stack.filter(isArea);
  if (!zones.length) return;
  const row = add(root, "div", "", "hOptions areaList");
  homeButton(row, "Фон", () => areaSelect(null), !currentArea());
  for (const l of zones) {
    const b = homeButton(
      row,
      (l.enabled ? "" : "○ ") + l.name,
      () => areaSelect(l),
      currentArea() === l,
    );
    areaHint(b, l);
    b.ariaLabel = "Зона " + l.name + " · " + fxName(l.pixels.find(Boolean).fx);
  }
}
function areaStartStroke(k, e) {
  const keys = home.picking.keys;
  home.stroke = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    visited: new Set([k]),
    pick: keys,
    remove: e.button === 2 || (keys.has(k) && !e.shiftKey),
  };
  areaMark(k, home.stroke);
}
function areaMark(k, d) {
  if (d.remove) d.pick.delete(k);
  else d.pick.add(k);
  areaRefresh();
}

// A starter is assembled from regular editable layers. Match physical key codes,
// including all Space LEDs, rather than assuming a particular matrix layout.
const areaStarters = [
  {
    name: "Стартовая сетка",
    note: "Пробел запускает белую вспышку на WASD.",
    zones: [
      ["WASD", /^Key[WASD]$/, 1, "Ледник", 100, 52],
      ["Стрелки", /^Arrow/, 4, "Лава", 88, 22],
      ["Пробел", /^Space$/, 9, "Кобальт", 38, 0],
    ],
    hit: [2, /^Key[WASD]$/, "#ffffff", "press", ["Space"]],
  },
  {
    name: "Северный порт",
    note: "Холодная волна по буквам и ледяное кольцо от нажатия.",
    zones: [
      ["Буквы", /^Key/, 0, "Полярное сияние", 45, 18],
      ["Цифры", /^Digit/, 8, "Ледник", 83, 0],
      ["Навигация", /^Arrow|^Escape$|^Enter$/, 4, "Ледник", 90, 29],
    ],
    hit: [1, /.*/, "#77f1ff", "press"],
  },
  {
    name: "Тёмная комната",
    note: "Подсвечены только ориентиры. При отпускании остаётся тёплый след.",
    zones: [
      ["Ориентиры", /^Key[FJ]$/, 9, "Янтарь", 50, 0],
      ["Пробел", /^Space$/, 4, "Янтарь", 14, 12],
      ["Выход", /^Escape$/, 9, "Лава", 35, 0],
    ],
    hit: [36, /.*/, "#ff9954", "release"],
  },
  {
    name: "Два полюса",
    note: "Левая и правая половины светятся навстречу друг другу. Зажмите A и L.",
    zones: [
      [
        "Левый блок",
        /^Key[QWERTASDFGZXCVB]$|Left$|^Digit[12345]$/,
        1,
        "Лава",
        80,
        35,
      ],
      [
        "Правый блок",
        /^Key[YUIOPHJKLNM]$|Right$|^Digit[67890]$/,
        1,
        "Ледник",
        80,
        35,
        180,
      ],
      ["Центр", /^Space$/, 9, "Дымка", 25, 0],
    ],
    hit: [35, /.*/, "#f7f4ff", "press"],
  },
  {
    name: "Сакура",
    note: "Розовые блики на буквах. При нажатии разлетаются лепестки.",
    zones: [
      ["Сад", /^Key/, 18, "Сакура", 64, 27],
      ["Контур", /^Digit|^F\d/, 8, "Розовый лёд", 45, 0],
      ["Акценты", /^Space$|^Enter$|^Shift/, 4, "Сакура", 84, 20],
    ],
    hit: [19, /.*/, "#ff6eae", "press"],
  },
  {
    name: "Ритм",
    note: "Удерживайте D, F, J или K, чтобы зажечь нижний ряд.",
    zones: [
      ["Левая пара", /^Key[DF]$/, 9, "Матрица", 96, 0],
      ["Правая пара", /^Key[JK]$/, 9, "Сакура", 96, 0],
      ["Дорожка", /^Digit/, 5, "Медуза", 80, 49],
    ],
    hit: [
      2,
      /^Space$|^Alt|^Control/,
      "#bc8cff",
      "hold",
      ["KeyD", "KeyF", "KeyJ", "KeyK"],
    ],
  },
];
function areaStarterLayers(item) {
  function make(name, re, s) {
    const l = emptyLayer(all.length, name);
    for (const k of board.keys)
      if (re.test(k.code))
        for (const i of k.ids) l.pixels[i] = structuredClone(s);
    return l;
  }
  const layers = item.zones.map(
    ([name, re, fx, palette, level, speed, angle = 0]) => {
      const l = make(name, re, {
        ...areaStyle(fx),
        colors: presets[palette],
        level,
        speed,
        angle,
      });
      l.role = "zone";
      l.starter = item.name;
      return l;
    },
  );
  const [react, re, accent, trigger, codes] = item.hit;
  const response = make(reactions[react], re, {
    ...defaults,
    level: 100,
    fx: 9,
    react,
    only: true,
    blend: "screen",
    trigger,
    accent,
  });
  if (codes) response.sourceKeys = codes.slice();
  return [...layers, response];
}
function areaStarterName() {
  return (
    profile().piece ||
    areaStarters.find((item) =>
      profile().stack.some((l) => l.starter === item.name),
    )?.name
  );
}
function areaStarterPreview(item) {
  const layers = areaStarterLayers(item).slice(0, -1);
  return all.map(
    (i) =>
      layers.find((l) => l.pixels[i])?.pixels[i] || {
        ...defaults,
        fx: 9,
        react: 0,
        level: 0,
      },
  );
}
function applyAreaStarter(item) {
  const ink = homeInk();
  const layers = areaStarterLayers(item);
  homeEdit((p) => {
    resetSequence();
    delete p.piece;
    p.background = false;
    p.settings = all.map(() => ({ ...defaults, react: 0 }));
    home.selectedResponse = layers.at(-1);
    if (ink) layers.splice(layers.length - 1, 0, ink);
    p.stack = layers;
    p.active = 0;
    home.area = p.stack[0];
  });
}

// Outline the affected keys without changing the renderer, frame history or USB.
function areaOutline(layer) {
  const keys = new Set(layer ? areaKeys(layer) : []);
  for (const k of board.keys)
    k.caption.parentElement.classList.toggle("areaOutline", keys.has(k));
}
function areaHint(node, layer) {
  node.onpointerenter = () => areaOutline(layer);
  node.onpointerleave = () => areaOutline(null);
  node.addEventListener("focusin", () => areaOutline(layer));
  node.addEventListener("focusout", () => areaOutline(null));
}
