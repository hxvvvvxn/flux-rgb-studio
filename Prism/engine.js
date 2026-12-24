"use strict";
const presets = {
  "Полярное сияние": ["#18ffe0", "#475cff", "#cc52ff"],
  Лава: ["#ff2856", "#ff7324", "#ffdd67"],
  Ледник: ["#d0ffff", "#23d7ff", "#2154ff"],
  Сакура: ["#ffe1f6", "#ff4c9a", "#ab4fff"],
  Матрица: ["#beff68", "#00ed76", "#018882"],
  "Розовый лёд": ["#ff56ac", "#e7c6ff", "#34ffff"],
  Кинцуги: ["#ffd05e", "#582211", "#fff5bc"],
  Кобальт: ["#0816bb", "#1399ff", "#e4ffff"],
  Медуза: ["#2cf68b", "#008da9", "#ce55ff"],
  Янтарь: ["#ff4422", "#ffaf22", "#fff3ba"],
  Дымка: ["#617ab9", "#d8e6ff", "#b88dff"],
  Закат: ["#ffce87", "#ff4488", "#6824fc"],
};
const effects = [
  "Сияние",
  "Волна",
  "Спектр",
  "Вихрь",
  "Дыхание",
  "Комета",
  "Искры",
  "Дождь",
  "Градиент",
  "Статика",
  "Рябь",
  "Отклик",
  "Биение",
  "Плазма",
  "Сканер",
  "Пламя",
  "Орбиты",
  "Глитч",
  "Блики",
  "Молния",
  "Ротор",
  "Гало",
  "Ступени",
  "Прилив",
  "Шахматы",
  "Кардио",
  "Лазурь",
  "Созвездие",
  "Цикл",
  "Ленты",
];
const routeEffects = [
  "Погоня",
  "Маятник",
  "Две искры",
  "Маяки",
  "Перелив",
  "Импульс",
];
// IDs 30–35 are reserved for ordered paths in existing profiles.
const isRoute = (id) =>
  id >= effects.length && id < effects.length + routeEffects.length;
const reelEffects = [
  "Призма RGB",
  "Круги RGB",
  "Двойной ток",
  "Вертушка",
  "Калейдоскоп",
  "Шёлк",
  "Чёрная дыра",
  "Жидкий RGB",
  "Гроза",
  "Кибердождь",
  "Жидкий металл",
  "Полярный свет",
  "Сверхновая",
  "Глубина",
  "Близнецы",
  "Лагуна",
  "Змейка RGB",
  "Накат",
  "Поток RGB",
  "Голограмма",
  "Аврора Pro",
  "Ртуть",
  "Сияние льда",
  "Жидкий хром",
  "Неоновый дождь",
];
const reelStart = effects.length + routeEffects.length;
const motionIds = [
  ...effects.keys(),
  ...reelEffects.map((_, i) => reelStart + i),
];
function fxName(i) {
  return (
    effects[i] ?? routeEffects[i - effects.length] ?? reelEffects[i - reelStart]
  );
}
const reactions = [
  "Без реакции",
  "Кольцо света",
  "Вспышка",
  "Крест",
  "Ореол",
  "Нагрев",
  "Эхо",
  "Горизонталь",
  "Вертикаль",
  "Диагонали",
  "Призма",
  "Огненный след",
  "Спираль",
  "Звёздная пыль",
  "Луч",
  "Затмение",
  "Салют",
  "Сонар",
  "Север",
  "Лепестки",
  "Шлейф",
  "Разлом",
  "Всплеск",
  "Заливка",
  "Хрома",
  "Гравитация",
  "Ударная волна",
  "Тепловая карта",
  "Цепная молния",
  "Чернила",
  "Призрачный след",
  "Притяжение",
  "Струна RGB",
  "Занавес",
  "Воронка",
  "Электродуга",
  "Послесвечение",
  "Горизонт событий",
  "Неоновый след",
  "Разряд",
  "Инерция",
  "Коллапс",
  "Цепной разряд",
  "Тепловой след",
  "Ударный фронт",
];
const defaults = {
  fx: 0,
  colors: presets["Полярное сияние"],
  speed: 45,
  level: 85,
  size: 45,
  angle: 15,
  react: 1,
};
function layout(model) {
  const made = model === "68",
    lamps = [],
    keys = [];
  const labels = {
    Backspace: "⌫",
    Escape: "Esc",
    ControlLeft: "Ctrl",
    ControlRight: "Ctrl",
    MetaLeft: "Win",
    AltLeft: "Alt",
    AltRight: "Alt",
    ShiftLeft: "Shift",
    ShiftRight: "Shift",
    CapsLock: "Caps",
    ArrowUp: "↑",
    ArrowLeft: "←",
    ArrowDown: "↓",
    ArrowRight: "→",
    PageUp: "PgUp",
    PageDown: "PgDn",
    Delete: "Del",
    Insert: "Ins",
    Backquote: "~",
    Minus: "-",
    Equal: "=",
    BracketLeft: "[",
    BracketRight: "]",
    Backslash: "\\",
    Semicolon: ";",
    Quote: "'",
    Comma: ",",
    Period: ".",
    Slash: "/",
  };
  function row(y, desc) {
    let x = 0;
    for (const token of desc.split(" ")) {
      let [name, w] = token.split(":");
      w = Number(w) || 1;
      if (name) {
        const code = /^[A-Z]$/.test(name)
          ? "Key" + name
          : /^\d$/.test(name)
            ? "Digit" + name
            : name;
        const parts = model !== "79" && code === "Space" ? 3 : 1;
        let ids = [];
        for (let j = 0; j < parts; j++) {
          ids.push(lamps.length);
          lamps.push({
            x: x + (w * (j + 0.5)) / parts,
            y: y + 0.5,
            zone: "Клавиши",
            name: (labels[name] || name) + (parts > 1 ? " " + (j + 1) : ""),
          });
        }
        keys.push({ x, y, w, code, label: labels[name] || name, ids });
      }
      x += w;
    }
  }
  if (!made)
    row(
      0,
      "Escape :.5 F1 F2 F3 F4 :.25 F5 F6 F7 F8 :.25 F9 F10 F11 F12" +
        " Insert Delete",
    );
  const y = made ? 0 : 1.28;
  row(
    y,
    (made ? "Escape" : "Backquote") +
      " 1 2 3 4 5 6 7 8 9 0 Minus Equal Backspace:2 " +
      (made ? "Home" : ""),
  );
  row(
    y + 1,
    "Tab:1.5 Q W E R T Y U I O P BracketLeft BracketRight Backslash:1.5 " +
      (made ? "Delete" : ""),
  );
  row(
    y + 2,
    "CapsLock:1.75 A S D F G H J K L Semicolon Quote Enter:2.25 " +
      (made ? "PageUp" : ""),
  );
  row(
    y + 3,
    "ShiftLeft:2.25 Z X C V B N M Comma Period Slash ShiftRight:1.75 ArrowUp " +
      (made ? "PageDown" : ""),
  );
  row(
    y + 4,
    "ControlLeft:1.25 MetaLeft:1.25 AltLeft:1.25 Space:6.25 AltRight Fn " +
      "ControlRight" +
      " ArrowLeft ArrowDown ArrowRight",
  );
  if (made) {
    for (let r = 0; r < 3; r++)
      for (let i = 62; i >= 0; i--)
        lamps.push({
          zone: "Панель",
          x: ((i + 0.5) * 16) / 63,
          y: -0.88 + r * 0.24,
          name: "Панель " + (r + 1) + " · " + (i + 1),
        });
    for (let s = 0; s < 2; s++)
      for (let i = 0; i < 13; i++)
        lamps.push({
          zone: s ? "Справа" : "Слева",
          x: s ? 16.25 : -0.25,
          y: (((s ? 12 - i : i) + 0.5) * 5) / 13,
          name: (s ? "Справа " : "Слева ") + (s ? 13 - i : i + 1),
        });
  }
  return { lamps, keys };
}
const clamp = (v) => Math.min(1, Math.max(0, v)),
  frac = (v) => v - Math.floor(v),
  wave = (v) => 0.5 + 0.5 * Math.cos(v * Math.PI * 2);
function mix(a, b, v) {
  return a.map((n, i) => n + (b[i] - n) * v);
}
function palette(c, f) {
  const p = frac(f) * 3,
    i = Math.floor(p);
  return mix(c[i], c[(i + 1) % 3], p - i);
}
function prepare(s) {
  const rad = (s.angle * Math.PI) / 180;
  return {
    ...s,
    ...(s.react > 0 && s.react < 41 && s.trail != null
      ? { decay: Math.max(20, (s.decay ?? 100) * (0.52 + s.trail / 100)) }
      : {}),
    accentRGB: s.accent
      ? s.accent
          .slice(1)
          .match(/../g)
          .map((h) => parseInt(h, 16))
      : null,
    cos: Math.cos(rad),
    sin: Math.sin(rad),
    rgb: s.colors.map((hex) =>
      hex
        .slice(1)
        .match(/../g)
        .map((h) => parseInt(h, 16)),
    ),
  };
}
// Interpolate through all six saturated RGB sectors, including the wrap at red.
function spectrum(phase) {
  const h = frac(phase) * 6;
  return [0, 4, 2].map((n) => 255 * clamp(Math.abs(((h + n) % 6) - 3) - 1));
}
function anchoredRGB(s, phase) {
  const weights = spectrum(phase);
  return [0, 1, 2].map((c) =>
    Math.min(
      255,
      s.rgb.reduce((sum, stop, i) => sum + (stop[c] * weights[i]) / 255, 0),
    ),
  );
}

// Moving fronts grow from a press, stay live while held and retract from
// the radius actually reached. A quick tap still produces a short pulse.
function pullColor(s, mode, l, seconds, hits, k, base) {
  const rate = ((0.45 + s.speed / 60) * 100) / (s.decay ?? 100);
  let best = -Infinity,
    intensity = 0,
    phase = 0;
  for (const h of hits) {
    const delay = s.trigger === "hold" ? 0.16 : 0;
    const start = s.trigger === "release" ? h.up : h.time + delay;
    if (
      start == null ||
      seconds < start ||
      (delay && h.up != null && h.up < start)
    )
      continue;
    const age = (seconds - start) * rate;
    const duration =
      s.trigger === "release"
        ? 0.58
        : h.up == null
          ? Infinity
          : Math.max(0.23, (h.up - start) * rate);
    const back = Math.max(0, age - duration);
    const reach = Math.min(18, Math.min(age, duration) * 31) - back * 26;
    if (reach < -1) continue;
    const x = l.x - h.x,
      y = l.y - h.y;
    const along = x * s.cos + y * s.sin,
      across = y * s.cos - x * s.sin;
    let d = Math.hypot(x, y),
      gain = 1;
    if (mode === 32) {
      // At zero degrees the adjacent rows must stay exactly as painted.
      gain = clamp(1 - Math.abs(across) * 1.65);
      d = Math.abs(along);
    } else if (mode === 33) {
      d = Math.abs(along) + 0.16 * Math.abs(across);
    }
    const a = gain * clamp(0.74 + (reach - d) * 0.82);
    // Voronoi split for held chords, avoiding an order-dependent wash to white.
    const score = a * 32 - d;
    if (!a || score <= best) continue;
    best = score;
    intensity = a;
    const path = mode === 32 ? along : d;
    phase = 0.83 + path * k - (age - 2 * back) * (s.reverse ? -0.84 : 0.84);
  }
  if (!intensity) return base;
  return mix(
    base,
    s.accentRGB || spectrum(phase),
    (intensity * (s.power ?? 100)) / 100,
  );
}

function contactWindow(h, trigger, now) {
  const start =
    trigger === "release" ? h.up : h.time + (trigger === "hold" ? 0.16 : 0);
  if (start == null || start > now || (h.up != null && h.up < start))
    return null;
  return {
    start,
    end: trigger === "release" ? start + 0.28 : (h.up ?? Infinity),
  };
}
// Arc and afterglow track the real release time, including long holds.
function contactColor(s, mode, l, id, now, hits, k, base) {
  const rate = ((0.45 + s.speed / 60) * 100) / (s.decay ?? 100);
  let prev = null,
    strength = 0,
    tint;
  for (const h of hits) {
    const span = contactWindow(h, s.trigger, now);
    if (!span) continue;
    const age = (now - span.start) * rate,
      tail = Math.max(0, now - span.end) * rate;
    const dx = l.x - h.x,
      dy = l.y - h.y,
      d = Math.hypot(dx, dy);
    let alpha = 0,
      hue;
    if (mode === 34) {
      const orbit = (Math.atan2(dy, dx) / Math.PI) * (s.reverse ? -1 : 1);
      const r = d * k * 1.7;
      const swirl = orbit + 1.15 * Math.log(0.12 + r) + age * 1.8;
      alpha =
        clamp(1.1 + age * 3 - r * 2) *
        Math.exp(-r * 1.3 - tail * 3) *
        (0.32 + 0.68 * wave(swirl) ** 2);
      hue = palette(s.rgb, swirl * 0.5 + r);
      if (s.gate || h.ids.includes(id)) {
        alpha = Math.exp(-tail * 4);
        hue = mix(s.rgb[2], [0, 0, 0], clamp(age * 4));
      }
    }
    if (mode === 35) {
      alpha = Math.exp(-d * d * 3 - tail * 6);
      hue = mix(s.rgb[1], [255, 255, 255], 0.6);
      if (prev && span.start <= prev.end && now <= span.end + 0.45 / rate) {
        const vx = prev.h.x - h.x,
          vy = prev.h.y - h.y;
        const f = clamp((dx * vx + dy * vy) / (vx * vx + vy * vy || 1));
        const tick = Math.floor(age * 16);
        const bend =
          (0.48 * Math.sin(f * 16 + tick * 4) +
            0.24 * Math.sin(f * 32 - tick)) *
          Math.sin(f * Math.PI);
        const a = Math.atan2(vy, vx);
        const gap = Math.hypot(
          dx - vx * f + Math.sin(a) * bend,
          dy - vy * f - Math.cos(a) * bend,
        );
        const spark = Math.exp(
          -gap * gap * k * 42 - Math.max(tail, (now - prev.end) * rate) * 8,
        );
        if (spark > alpha) {
          alpha = spark;
          hue = mix(palette(s.rgb, f - age * 2), [255, 255, 255], spark ** 3);
        }
      }
      if (span.end >= now) prev = { h, end: span.end };
    }
    if (mode === 36) {
      const glow =
        s.gate || h.ids.includes(id) ? 1 : 0.34 * Math.exp(-d * d * k * 7);
      alpha = glow * Math.exp(-1.85 * tail) * clamp(3 - tail);
      hue = mix(s.rgb[0], s.rgb[2], clamp(tail * 0.85));
    }
    if (alpha > strength) {
      strength = alpha;
      tint = hue;
    }
  }
  return strength > 0.003
    ? mix(base, s.accentRGB || tint, (strength * (s.power ?? 100)) / 100)
    : base;
}
// Compute the moving contact geometry once per hit and sample it across the board.
// Cache only the last instant for a held key. No state survives in a profile.
const particleCache = new WeakMap();
function sparks(h, age, s) {
  const found = particleCache.get(h);
  if (
    found &&
    found.age === age &&
    found.angle === s.angle &&
    found.reverse === s.reverse
  )
    return found.points;
  const points = [];
  for (let n = 0; n < 7; n++) {
    const t = age - n * 0.024;
    if (t < 0 || t >= 1.55) continue;
    const sign = (n % 2 ? 1 : -1) * (s.reverse ? -1 : 1);
    const x = sign * (2 + n * 0.78) * t;
    const y = 8 * t * t - (4 + (n % 3) * 2) * t;
    points.push({
      x: x * s.cos - y * s.sin,
      y: y * s.cos + x * s.sin,
      hue: n / 7 + t * 0.22,
    });
  }
  particleCache.set(h, { age, angle: s.angle, reverse: s.reverse, points });
  return points;
}
function kineticColor(s, l, now, hits, base) {
  const rate = ((0.45 + s.speed / 60) * 100) / (s.decay ?? 100);
  let prev = null,
    strength = 0,
    hue = 0,
    white = 0;
  const width = 0.32 + 0.006 * s.size;
  for (const h of hits) {
    const span = contactWindow(h, s.trigger, now);
    if (!span) continue;
    const age = (now - span.start) * rate,
      tail = Math.max(0, now - span.end) * rate;
    const dx = l.x - h.x,
      dy = l.y - h.y,
      d = Math.hypot(dx, dy);
    let alpha = 0,
      f = 0,
      shine = 0;
    if (s.react === 37) {
      // Infall accelerates near a dark core. Release collapses the disk.
      if (tail > 0.68) continue;
      const spin = ((s.reverse ? -1 : 1) * Math.atan2(dy, dx)) / Math.PI;
      const r = d / (1 + width);
      const phase = Math.sqrt(r + 0.01) * 1.46 + age * 1.46;
      const arm = wave(phase + spin - 0.15 * Math.sin(r * 2)) ** 4;
      const radius = clamp(0.17 + age * 2.3) * clamp(1 - tail / 0.68);
      alpha =
        clamp(radius * 5.2 - r) *
        (0.18 + 0.82 * arm) *
        clamp(d * 1.35) *
        radius;
      if (d < 0.1)
        alpha = clamp(1 - age * 4) + clamp(1 - Math.abs(tail - 0.4) * 4);
      f = phase * 0.5 + spin * 0.28;
    } else if (s.react === 40) {
      if (age > 1.72) continue;
      alpha = clamp(1 - d) * clamp(1 - 4 * age);
      for (const p of sparks(h, age, s)) {
        const q = ((dx - p.x) ** 2 + (dy - p.y) ** 2) / (width * width);
        const spark = clamp(1.7 - age) * Math.exp(-q);
        if (spark > alpha) {
          alpha = spark;
          f = p.hue;
          shine = 0.32 * spark;
        }
      }
    } else {
      // Join recent keystrokes in order, even after key-up.
      const lightning = s.react === 39;
      const a = prev;
      prev = { h, span };
      if (age > (lightning ? 0.8 : 1.55)) continue;
      alpha =
        clamp(1 - age * (lightning ? 2 : 0.75)) *
        Math.exp((-d * d) / (width * width));
      f = age * 0.48 + h.x * 0.055;
      if (a && span.start - a.span.end < 0.65 && span.start >= a.span.start) {
        const vx = h.x - a.h.x,
          vy = h.y - a.h.y,
          len = Math.hypot(vx, vy);
        if (len > 0.01) {
          const pos = clamp(1 + (dx * vx + dy * vy) / (len * len));
          const along = (pos - 1) * len;
          const jitter = lightning
            ? Math.sin(pos * 21 + Math.floor(age * 16) * 3) *
              Math.sin(Math.PI * pos) *
              0.68
            : 0;
          const cross = (dy * vx - dx * vy) / len - jitter;
          const edge = Math.hypot(
            dx - (vx * along) / len,
            dy - (vy * along) / len,
          );
          const beam = lightning
            ? Math.exp(-((cross / (width * 0.95)) ** 2)) *
              clamp(1.8 - edge) *
              (0.6 + 0.4 * wave(age * 9)) *
              clamp(1 - age * 1.5)
            : Math.exp(-((edge / width) ** 2)) *
              clamp(1 - age * 0.66) *
              (0.4 + 0.6 * wave(pos * 0.6 - age * 1.55));
          alpha = Math.max(alpha, beam);
          f = pos * 0.65 - age * 0.5;
          if (lightning) shine = 0.65 * beam;
        }
      }
    }
    if (alpha > strength) {
      strength = alpha;
      hue = f;
      white = shine;
    }
  }
  if (strength < 0.004) return base;
  const tint = s.accentRGB || mix(palette(s.rgb, hue), [255, 255, 255], white);
  return mix(base, tint, clamp((strength * (s.power ?? 100)) / 100));
}
// Distance is in key pitches. Accumulate light in linear intensity and
// compress peaks at the end so rapid typing still leaves visible colour.
function pulseLight(s, l, now, hits, base) {
  if (!hits.length || s.power === 0) return base;
  const rate = 0.36 + s.speed / 64,
    lifetime = (s.decay ?? 100) / 100;
  const radius = 1.5 + s.size * 0.15,
    tail = 0.1 + (s.trail ?? 48) * 0.014;
  const turn = s.reverse ? -1 : 1;
  let previous,
    heat = 0,
    energy = 0,
    red = 0,
    green = 0,
    blue = 0;
  for (const h of hits) {
    const span = contactWindow(h, s.trigger, now);
    if (!span) continue;
    const age = ((now - span.start) * rate) / lifetime;
    const released = (Math.max(0, now - span.end) * rate) / lifetime;
    const dx = l.x - h.x,
      dy = l.y - h.y,
      d = Math.hypot(dx, dy);
    const u = dx * s.cos + dy * s.sin,
      v = dy * s.cos - dx * s.sin;
    let a = 0,
      tint;
    if (s.react === 41) {
      // A contracting ring and three spiral arms collapse into a hot core.
      if (age > 2.6 + tail || d > radius) continue;
      const r = d / radius,
        phase = (Math.atan2(v, u) * turn) / Math.PI;
      const fall = clamp(age / 1.26),
        front = (1 - fall * fall) * radius;
      const arm = wave(phase * 1.5 + r * 1.9 + age * (1.3 + fall)) ** 3;
      const disk =
        Math.exp(-Math.abs(d - front) / (0.34 + tail)) * (0.36 + 0.64 * arm);
      const core = Math.exp(-d * d * 1.3) * (0.32 + 0.68 * fall);
      a =
        (disk + core) *
        clamp(1.35 - r) *
        Math.exp((-Math.max(0, age - 1.26) * 4) / tail);
      tint = mix([110, 33, 255], [86, 245, 255], arm);
    } else if (s.react === 42) {
      // Join each consecutive pair, including intermediate keys in a chord.
      const prior = previous;
      previous = { ...h, start: span.start };
      if (age > 1.3 + tail) continue;
      a = Math.exp(-d * d * 2 - (age * 4) / tail);
      if (prior && span.start - prior.start < 1.6) {
        const x = prior.x - h.x,
          y = prior.y - h.y,
          len = Math.hypot(x, y);
        if (len > 0.01) {
          const q = clamp((x * dx + y * dy) / (len * len));
          const bend =
            Math.sin(Math.PI * q) *
            (0.12 + s.size * 0.008) *
            turn *
            (0.7 * Math.sin(q * 24 + age * 28 + s.cos) +
              0.35 * Math.cos(q * 51 - age * 22 + s.sin));
          const distance = Math.hypot(
            dx - q * x - (y * bend) / len,
            dy - q * y + (x * bend) / len,
          );
          const lag = age - (1 - q) * 0.19;
          if (lag > 0)
            a +=
              Math.exp(
                (-distance * distance) / (0.095 + s.size * 0.005) -
                  (lag * 4) / tail,
              ) * 1.8;
        }
      }
      tint = mix([88, 97, 255], [212, 255, 255], clamp(a));
    } else if (s.react === 43) {
      // A tap deposits heat. Held contacts sustain it and neighbours warm up.
      if (released > 5 || d > radius) continue;
      heat +=
        Math.exp(
          (-d * d) / (0.24 + s.size * 0.026) - (released * 2.7) / (0.35 + tail),
        ) *
        (0.46 + 0.24 * clamp(age * 2));
      continue;
    } else {
      // A sharp pressure front, two trailing bands and a short central flash.
      const lag = age - d / 9.5;
      if (d > radius || lag < -0.1 || lag > 2 * tail + 0.8) continue;
      const ring = Math.exp(-((lag / 0.074) ** 2));
      const wake =
        lag > 0
          ? Math.exp((-lag * 3.6) / tail) * (0.32 + 0.6 * wave(lag * 5))
          : 0;
      const directional = 0.82 + (0.18 * turn * u) / (d + 0.01);
      a = (ring + wake) * clamp((radius - d) / 1.3) * directional;
      tint = mix([255, 64, 114], [255, 226, 145], ring);
    }
    if (a < 0.003) continue;
    const c = s.accentRGB || tint;
    energy += a;
    red += a * c[0];
    green += a * c[1];
    blue += a * c[2];
  }
  if (heat > 0.003) {
    const c =
      s.accentRGB ||
      mix(
        mix([233, 16, 45], [255, 132, 15], clamp(heat)),
        [255, 250, 176],
        clamp(heat - 1),
      );
    return mix(
      base,
      c,
      clamp(((1 - Math.exp(-heat * 1.6)) * (s.power ?? 100)) / 100),
    );
  }
  if (energy < 0.003) return base;
  return mix(
    base,
    [red / energy, green / energy, blue / energy],
    clamp(((1 - Math.exp(-energy * 1.9)) * (s.power ?? 100)) / 100),
  );
}

// Timing belongs to a layer. The motion beneath its reaction uses the original clock.
// Reuse the same event window for all LEDs sampled in the same frame.
const timingCache = new WeakMap();
function responseWindow(s, seconds, hits) {
  const delay = (s.delayMs || 0) / 1000,
    duration = (s.durationMs || 0) / 1000;
  let memo = timingCache.get(hits);
  if (!memo || memo.seconds !== seconds || memo.size !== hits.length) {
    memo = { seconds, size: hits.length, windows: new Map() };
    timingCache.set(hits, memo);
  }
  const key = [delay, duration, s.trigger].join("/");
  if (memo.windows.has(key)) return memo.windows.get(key);
  const now = seconds - delay,
    active = [],
    tails = [];
  for (const h of hits) {
    const span = contactWindow(h, s.trigger, now);
    if (!span) continue;
    const age = now - span.start;
    if (duration && age >= duration) continue;
    const fade = Math.min(0.32, duration * 0.38);
    if (duration && age > duration - fade) {
      const t = clamp((duration - age) / fade);
      tails.push({ hit: h, weight: t * t * (3 - 2 * t) });
    } else active.push(h);
  }
  const view = { now, active, tails };
  memo.windows.set(key, view);
  return view;
}
function color(s, l, id, seconds, hits) {
  if (
    !(s.delayMs || s.durationMs) ||
    !hits.length ||
    !(s.react || s.fx === 10 || s.fx === 11)
  )
    return rawColor(s, l, id, seconds, hits);
  const { now, active, tails } = responseWindow(s, seconds, hits);
  const base = s.only ? null : rawColor(s, l, id, seconds, []);
  const layer = s.only ? s : { ...s, only: true };
  let light = active.length ? rawColor(layer, l, id, now, active) : [0, 0, 0];
  // A fading chord may use a partner only while that contact is still in the window.
  for (const { hit, weight } of tails) {
    const events = [hit];
    if ([35, 38, 39, 42].includes(s.react)) {
      const index = hits.indexOf(hit);
      const partner = hits[index - 1];
      if (
        partner &&
        (active.includes(partner) || tails.some((t) => t.hit === partner))
      )
        events.unshift(partner);
    }
    const rgb = rawColor(layer, l, id, now, events);
    for (let j = 0; j < 3; j++)
      light[j] = Math.max(light[j], Math.round(rgb[j] * weight));
  }
  return s.only ? light : composite(base, light, "screen", 100);
}
function rawColor(s, l, id, seconds, hits) {
  const t = seconds * (s.speed / 180) * (s.reverse ? -1 : 1),
    x = l.x - (s.center?.[0] ?? 8),
    y = l.y - (s.center?.[1] ?? 2.5),
    k = 1 / (3 + s.size * 0.23);
  const u = (x * s.cos + y * s.sin) * k,
    v = (y * s.cos - x * s.sin) * k;
  const seed = frac(Math.sin(id * 571 + 13) * 2345),
    dist = Math.hypot(x, y);
  let f = u - t,
    g = 1,
    rgb;
  switch (s.fx) {
    case 59: {
      // Moving caustics of a curved chrome sheet with a narrow specular band.
      const a = 6.7 * u + 1.6 * Math.sin(5.2 * v - t * 4) + t * 3;
      const b = 9 * v + 1.1 * Math.sin(5 * u + t * 4.4) - t * 2.7;
      const normal =
        0.54 * Math.cos(a) + 0.31 * Math.sin(b) + 0.15 * Math.sin(2 * a - b);
      const reflected = clamp(0.46 + normal * 0.67);
      const edge = Math.exp(-128 * (normal - 0.22) ** 2);
      const spec = wave(0.85 * normal + 0.3) ** 12;
      rgb = mix(
        mix(s.rgb[0], s.rgb[1], reflected),
        s.rgb[2],
        clamp(edge + 0.73 * spec),
      );
      g = 0.24 + 0.76 * clamp(reflected + edge + spec);
      break;
    }
    case 60: {
      // Stable column seeds avoid frame-to-frame random jumps.
      const lateral = y * s.cos - x * s.sin,
        down = x * s.cos + y * s.sin;
      const col = Math.floor(lateral + 0.5);
      const hash = frac(Math.sin(col * 71.37 + 3.1) * 3279.52);
      const path = 11 + s.size * 0.05;
      const lag = frac(hash + t * (0.74 + 0.92 * hash) - down / path) * path;
      const len = 0.9 + (s.trail ?? 48) * 0.065;
      const head = Math.exp(-((lag - 0.45) ** 2) / 0.19);
      g = clamp(head + Math.exp((-lag * 3.1) / len) * clamp((len - lag) * 2));
      rgb = mix(palette(s.rgb, hash + 0.09 * t), [235, 255, 255], head * 0.7);
      break;
    }
    case 57: {
      // Reflections across the changing normal of a liquid surface.
      const ax = 8 * u + t * 2.7 + 1.35 * Math.sin(10 * v - t * 3);
      const ay = 9 * v - t * 1.9 + 1.2 * Math.sin(6 * u + t * 4);
      const slope = 0.6 * Math.cos(ax) + 0.4 * Math.sin(ay);
      const rim = Math.exp(-75 * (slope - 0.18) ** 2);
      const steel = mix(s.rgb[0], s.rgb[1], clamp(0.52 + slope * 0.81));
      rgb = mix(steel, s.rgb[2], rim);
      g = 0.5 + 0.5 * wave(slope * 1.3);
      break;
    }
    case 58: {
      // Polar rays bend around a moving oval. Distance from the arc sets hue.
      const a = u + 0.08 * Math.cos(t * 2.4);
      const arc = v - 0.13 + 0.81 * a * a + 0.06 * Math.sin(12 * a + t * 3.2);
      const ray = wave(
        14 * a + 0.9 * arc + 0.45 * Math.sin(10 * a - t * 2) - t * 0.41,
      );
      const edge = Math.exp(-Math.abs(arc) * 28);
      const sky = Math.exp(-Math.abs(arc) * (arc < 0 ? 6 : 42));
      rgb = mix(mix(s.rgb[2], s.rgb[1], clamp(1 + arc * 4.4)), s.rgb[0], edge);
      g = 0.035 + 0.55 * edge + 0.41 * sky * (0.18 + 0.82 * ray);
      break;
    }
    case 54: {
      // Advect pigment through two rotating eddies, with a bright meniscus.
      const ax = u + 0.19 * Math.sin(5 * v + 3 * t),
        ay = v + 0.12 * Math.cos(8 * u - 4 * t);
      const left = Math.hypot(ax + 0.23, ay - 0.13 * Math.sin(4 * t));
      const right = Math.hypot(ax - 0.23, ay + 0.13 * Math.cos(3 * t));
      const flow = (left - right) * 1.32 + 0.15 * Math.sin(17 * ay + 4 * t) - t;
      rgb = mix(
        anchoredRGB(s, flow),
        [255, 255, 255],
        0.22 * wave(flow * 3 + ax) ** 12,
      );
      break;
    }
    case 55: {
      const tilt = 1.8 * u + 0.32 * Math.sin(7 * v + t * 4) - t;
      const sheen = wave(tilt * 0.55 + v) ** 8;
      const scan = wave(v * 5.7 - 3 * t);
      rgb = mix(palette(s.rgb, tilt), [255, 255, 255], 0.56 * sheen);
      g = 0.48 + 0.31 * scan + 0.21 * sheen;
      break;
    }
    case 56: {
      // Three curtains drift independently. Screen blend preserves each edge.
      rgb = [0, 0, 0];
      for (let j = 0; j < 3; j++) {
        const wind = t * (1.9 + j * 0.63) + j * 2.08;
        const line =
          0.09 * Math.sin(u * 8 + wind) +
          0.046 * Math.sin(u * 19 - wind) +
          (j - 1) * 0.085;
        const z = v - line;
        const strength =
          Math.exp(-Math.abs(z) * (z > 0 ? 32 : 10)) *
          (0.48 + 0.52 * wave(u * 4 + 0.22 * wind));
        for (let c = 0; c < 3; c++)
          rgb[c] += ((255 - rgb[c]) * s.rgb[j][c] * strength) / 255;
      }
      break;
    }
    case 50: {
      // Two moving centres form a saddle where the circular waves meet.
      const orbit = t * 3.2;
      const a = (3.85 + 0.8 * Math.sin(orbit)) * k;
      const b = Math.cos(orbit) * k;
      const left = Math.hypot(u + a, v - b),
        right = Math.hypot(u - a, v + b);
      f =
        Math.min(left, right) -
        0.8 * Math.max(0, 0.12 - Math.abs(left - right)) ** 2 -
        2.4 * t;
      rgb = anchoredRGB(s, f);
      break;
    }
    case 51: {
      const current = v * 0.86 + 0.06 * Math.sin(5 * u + 4 * t);
      const tide = 0.5 + 0.5 * Math.sin(6 * current - 2.7 * t);
      rgb = mix(mix(s.rgb[0], s.rgb[1], tide), s.rgb[2], tide ** 5);
      break;
    }
    case 52: {
      // A rainbow streak changes lane outside the board, never mid-row.
      const step = t * 2.7;
      const lane = [0, -1, 1, -2, 2, -1][Math.floor(frac(step / 6) * 6)];
      const dir = frac(step / 2) < 0.5 ? 1 : -1;
      const head = frac(step) * 29 - 11;
      const tail = head - (dir * u) / k;
      const band = clamp(1 - Math.abs(v / k - lane) * 1.6);
      const alpha = band * clamp(1 + tail) * clamp((1 - tail * k) * 3);
      rgb = mix(palette(s.rgb, step / 3), spectrum(0.68 - tail * k), alpha);
      break;
    }
    case 53: {
      const pivot = 4 * k * Math.sin(4 * t);
      const bow = Math.hypot(u - pivot, 1.8 * v + 2 * k);
      f = 0.48 * u + 0.63 * bow - 1.65 * t;
      rgb = anchoredRGB(s, f);
      break;
    }
    case 46: {
      // Distort a narrow reflection with two moving waves.
      const surface =
        Math.sin(8 * u + 2 * t + Math.cos(10 * v - 4 * t)) +
        0.55 * Math.cos(21 * v + 7 * u + 3 * t);
      const n = 0.5 + 0.5 * Math.sin(surface * 2.7 + t);
      rgb = mix(
        mix(s.rgb[0], s.rgb[1], n ** 2),
        s.rgb[2],
        Math.exp(-((n - 0.84) ** 2) * 420),
      );
      break;
    }
    case 47: {
      const wind =
        0.11 * Math.sin(9 * u + t * 2) + 0.06 * Math.sin(16 * u - t * 4);
      const z = v - wind;
      g = clamp(
        Math.exp(-Math.abs(z) * 7) * (0.68 + 0.32 * wave(u * 14 + t)) +
          0.48 * Math.exp(-Math.abs(z + 0.19) * 16),
      );
      f = 0.18 + u * 0.36 + z * 0.68 - t * 0.12;
      break;
    }
    case 48: {
      const phase = frac(t * 0.76),
        r = dist * k,
        a = Math.atan2(v, u);
      const flash = Math.exp(-r * 13 - phase * 8);
      const ring = Math.exp(-((r - 1.09 * phase) ** 2) * 210);
      const rays =
        wave(2 * a + 0.13 * Math.sin(8 * a) + t) *
        Math.exp(-Math.abs(r - phase * 0.7) * 9);
      g = clamp(flash + ring + 0.68 * rays) * clamp((1 - phase) * 2.1);
      f = 0.67 * phase + r * 0.28;
      break;
    }
    case 49: {
      const swell =
        Math.sin(u * 11 + v * 5 + t * 4) + Math.cos(v * 17 - u * 7 - t * 3);
      const caustic = Math.abs(
        Math.sin(v * 18 + t * 2 + 0.72 * swell) + Math.cos(12 * u - t * 3),
      );
      rgb = mix(
        mix(s.rgb[0], s.rgb[1], clamp(0.34 - v + 0.13 * swell)),
        s.rgb[2],
        0.83 * Math.exp(-caustic * 6),
      );
      g = clamp(0.75 - v * 0.9);
      break;
    }
    case 42: {
      const r = dist * k,
        a = Math.atan2(v, u) / Math.PI;
      f = a + Math.log(0.05 + r) * 0.67 + t;
      g =
        clamp((r - 0.075) * 19) *
        (0.15 + 0.85 * wave(f * 2) ** 2) *
        Math.exp(-Math.abs(r - 0.18) * 3.2);
      break;
    }
    case 43: {
      const bend = Math.sin(v * 9 + t * 3) + Math.cos(u * 6 - t * 2);
      f =
        0.5 +
        0.24 * Math.cos(8 * u + bend + 2 * t) +
        0.26 * Math.sin(10 * v - bend + t * 3);
      g = 0.65 + 0.35 * wave(bend + f);
      break;
    }
    case 44: {
      const tick = Math.floor(t * 2),
        phase = frac(t * 2);
      const bolt =
        u -
        (frac(Math.sin(tick * 19 + 3) * 443) - 0.5) * 12 * k -
        0.055 * Math.sin(26 * v + tick);
      const flash =
        Math.exp(-phase * 15) + 0.7 * Math.exp(-Math.abs(phase - 0.26) * 40);
      f = v + 0.05 * t;
      rgb = mix(
        s.rgb[0],
        mix(s.rgb[1], s.rgb[2], Math.exp(-Math.abs(bolt) * 18)),
        clamp(flash * (0.24 + 2 * Math.exp(-Math.abs(bolt) * 12))),
      );
      g = 0.62 + 0.38 * wave(u + t * 0.25);
      break;
    }
    case 45: {
      const col = Math.floor((u / k + 0.2) * 1.05),
        delay = frac(Math.sin(col * 51) * 435);
      const trail = frac(t * (1 + delay) - v * 1.65 + delay);
      f = delay * 0.5 + trail;
      rgb = mix(palette(s.rgb, f), s.rgb[2], clamp(1 - trail * 17));
      g = Math.exp(-trail * 5.6);
      break;
    }
    case 36: // plane wave
    case 37: // concentric rings
    case 38: // two separated emitters
    case 39: // polar spiral
    case 40: // drifting mosaic
    case 41: {
      // folded waves
      const r = dist * k,
        a = Math.atan2(v, u) / (2 * Math.PI);
      if (s.fx === 37) f = r - t;
      if (s.fx === 38) f = Math.hypot(Math.abs(u) - 4 * k, v) - t;
      if (s.fx === 39) f = a + r * 0.62 - t;
      if (s.fx === 40)
        f =
          0.16 * Math.sin(u * 18 + t * 5) +
          0.14 * Math.cos(v * 17 - t * 4) +
          0.11 * Math.sin((u + v) * 24 + t * 2) +
          0.62 -
          t * 0.18;
      if (s.fx === 41)
        f =
          u +
          0.24 * Math.sin(v * 6 + t * 3) +
          0.14 * Math.cos(u * 5 - t * 4) -
          t;
      // The three editable swatches are anchors at red, green and blue.
      rgb = anchoredRGB(s, f);
      break;
    }
    case 30:
    case 31:
    case 32:
    case 33:
    case 34:
    case 35: {
      const position = s.phase ?? 0;
      const phase = t * 1.35;
      const width = Math.max(
        1.25 / (s.steps || 64),
        0.06 + (0.52 * s.size) / 100,
      );
      const lag = frac(phase - position);
      const tail = (d) => Math.pow(clamp(1 - d / width), 1.7);
      f = position - phase * 0.22;
      if (s.fx === 30) {
        g = tail(lag);
        f = (lag / width) * 0.7;
      }
      if (s.fx === 31) {
        const h = wave(phase + 0.25) * (1 - 1 / (s.steps || 64));
        g = tail(Math.abs(position - h));
        f = h * 0.66;
      }
      if (s.fx === 32) {
        const left = tail(lag),
          right = tail(frac(phase + position));
        g = Math.max(left, right);
        f = left > right ? 0.04 : 0.67;
      }
      if (s.fx === 33) {
        g =
          wave(
            lag * Math.min(4, Math.max(1, Math.floor((s.steps || 64) / 3))),
          ) **
          (2 + width * 6);
        f = Math.floor(position * 8) / 8 - phase;
      }
      if (s.fx === 34) {
        f = position * (2.5 - 2.25 * width) - phase;
        g = 0.85 + 0.15 * wave(position * 3 + phase);
      }
      if (s.fx === 35) {
        const pulse = frac(phase - Math.abs(position - 0.5) * 1.8);
        g = tail(pulse);
        f = pulse;
      }
      break;
    }
    case 0:
      f =
        u * 0.58 +
        0.16 * Math.sin(5 * v + t * 5) +
        0.1 * Math.cos(6 * u - t * 4) -
        t * 0.55;
      g = 0.65 + 0.35 * wave(f * 2 + v);
      break;
    case 1:
      g = 0.27 + 0.73 * wave(f);
      break;
    case 2:
      rgb = [0, 2, 1].map(
        (n) => 255 * clamp(Math.abs(frac(f + n / 3) * 6 - 3) - 1),
      );
      break;
    case 3:
      f = Math.atan2(y, x) / Math.PI + dist * k - t + s.angle / 360;
      break;
    case 4:
      f = t * 0.5;
      g = wave(t);
      break;
    case 5:
      g = Math.pow(frac(f), 5);
      f = t;
      break;
    case 6:
      f = seed + t * 0.2;
      g = wave(seed + t * (0.4 + seed)) ** (3 + s.size * 0.2);
      break;
    case 7:
      f = frac(v - t * 1.6 + Math.sin(Math.floor(u * 12) * 78) * 123);
      g = (1 - f) ** 5;
      break;
    case 8:
      f = u;
      break;
    case 9:
      f = 0;
      break;
    case 12: {
      const phase = frac(t * 2.7 - dist * k * 0.34);
      g =
        0.24 +
        0.76 *
          Math.max(
            Math.exp(-((phase - 0.16) ** 2) * 240),
            0.7 * Math.exp(-((phase - 0.42) ** 2) * 150),
          );
      f = 0.25 * (1 - g);
      break;
    }
    case 13: {
      const plasma =
        Math.sin(u * 8 + t * 4) +
        Math.sin(v * 10 - t * 6) +
        Math.sin(dist * k * 8 + t * 5);
      f = 0.11 * plasma + 0.08 * t;
      g = 0.65 + 0.35 * wave(plasma * 0.15);
      break;
    }
    case 14: {
      const beam = (wave(t) - 0.5) * 17;
      const strength = Math.exp(-Math.abs(u / k - beam) * k * 15);
      g = 0.28 + 0.72 * strength;
      f = 0.34 * strength;
      break;
    }
    case 15: {
      const height = clamp(0.5 + (x * s.cos + y * s.sin) / 6);
      const flame = clamp(
        height +
          0.2 * Math.sin(18 * v + t * 9) +
          0.15 * Math.sin(12 * u - t * 13) +
          0.1 * wave(seed + t * 7),
      );
      f = flame * 0.66;
      g = 0.21 + 0.79 * flame;
      break;
    }
    case 16: {
      const orbit = Math.hypot(x - 2 * s.cos, y - 1.6 * s.sin) * k - t;
      g = 0.24 + 0.76 * wave(orbit * 2) ** 3;
      f = orbit;
      break;
    }
    case 17: {
      const slice = Math.floor(v * 12),
        tick = Math.floor(t * 28);
      const shift = frac(Math.sin(slice * 181 + tick * 73) * 5391);
      f = shift > 0.76 ? shift + u : 0.05;
      g = shift > 0.76 ? 0.55 + 0.45 * wave(seed + tick) : 0.79;
      break;
    }
    case 18: {
      const gleam = wave(1.5 * u + t + Math.sin(v * 9 + t * 5) * 0.24) ** 10;
      f = gleam * 0.5;
      g = 0.36 + 0.64 * gleam;
      break;
    }
    case 19: {
      const bolt = Math.abs(
        v / k -
          2 * Math.sin(t * 5 + u * 3) -
          0.7 * Math.sin(38 * u + Math.floor(t * 13)),
      );
      const intensity = Math.exp(-bolt * 2.1) * (0.5 + 0.5 * wave(t * 5));
      g = 0.25 + 0.75 * intensity;
      f = 0.6 * intensity;
      break;
    }
    case 20: {
      const blades = (Math.atan2(y, x) / Math.PI) * 2 + s.angle / 360 - t;
      g = 0.12 + 0.88 * wave(blades) ** 3;
      f = blades * 0.25 + dist * k;
      break;
    }
    case 21: {
      const d = Math.hypot(u - Math.sin(t * 4) * 0.36, v);
      g = Math.exp(-Math.abs(d - 0.25) * 16);
      f = d + t * 0.3;
      break;
    }
    case 22: {
      const step = Math.floor(u * 12) / 12;
      f = step - Math.floor(t * 12) / 12;
      g = 0.18 + 0.82 * (1 - frac(f)) ** 2;
      break;
    }
    case 23: {
      const crest = wave(t + v * 0.7);
      f = u + 0.13 * Math.cos(t * 9 + v * 5);
      g = 0.13 + 0.87 * clamp((crest - Math.abs(u)) * 5);
      break;
    }
    case 24: {
      const tile = (Math.floor(u * 9) + Math.floor(v * 9)) * 0.5;
      f = tile + t * 0.15;
      g = 0.1 + 0.9 * wave(tile + t);
      break;
    }
    case 25: {
      const head = frac(t * 0.8) * 2 - 1;
      const peak = 0.2 * Math.sin(u * 19) * Math.exp(-u * u * 45);
      g =
        0.055 +
        0.945 * Math.exp(-Math.abs(v - peak) * 17 - Math.abs(head - u) * 3);
      f = 0.5 * (u - head);
      break;
    }
    case 26: {
      const tide = Math.cos(u * 7 - t * 3) + Math.sin(v * 13 + t * 6);
      f = 0.14 * tide + 0.19;
      g = 0.4 + 0.6 * wave(tide * 0.44);
      break;
    }
    case 27: {
      const sparkle = wave(seed * 7 + (0.35 + seed) * t);
      g = sparkle ** (16 + s.size * 0.35);
      f = seed;
      break;
    }
    case 28:
      f = t;
      break;
    case 29: {
      const strip = v + 0.18 * Math.sin(t * 5 + u * 7);
      g = 0.08 + 0.92 * wave(strip * 3) ** 4;
      f = strip - u * 0.3 - t * 0.18;
      break;
    }
    case 10:
    case 11:
      g = 0;
      f = 0;
      break;
  }
  rgb = s.only ? [0, 0, 0] : (rgb || palette(s.rgb, f)).map((c) => c * g);
  const mode = s.fx === 10 ? 1 : s.fx === 11 ? 2 : s.react;
  let heat = 0;
  if (mode >= 41) rgb = pulseLight(s, l, seconds, hits, rgb);
  else if (mode >= 37) rgb = kineticColor(s, l, seconds, hits, rgb);
  else if (mode >= 34 && mode <= 36)
    rgb = contactColor(s, mode, l, id, seconds, hits, k, rgb);
  else if (mode >= 31 && mode <= 33)
    rgb = pullColor(s, mode, l, seconds, hits, k, rgb);
  else if (mode)
    for (let index = 0; index < hits.length; index++) {
      const h = hits[index];
      const start = s.trigger === "release" ? h.up : h.time;
      if (start == null || seconds < start) continue;
      const factor = ((0.45 + s.speed / 60) * 100) / (s.decay ?? 100);
      let age = (seconds - start) * factor;
      if (s.trigger === "hold") {
        const held = Math.min(seconds, h.up ?? seconds) - start;
        if (held < 0.16) continue;
        age =
          h.up == null
            ? frac((held - 0.16) * factor) * 0.82
            : (seconds - h.up) * factor;
      }
      const d = Math.hypot(l.x - h.x, l.y - h.y);
      let a = 0;
      if (mode === 1)
        a = Math.exp(-((d - age * 8) ** 2) * (k * 18)) * clamp(1 - age / 2);
      if (mode === 2 && (s.gate || h.ids.includes(id))) a = Math.exp(-age * 3);
      if (mode === 3) {
        const offAxis = Math.min(Math.abs(l.x - h.x), Math.abs(l.y - h.y));
        a =
          Math.exp(-offAxis * offAxis * 9 - (d - age * 12) ** 2 * k * 10) *
          clamp(1 - age / 1.6);
      }
      if (mode === 4) a = Math.exp(-d * d * k * 2 - age * 2.7);
      if (mode === 5 && (s.gate || h.ids.includes(id))) {
        heat += Math.exp(-age * 1.35);
        a = clamp(heat * 0.65);
      }
      const dx = l.x - h.x,
        dy = l.y - h.y,
        angle = Math.atan2(dy, dx);
      const fade = clamp(1 - age / 1.65);
      let tint;
      if (mode === 6) {
        const trail = age - d / 10;
        a =
          trail < 0
            ? 0
            : Math.pow(wave(trail * 3), 5) * Math.exp(-trail * 2.7) * fade;
      }
      if (mode === 7 || mode === 8) {
        const across = Math.abs(mode === 7 ? dy : dx),
          along = Math.abs(mode === 7 ? dx : dy);
        a =
          Math.exp(-across * across * 6 - Math.abs(along - 11 * age) * 1.4) *
          fade;
      }
      if (mode === 9) {
        const diff = Math.abs(Math.abs(dx) - Math.abs(dy));
        a = Math.exp(-diff * diff * 3 - (d - age * 9) ** 2) * fade;
      }
      if (mode === 10) {
        a = Math.exp(-((d - age * 7) ** 2) * 0.38) * fade;
        tint = palette(s.rgb, angle / (Math.PI * 2) + age);
      }
      if (mode === 11) {
        const front = age * 10 - d;
        a = front < 0 ? 0 : Math.exp(-front * 0.6) * fade;
        tint = front < 1.6 ? [255, 239, 160] : [255, 65, 21];
      }
      if (mode === 12) {
        a =
          (d < 0.2 ? 1 : wave(angle / Math.PI - age * 2.3 + d * k) ** 3) *
          clamp(1 - d / (1 + age * 10)) *
          fade;
        tint = palette(s.rgb, d * k + age);
      }
      if (mode === 13) {
        const delay = age - d / 12;
        a =
          delay < 0
            ? 0
            : wave(seed + delay * 3.4) ** 6 * Math.exp(-delay * 2.4) * fade;
        tint = mix(s.rgb[1], [255, 255, 255], seed);
      }
      if (mode === 14) {
        const along = dx * s.cos + dy * s.sin,
          across = dy * s.cos - dx * s.sin;
        a =
          Math.exp(-Math.abs(across) * 2 - Math.abs(along - age * 13) * 0.6) *
          fade;
        tint = palette(s.rgb, along * k - age);
      }
      if (mode === 15) {
        a = Math.exp(-((d - age * 8) ** 2) * 0.7) * fade;
        tint = s.only ? [126, 88, 255] : [0, 0, 0];
      }
      if (mode === 16) {
        const radius = 7 * (1 - Math.exp(-age * 3));
        const ray = wave(angle * 1.6 + seed * 0.04) ** 5;
        a = Math.exp(-((radius - d) ** 2) * 0.7) * fade * (0.22 + 0.78 * ray);
        tint = palette(s.rgb, angle / (Math.PI * 2) + seed * 0.12);
      }
      if (mode === 17) {
        const phase = age * 9 - d;
        a =
          phase < 0
            ? 0
            : Math.pow(wave(phase / 2.5), 4) * Math.exp(-phase * 0.32) * fade;
        tint = mix(s.rgb[0], s.rgb[2], clamp(d / 11));
      }
      if (mode === 18) {
        a =
          Math.exp(
            -Math.abs(dx + 0.35 * Math.sin(dy + age * 7)) * 0.95 -
              Math.abs(dy + age * 6) * 0.8,
          ) * fade;
        tint = palette(s.rgb, age + dy * 0.12);
      }
      if (mode === 19) {
        const petal = wave((angle * 3) / Math.PI - age * 0.65);
        a =
          Math.exp(
            -((d - (1 + petal * 3) * Math.sin(clamp(age) * Math.PI)) ** 2) *
              1.6,
          ) * fade;
        tint = mix(s.rgb[1], s.rgb[0], petal);
      }
      if (mode === 20) {
        a =
          Math.exp(-Math.abs(dy) * 2.5 - Math.abs(dx - age * 10) * 0.46) * fade;
        tint = mix(s.rgb[2], s.rgb[0], clamp(1 - Math.abs(dx - age * 10) / 4));
      }
      if (mode === 21) {
        const offset = Math.sin(dx * 8 + Math.floor(age * 12)) * 0.52;
        a =
          Math.exp(-Math.abs(dy - offset) * 2.2) *
          clamp(1 + age * 15 - Math.abs(dx)) *
          fade;
        tint = mix(s.rgb[1], [255, 255, 255], wave(dx * 0.32 - age * 3));
      }
      if (mode === 22) {
        const radius = (0.8 + s.size / 23) * (0.5 + clamp(age * 4));
        a = clamp(1 - age / 0.85) ** 1.6 * Math.exp(-((d / radius) ** 2));
        tint = mix(s.rgb[0], s.rgb[1], clamp(1 - d / radius));
      }
      if (mode === 23) {
        // Fast full-board flash followed by a short plateau and a clean fade.
        a = clamp(1.1 + age * 18 - d * 0.08) * clamp((0.93 - age) * 2.1);
        tint = s.rgb[0];
      }
      if (mode === 24) {
        a = clamp(1 - age / 1.35) * Math.exp(-((d - age * 11) ** 2) * k * 6);
        tint = spectrum(d * k - age * 1.25);
      }
      if (mode === 25) {
        const r = Math.max(0, 6 - age * 7);
        a =
          clamp(
            Math.exp(-((d - r) ** 2) * 1.4) *
              (0.4 + 0.6 * wave(angle / Math.PI + age)) +
              Math.exp(-d * 4 - age * 3),
          ) * fade;
        tint = palette(s.rgb, age + angle / (2 * Math.PI));
      }
      if (mode === 26) {
        const front = d - age * 13;
        a =
          clamp(
            Math.exp(-front * front * 1.7) +
              0.5 * Math.exp(-((front + 2) ** 2) * 2),
          ) * fade;
        tint = mix(s.rgb[0], s.rgb[2], clamp(0.65 + front * 0.5));
      }
      if (mode === 27 && (s.gate || h.ids.includes(id))) {
        heat += Math.exp(-age * 0.6);
        a = clamp(heat);
        tint = mix([30, 140, 255], [255, 50, 12], clamp((heat - 0.75) / 2.25));
      }
      if (mode === 28) {
        const prev = hits[index - 1];
        a = Math.exp(-d * d * 3 - age * 5);
        if (prev && h.time - prev.time <= 1.2) {
          const vx = prev.x - h.x,
            vy = prev.y - h.y;
          const along = clamp((vx * dx + vy * dy) / (vx * vx + vy * vy || 1));
          const jitter =
            0.48 *
            Math.sin(along * 19 + Math.floor(age * 18)) *
            Math.sin(Math.PI * along);
          const delta = Math.hypot(dx - along * vx, dy - along * vy + jitter);
          a = Math.max(
            a,
            Math.exp(-delta * delta * 3.4 - age * 3.4) *
              clamp(age * 28 + along * 6 - 4.8),
          );
        }
        tint = mix([255, 255, 255], s.rgb[1], clamp(age * 2.4));
      }
      if (mode === 29) {
        const radius =
          (0.25 + age * 4.5) *
          (1 + 0.24 * Math.cos(5 * angle + age) + 0.14 * Math.sin(9 * angle));
        a = clamp(1.3 - d / (radius + 0.1)) * clamp(1.3 - age * 0.88);
        tint = palette(s.rgb, d * k * 0.6 + age * 0.16);
      }
      if (mode === 30) {
        const drift = age * (1.6 + s.size * 0.024) * (s.reverse ? -1 : 1);
        const delta = Math.hypot(dx - drift * s.cos, dy - drift * s.sin);
        a = clamp(
          Math.exp(-delta * delta * 2 - age * 1.6) +
            0.55 * Math.exp(-d * 3 - age * 2.5),
        );
        tint = mix(s.rgb[0], s.rgb[2], clamp(age));
      }
      if (a > 0.005) {
        const fallback =
          mode === 5
            ? mix([255, 183, 42], [255, 14, 55], clamp(heat - 1))
            : s.fx === 10 || s.fx === 11
              ? mix(s.rgb[0], s.rgb[2], clamp(age))
              : [255, 255, 255];
        rgb = mix(
          rgb,
          s.accentRGB || tint || fallback,
          clamp((a * (s.power ?? 100)) / 100),
        );
      }
    }
  return rgb.map((c) => Math.round((c * s.level) / 100));
}
const blendModes = [
  "normal",
  "screen",
  "add",
  "lighten",
  "multiply",
  "difference",
];
function composite(bottom, top, mode, opacity) {
  return top.map((v, i) => {
    const b = bottom[i];
    let merged = v;
    switch (mode) {
      case "add":
        merged = Math.min(255, b + v);
        break;
      case "screen":
        merged = 255 - ((255 - b) * (255 - v)) / 255;
        break;
      case "lighten":
        merged = Math.max(b, v);
        break;
      case "multiply":
        merged = (b * v) / 255;
        break;
      case "difference":
        merged = Math.abs(b - v);
        break;
    }
    return Math.round(b + ((merged - b) * opacity) / 100);
  });
}
function shellMap(raw) {
  const list = raw?.lamps ?? raw?.data?.lamps;
  const fail = () => {
    throw Error(
      "Нужна карта Centauri80 из lampInfoCache с 79 или 81 LED клавиш и тремя зонами корпуса.",
    );
  };
  if (!Array.isArray(list) || list.length > 640 || list.length < 85) fail();
  const rows = list.slice().sort((a, b) => a.lamp_id - b.lamp_id);
  if (
    !rows.every(
      (r, i) =>
        r.lamp_id === i &&
        Number.isFinite(r.x) &&
        Number.isFinite(r.y) &&
        Number.isInteger(r.lamp_purposes),
    )
  )
    fail();
  const first = rows.findIndex((r) => r.lamp_purposes !== 1);
  const rest = rows.slice(first);
  if (![79, 81].includes(first) || rest.some((r) => r.lamp_purposes === 1))
    fail();
  const xs = rest.map((r) => r.x),
    min = Math.min(...xs),
    span = Math.max(...xs) - min;
  const mid = rest.filter((r) => Math.abs((r.x - min) / span - 0.5) < 0.38);
  if (!mid.length) fail();
  const top = Math.max(...mid.map((r) => r.y));
  const zones = rest.map((r) =>
    r.y <= top
      ? "Панель"
      : r.x <= min + 0.02 * span
        ? "Слева"
        : r.x >= min + 0.98 * span
          ? "Справа"
          : "Панель",
  );
  const lamps = [];
  for (const zone of ["Панель", "Слева", "Справа"]) {
    const rear = zone === "Панель",
      axis = rear ? "x" : "y";
    const group = rest
      .map((r, i) => ({ ...r, i }))
      .filter((r) => zones[r.i] === zone)
      .sort((a, b) => a[axis] - b[axis]);
    const n = group.length;
    if (n < 2 || group[0][axis] === group[n - 1][axis]) fail();
    group.forEach(({ i }, j) => {
      const cols = rear ? Math.min(n, Math.ceil(n / Math.ceil(n / 64))) : 1;
      const w = rear ? 16 / cols : 0.16,
        h = rear ? 0.86 / Math.ceil(n / cols) : 6.2 / n;
      lamps[i] = {
        zone,
        x: rear ? ((j % cols) + 0.5) * w : zone === "Слева" ? -0.25 : 16.25,
        y: rear ? -0.96 + (Math.floor(j / cols) + 0.5) * h : (j + 0.5) * h,
        w: w * 0.93,
        h: h * 0.9,
        name: zone + " " + (j + 1),
      };
    });
  }
  return { model: String(first), lamps };
}
