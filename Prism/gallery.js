"use strict";
// Five rows of pixels. 1/2/3 are separate colour stops. Dots belong to the background.
const paints = {
  cherry: ["#ff235c", "#ff729e", "#ffe3ca"],
  solar: ["#ff4221", "#ffae16", "#fffaad"],
  lagoon: ["#16e5ff", "#3567ff", "#b5fffc"],
  jade: ["#a5ff34", "#00e39e", "#e8ffad"],
  iris: ["#b35bff", "#fd3dab", "#4dfaff"],
  nova: ["#ffa131", "#fa2475", "#9241fe"],
  polar: ["#dceaff", "#68acff", "#33fff3"],
  toxic: ["#a262ff", "#baff19", "#ff8935"],
  candy: ["#ff54ad", "#51d7ff", "#ffe274"],
  steel: ["#fff5dc", "#ff292c", "#5695ff"],
};
const pictures = [
  [
    "Пульс",
    "cherry",
    12,
    "...11...11.../..1321.1221../..111111111../...2111112.../.....111.....",
  ],
  [
    "Взгляд",
    "toxic",
    14,
    "....11111..../..11..2..11../.1...232...1./..11..2..11../....11111....",
  ],
  [
    "Феникс",
    "solar",
    15,
    "1.....3.....1/12...232...21/.122..3..221./..112333211../....21.12....",
  ],
  [
    "404",
    "lagoon",
    17,
    ".1.1.222.1.1./.1.1.2.2.1.1./.333.2.2.333./...1.2.2...1./...1.222...1.",
  ],
  [
    "Двойная спираль",
    "iris",
    13,
    "11...222...11/..1.2...2.1../...3.....3.../..2.1...1.2../22...111...22",
  ],
  [
    "Кицунэ",
    "solar",
    18,
    ".1.........1./.121..3..121./..113333311../...1311131.../.....222.....",
  ],
  [
    "Бит на экране",
    "jade",
    12,
    "....2.....1../.1..1.3.2.1../.1.21.1.1.12./21.11.121.11./1111111111111",
  ],
  [
    "Кассета",
    "candy",
    14,
    ".11111111111./.13333333331./.13.22222.31./.111.....111./..222222222..",
  ],
  [
    "Песочные часы",
    "nova",
    16,
    "...1111111.../....23332..../.....232...../....2.3.2..../...1333331...",
  ],
  [
    "Клык",
    "steel",
    19,
    ".111.....111./..211...112../...2211122.../...3.222.3.../.....222.....",
  ],
  [
    "Лунный серп",
    "polar",
    18,
    "....111...3../...11..3...../...12.....2../...11..2...../....111......",
  ],
  [
    "Корона",
    "solar",
    13,
    ".3....3....3./.21..121..12./.21111211112./..222222222../..313131313..",
  ],
  [
    "Череп",
    "steel",
    14,
    "....11111..../...1111111.../...1221221.../....11.11..../....1.1.1....",
  ],
  [
    "Драконий хвост",
    "jade",
    15,
    ".1111.....23./.1..1....222./.2..222..2.../.2....2222.../33...........",
  ],
  [
    "Гроза",
    "lagoon",
    17,
    "..22222222.../.2222232222../.....33....../....3333...../......3......",
  ],
  [
    "Два сердца",
    "cherry",
    4,
    ".1.1.....2.2./13111...23222/11111...22222/.111.....222./..1.......2..",
  ],
  [
    "Бабочка",
    "iris",
    13,
    "11.........11/123...3...321/.123.333.321./..22..3..22../.21.......12.",
  ],
  [
    "Кардиограмма",
    "jade",
    12,
    ".....3......./.....2...1.../111.12..1.111/...1..21...../......3......",
  ],
  [
    "Клинок",
    "polar",
    14,
    "..........33./........331../...2..331..../....231....../..11.2.......",
  ],
  [
    "Закат в горах",
    "nova",
    18,
    ".....111...../..3.12221.3../.333.222.333./33.333.333.33/2222222222222",
  ],
  [
    "Краб",
    "cherry",
    19,
    "1.1.......1.1/111.3...3.111/.11222222211./..21.111.12../.1..1...1..1.",
  ],
  [
    "Бесконечность",
    "candy",
    12,
    "..11.....22../.1..1...2..2./1....333....2/.1..2...1..2./..22.....11..",
  ],
  [
    "Портал",
    "toxic",
    16,
    "...1111111.../..12.....21../.12..333..21./..12.....21../...1111111...",
  ],
  [
    "Восход",
    "solar",
    15,
    "..1...1...1../...1.....1.../.1...222...1./....23332..../1111111111111",
  ],
].map(([name, paint, fx, grid]) => ({
  name,
  colors: paints[paint],
  fx,
  rows: grid.split("/"),
}));

// Separate motion, colour and direction for keys and housing.
const scenes = [
  ["Полярная буря", "lagoon", 0, 15, 32, 55, 4, 13],
  ["Солнечный ветер", "solar", 15, 90, 52, 48, 3, 12],
  ["Лазерный тоннель", "iris", 16, 0, 45, 32, 1, 14],
  ["Северный лёд", "polar", 18, 155, 28, 64, 4, 0],
  ["Кислотный дождь", "jade", 7, 0, 34, 52, 2, 7],
  ["Пурпурный шторм", "nova", 13, 25, 48, 35, 3, 15],
  ["Импульс ядра", "toxic", 12, 0, 52, 42, 1, 5],
  ["Ретроаркада", "candy", 14, 0, 47, 50, 3, 1],
  ["Красная линия", "steel", 19, 180, 51, 25, 5, 12],
  ["Сбой сигнала", "iris", 17, 0, 38, 53, 2, 17],
  ["Сакура ночью", "cherry", 6, 135, 26, 34, 4, 18],
  ["Пески Марса", "nova", 1, 25, 23, 70, 1, 4],
  ["Дуэль", "steel", 1, 0, 40, 45, 5, 12, "duel"],
  ["Тактика", "jade", 9, 0, 55, 50, 2, 14, "fps"],
  ["Ночной набор", "polar", 9, 0, 36, 45, 4, 4, "type"],
  ["Ритм", "candy", 13, 90, 49, 26, 3, 16, "rhythm"],
].map(([name, paint, fx, angle, speed, size, react, rim, style]) => ({
  name,
  colors: paints[paint],
  fx,
  angle,
  speed,
  size,
  react,
  rim,
  style,
}));

const fullRGB = ["#ff0000", "#00ff00", "#0000ff"];
// The second collection is also listed in the global preset search.
// Reactive scenes live on a removable layer, including their optional fill.
const pullScenes = [
  ["Радужный захват", 9, 0, 37, 21, 31],
  ["Световая штора", 9, 0, 45, 28, 33],
  ["Струна в темноте", 9, 0, 48, 34, 32],
  ["Бирюзовый след", 9, 0, 55, 24, 32, ["#00ebff", "#1c55ff", "#ee29ff"]],
  ["Фуксия и неон", 9, 0, 40, 30, 32, ["#ec00ff", "#ff2851", "#4b00ff"]],
  ["Два ядра", 50, 0, 57, 14],
  ["Синяя лагуна", 51, 0, 51, 24, 0, ["#0823ff", "#007bff", "#00fffb"]],
  ["Бегущая радуга", 52, 0, 61, 20, 0, ["#00eaea", "#ff00ea", "#3524ff"]],
  ["Радужный прибой", 53, 12, 59, 38],
].map(([name, fx, angle, speed, size, react = 0, colors]) => ({
  name,
  fx,
  angle,
  speed,
  size,
  react,
  colors: colors ?? fullRGB,
  only: !!react && !colors,
  reel: true,
  pull: true,
}));
const firstReel = [
  ["Синий всплеск", 9, 0, 45, 46, 22, ["#002aff", "#00cfff", "#002aff"]],
  ["Розовая дымка", 9, 0, 52, 55, 22, ["#ea00b0", "#ff28fe", "#8c00ff"]],
  ["Вспышка фуксии", 9, 0, 36, 45, 23, ["#ff00dc", "#fa22ff", "#9200ff"]],
  ["Перелив по рядам", 36, 90, 54, 39],
  ["Призма по диагонали", 36, 28, 58, 33],
  ["Цветовые кольца", 37, 0, 49, 32],
  ["Два солнца", 38, 0, 45, 21],
  ["Радужный вихрь", 39, 15, 53, 47],
  ["Кристаллы", 40, 0, 42, 18],
  ["Шёлковая волна", 41, 20, 45, 44],
  ["Радужный импульс", 9, 0, 45, 30, 24],
].map(([name, fx, angle, speed, size, react = 0, colors = fullRGB]) => ({
  name,
  fx,
  angle,
  speed,
  size,
  react,
  colors,
  reel: true,
}));

const reel = [...pullScenes, ...firstReel];

function artPixels(board, rows) {
  const pixels = new Map();
  // Project each lit dot onto a physical LED. Sampling the other way
  // around loses strokes wherever a wide key spans two or more columns.
  const levels = [...new Set(board.keys.map((k) => k.y))];
  rows.forEach((row, r) => {
    const ids = board.keys
      .filter((k) => k.y === levels[r])
      .flatMap((k) => k.ids);
    const used = new Set();
    const targets = [];
    for (let col = 0; col < row.length; col++) {
      const digit = Number(row[col]);
      if (!digit) continue;
      const x = 1.85 + col * 0.97;
      const distance = (i) => Math.abs(board.lamps[i].x - x);
      const candidates = ids
        .filter((i) => distance(i) <= 1.18)
        .sort((a, b) => distance(a) - distance(b));
      targets.push({ digit, candidates });
    }
    // Reserve scarce positions first, especially around the spacebar.
    targets.sort((a, b) => a.candidates.length - b.candidates.length);
    for (const { digit, candidates } of targets) {
      const id = candidates.find((i) => !used.has(i));
      if (id !== undefined) {
        pixels.set(id, digit);
        used.add(id);
      }
    }
  });
  return pixels;
}
function recipe(board, item) {
  if (item.shape) return trailRecipe(board, item);
  const ink = item.rows ? artPixels(board, item.rows) : null;
  const codes = [];
  for (const key of board.keys) for (const i of key.ids) codes[i] = key.code;
  return board.lamps.map((lamp, i) => {
    const edge = lamp.zone !== "Клавиши";
    const base = { ...defaults, colors: item.colors, fx: item.fx };
    if (ink) {
      const n = ink.get(i);
      if (!n)
        return {
          ...base,
          fx: edge ? 1 : 9,
          level: edge ? 26 : 0,
          react: edge ? 1 : 0,
          speed: 30,
          part: edge ? "edge" : "back",
        };
      return {
        ...base,
        colors: [...item.colors.slice(n - 1), ...item.colors.slice(0, n - 1)],
        part: "ink",
        speed: 46,
        level: 100,
        react: 4,
      };
    }
    const { angle, speed, size, react } = item;
    const s = { ...base, angle, speed, size, react };
    if (item.pull)
      return {
        ...s,
        ...(s.fx === 52
          ? { center: [8, board.keys.find((k) => k.code === "KeyG").y + 0.5] }
          : {}),
        only: item.only,
        level: 100,
        part: "ink",
        blend: item.only ? "screen" : "normal",
      };
    if (item.reel)
      return { ...s, only: !!react, level: 100, part: edge ? "edge" : "back" };
    if (edge) return { ...s, fx: item.rim, angle: 0, level: 66, part: "edge" };
    const code = codes[i];
    const action = /^Key[WASD]$|^Arrow/.test(code);
    const special = /Shift|Control|Space|Escape|Enter/.test(code);
    switch (item.style) {
      case "duel":
        s.colors =
          lamp.x < 8
            ? ["#ff1747", "#ff5316", "#ff9773"]
            : ["#1451ff", "#23aaff", "#57faff"];
        s.angle = lamp.x < 8 ? 0 : 180;
        if (code === "Space") s.fx = 4;
        break;
      case "fps":
        s.level = action ? 100 : special ? 68 : 13;
        if (special) s.colors = paints.solar;
        if (action) s.fx = 12;
        break;
      case "type":
        s.level = /^Key/.test(code) ? 38 : 13;
        if (special) {
          s.level = 60;
          s.colors = paints.cherry;
        }
        break;
      case "rhythm":
        if (/^Key[DFJK]$/.test(code)) {
          s.fx = 9;
          s.level = 100;
          s.colors = paints.solar;
        } else s.level = 30;
        break;
    }
    return s;
  });
}

// Rows are ragged. Peel each physical row at both ends instead of assuming
// a rectangular key matrix, and keep every segment of Space individually.
function keyPath(board, shape) {
  const rows = new Map();
  for (const k of board.keys) {
    if (!rows.has(k.y)) rows.set(k.y, []);
    rows.get(k.y).push(...k.ids);
  }
  const list = [...rows.values()];
  if (shape === "snake")
    return list.flatMap((row, i) => (i % 2 ? row.reverse() : row));
  if (shape === "columns") {
    const bins = new Map();
    for (const id of list.flat()) {
      const x = Math.floor(board.lamps[id].x);
      if (!bins.has(x)) bins.set(x, []);
      bins.get(x).push(id);
    }
    return [...bins.keys()]
      .sort((a, b) => a - b)
      .flatMap((x, i) => (i % 2 ? bins.get(x).reverse() : bins.get(x)));
  }
  const ids = [];
  while (list.length) {
    ids.push(...list.shift());
    for (const row of list.slice(0, -1)) if (row.length) ids.push(row.pop());
    if (list.length) ids.push(...list.pop().reverse());
    for (const row of list.slice().reverse())
      if (row.length) ids.push(row.shift());
    if (shape === "border") break;
  }
  return ids;
}
const trails = [
  ["Фотонный след", "spiral", "polar", 30, 33, 38, 17, 0],
  ["Закат в Токио", "snake", "nova", 31, 23, 56, 19, 15],
  ["Ледяное кольцо", "border", "lagoon", 32, 50, 37, 6, 16],
  ["Сигнальные огни", "columns", "jade", 33, 19, 42, 13, 7],
  ["Карамельная лента", "spiral", "candy", 34, 18, 70, 10, 1],
  ["Вспышка звезды", "snake", "steel", 35, 44, 65, 16, 12],
].map(([name, shape, paint, fx, speed, size, react, rim]) => ({
  name,
  shape,
  colors: paints[paint],
  fx,
  speed,
  size,
  react,
  rim,
}));
function trailRecipe(board, item) {
  const path = keyPath(board, item.shape);
  const positions = new Map(path.map((id, j) => [id, j / path.length]));
  const { colors, speed, size, react, fx } = item;
  return board.lamps.map((lamp, id) => {
    const base = { ...defaults, colors, speed, size, react };
    if (lamp.zone !== "Клавиши")
      return { ...base, fx: item.rim, level: 45, part: "edge" };
    if (!positions.has(id)) return { ...base, fx: 0, level: 16, part: "back" };
    return {
      ...base,
      fx,
      phase: positions.get(id),
      steps: path.length,
      routeId: item.name,
      part: "ink",
      level: 100,
      blend: "screen",
    };
  });
}
