const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const src = ["engine.js", "gallery.js", "hid.js"]
  .map((p) => fs.readFileSync(__dirname + "/" + p, "utf8"))
  .join("\n");
const {
  layout,
  color,
  prepare,
  defaults,
  shellMap,
  checksum,
  packets,
  compatible,
  pictures,
  scenes,
  trails,
  recipe,
  reel,
  reelEffects,
  routeEffects,
  effects,
  reactions,
  composite,
} = vm.runInNewContext(
  src +
    "\n;({layout,color,prepare,defaults,shellMap,checksum,packets,compatible,pictures,scenes,trails,recipe,effects,reel,reelEffects,routeEffects,reactions,composite})",
);
assert.equal(checksum(Buffer.from("123456789")), 0x29b1);
for (const [model, n] of [
  ["68", 285],
  ["79", 79],
  ["81", 81],
]) {
  const { keys, lamps } = layout(model);
  assert.equal(lamps.length, n);
  assert.equal(new Set(keys.map((k) => k.code)).size, model === "68" ? 68 : 79);
  for (
    let fx = 0;
    fx < effects.length + routeEffects.length + reelEffects.length;
    fx++
  )
    for (let react = 0; react < reactions.length; react++) {
      const cfg = prepare({ ...defaults, fx, react, phase: 0.23, steps: 23 });
      const frame = lamps.map((lamp, i) =>
        color(cfg, lamp, i, 4, [{ x: 3, y: 2, time: 3.75, ids: [i] }]),
      );
      assert(
        frame.flat().every((v) => Number.isInteger(v) && v >= 0 && v <= 255),
      );
      let offset = 0;
      for (const packet of packets(frame)) {
        assert.equal(packet.length, 64);
        assert.equal(packet[11] + 256 * packet[12], offset);
        offset += packet[9];
        assert.equal(packet[8], Number(offset === n));
        assert.equal(
          packet[6] + 256 * packet[7],
          checksum(packet.slice(8, 8 + packet[2])),
        );
      }
      assert.equal(offset, n);
    }
}
assert.equal(pictures.length, 24);
assert.equal(scenes.length, 16);
assert.equal(effects.length, 30);
for (const p of pictures)
  assert(p.rows.length === 5 && p.rows.every((r) => /^[.123]{13}$/.test(r)));
for (const model of ["68", "79", "81"]) {
  const board = layout(model);
  const signatures = new Set();
  for (const item of [...pictures, ...scenes, ...trails]) {
    const settings = recipe(board, item);
    assert.equal(settings.length, board.lamps.length);
    if (item.shape) {
      const path = settings.filter((s) => s.part === "ink");
      assert.equal(new Set(path.map((s) => s.phase)).size, path.length);
      assert(path.every((s) => s.steps === path.length));
      if (item.shape !== "border")
        assert.equal(path.length, board.keys.flatMap((k) => k.ids).length);
    }
    if (item.rows) {
      assert(settings.filter((s) => s.part === "ink").length >= 10);
      assert(settings.some((s) => s.part === "back"));
    }
    if (model === "68")
      assert.equal(settings.filter((s) => s.part === "edge").length, 215);
    const pixels = settings.map((s, i) =>
      color(prepare(s), board.lamps[i], i, 2, []),
    );
    assert(
      pixels.flat().every((v) => Number.isInteger(v) && v >= 0 && v <= 255),
    );
    signatures.add(JSON.stringify(pixels));
  }
  assert.equal(signatures.size, 46);
  const number = recipe(
    board,
    pictures.find((p) => p.name === "404"),
  );
  const levels = [...new Set(board.keys.map((k) => k.y))];
  const strokes = levels.slice(0, 5).map(
    (y) =>
      board.keys
        .filter((k) => k.y === y)
        .flatMap((k) => k.ids)
        .filter((i) => number[i].part === "ink").length,
  );
  assert.deepEqual(Array.from(strokes.slice(0, 4)), [7, 6, 8, 4]);
  assert(strokes[4] >= 4);
}
console.log("138 gallery layouts OK");
const lamps = Array.from({ length: 79 }, (_, i) => ({
  lamp_id: i,
  lamp_purposes: 1,
  x: i % 16,
  y: Math.floor(i / 16),
}));
for (const [x, y] of [
  [0, 0],
  [1, 0],
  [2, 0],
  [0, 1],
  [0, 2],
  [2, 1],
  [2, 2],
])
  lamps.push({ lamp_id: lamps.length, lamp_purposes: 2, x, y });
const map = shellMap({ lamps });
assert.equal(map.model, "79");
assert.equal(map.lamps.length, 7);
assert.equal(map.lamps[3].zone, "Слева");
assert.throws(() => shellMap({ lamps: [...lamps, lamps[0]] }));
assert(
  !compatible(
    { vendorId: 0x3854, productName: "Centauri80 dongle", collections: [] },
    "79",
  ),
);
console.log(
  "Layout, 8235 effect combinations, RGB reports, Hive and device filters OK",
);

assert.equal(reactions.length, 45);
assert.deepEqual(
  composite([20, 40, 60], [60, 80, 100], "normal", 50),
  [40, 60, 80],
);
assert.deepEqual(
  composite([230, 160, 50], [100, 130, 50], "add", 100),
  [255, 255, 100],
);
assert.deepEqual(
  composite([20, 40, 60], [0, 0, 0], "screen", 100),
  [20, 40, 60],
);
const key = layout("68").lamps[20];
for (let react = 1; react < reactions.length; react++) {
  const cfg = prepare({ ...defaults, fx: 9, react, only: true });
  const still = color(cfg, key, 20, 1, []);
  assert(still.every((v) => v === 0));
  const animated = [0.01, 0.06, 0.12, 0.2, 0.3, 0.4].map((t) =>
    color(cfg, key, 20, t, [{ ...key, time: 0, ids: [20] }]),
  );
  assert(
    animated.flat().some((v) => v > 0),
    reactions[react],
  );
}
console.log("44 reactive modes and 3 blend modes OK");
const stroke = { ...key, time: 0, ids: [20], up: null };
for (const trigger of ["press", "hold", "release"]) {
  const s = prepare({ ...defaults, fx: 9, react: 2, trigger, only: true });
  const at = (t) => color(s, key, 20, t, [stroke]).some((v) => v > 0);
  stroke.up = null;
  assert.equal(at(0.01), trigger === "press");
  assert.equal(at(0.26), trigger !== "release");
  stroke.up = 0.3;
  assert(at(0.31));
}
console.log("Press, hold and release timing OK");
assert.equal(reel.length, 20);
for (const id of ["68", "79", "81"]) {
  const board = layout(id);
  const seen = new Set();
  for (const item of reel) {
    const cfg = recipe(board, item).map(prepare);
    const origin = board.lamps[20];
    const draw = (time, events = []) =>
      cfg.flatMap((s, i) => color(s, board.lamps[i], i, time, events));
    const initial = draw(0),
      event = [{ ...origin, ids: [20], time: 0, up: 0.5 }];
    const frame = draw(0.14, event);
    if (item.react && item.only !== false) {
      assert(initial.every((v) => v === 0));
      assert(draw(3, event).every((v) => v === 0));
    }
    assert.notDeepEqual(initial, frame);
    seen.add(JSON.stringify(frame));
  }
  assert.equal(seen.size, reel.length);
  for (const fx of [10, 11]) {
    const cfg = prepare({ ...defaults, fx });
    assert(color(cfg, board.lamps[0], 0, 0, []).every((v) => v === 0));
  }
}
console.log("Reel: 60 unique-per-layout motion/press tests and true black OK");
assert.deepEqual(
  composite([20, 60, 200], [90, 30, 55], "difference", 100),
  [70, 30, 145],
);
assert.deepEqual(
  composite([20, 60, 200], [90, 30, 55], "lighten", 100),
  [90, 60, 200],
);
assert.deepEqual(
  composite([20, 60, 200], [255, 0, 128], "multiply", 100),
  [20, 0, 100],
);
console.log("Lighten, multiply and difference OK");

for (const model of ["68", "79", "81"]) {
  const b = layout(model);
  const event = (code, time = 0) => {
    const ids = b.keys.find((q) => q.code === code).ids;
    return { ...b.lamps[ids[0]], time, ids, up: null };
  };
  const left = event("KeyA"),
    right = event("KeyL", 0.12);
  for (const react of [31, 32, 33]) {
    const s = prepare({ ...defaults, fx: 9, react, only: true, angle: 0 });
    const at = (lamp, seconds, h = [left], cfg = s) =>
      color(cfg, lamp, lamp.ids[0], seconds, h);
    const lit = (c) => c.some(Boolean);
    assert(!lit(at(right, 0.03)));
    assert(lit(at(right, 8)));
    assert.notDeepEqual(at(left, 1), at(left, 1.3));
    assert.deepEqual(at(left, 1, [left, right]), at(left, 1));
    assert.deepEqual(at(right, 1, [left, right]), at(right, 1, [right]));
    assert(!lit(at(right, 1.39, [{ ...left, up: 1 }])));
    assert(lit(at(left, 1.39, [{ ...left, up: 1 }])));
    assert(!lit(at(left, 2, [{ ...left, up: 1 }])));
    const hold = { ...s, trigger: "hold" };
    assert(!lit(at(left, 0.4, [{ ...left, up: 0.1 }], hold)));
    assert(lit(at(left, 5, [left], hold)));
    const release = { ...s, trigger: "release" };
    assert(!lit(at(left, 1, [left], release)));
    assert(lit(at(left, 1.1, [{ ...left, up: 1 }], release)));
    if (react === 32) {
      const row = event("KeyQ");
      assert(!lit(at(row, 1)));
      const fill = { ...s, only: false };
      assert.deepEqual(at(row, 1, [left], fill), at(row, 1, [], fill));
    }
  }
}
console.log(
  "RGB pull: propagation, independent held keys, retraction, triggers and isolated rows OK",
);
for (const model of ["68", "79", "81"]) {
  const b = layout(model);
  const event = (code) => {
    const ids = b.keys.find((k) => k.code === code).ids;
    return { ...b.lamps[ids[0]], time: 0, up: null, ids };
  };
  const a = event("KeyA"),
    l = event("KeyL"),
    g = event("KeyG");
  const react = (mode, target, time, events) =>
    color(
      prepare({ ...defaults, fx: 9, react: mode, only: true }),
      target,
      target.ids[0],
      time,
      events,
    );
  const bright = (c) => Math.max(...c);
  assert.equal(bright(react(35, g, 10, [a])), 0);
  assert(bright(react(35, g, 10, [a, l])) > 0);
  assert.equal(bright(react(35, g, 10, [{ ...a, up: 2 }, l])), 0);
  assert.equal(bright(react(34, a, 10, [a])), 0);
  assert(bright(react(34, g, 10, [a])) > 0);
  const released = [{ ...a, up: 10 }];
  assert(
    bright(react(36, a, 10, released)) > bright(react(36, a, 10.5, released)),
  );
  assert.equal(bright(react(36, a, 14, released)), 0);
  const frames = new Set();
  for (const fx of [54, 55, 56, 57, 58, 59, 60]) {
    const draw = (reverse, t) =>
      b.lamps.map((lamp, i) =>
        color(prepare({ ...defaults, fx, react: 0, reverse }), lamp, i, t, []),
      );
    const still = draw(false, 1);
    assert.notDeepEqual(still, draw(false, 2));
    assert.notDeepEqual(still, draw(true, 1));
    frames.add(JSON.stringify(still));
  }
  assert.equal(frames.size, 7);
  for (const id of [37, 38, 39, 40, 41, 42, 43, 44]) {
    const taps = [
      { ...a, up: 0.1 },
      { ...l, time: 0.2, up: 0.26 },
    ];
    assert.equal(bright(react(id, g, 5, taps)), 0);
    if (id === 38 || id === 39) assert(bright(react(id, g, 0.3, taps)) > 0);
    const frame = (t) =>
      b.lamps.flatMap((lamp, i) => react(id, { ...lamp, ids: [i] }, t, taps));
    assert.notDeepEqual(frame(0.27), frame(0.55));
    for (const trigger of ["release", "hold"]) {
      const cfg = prepare({
        ...defaults,
        fx: 9,
        react: id,
        only: true,
        trigger,
      });
      const hit = { ...a, up: 0.72 };
      assert.equal(bright(color(cfg, a, a.ids[0], 0.1, [hit])), 0);
      assert(
        bright(
          color(cfg, a, a.ids[0], trigger === "release" ? 0.73 : 0.17, [hit]),
        ) > 0,
      );
    }
  }
}
console.log(
  "New animations, reverse, long holds, held chords and black release OK",
);

// Layer timing is in wall time and never changes the event shared with another layer.
for (const trigger of ["press", "hold", "release"]) {
  const event = Object.freeze({ ...key, time: 1, up: 2, ids: [20] });
  const start = trigger === "release" ? 2 : trigger === "hold" ? 1.16 : 1;
  const cfg = prepare({
    ...defaults,
    fx: 9,
    react: 36,
    only: true,
    trigger,
    delayMs: 180,
    durationMs: 500,
  });
  const sample = (t) => Math.max(...color(cfg, key, 20, t, [event]));
  assert.equal(sample(start + 0.179), 0);
  assert(sample(start + 0.19) > 0);
  assert(sample(start + 0.675) < sample(start + 0.19));
  assert.equal(sample(start + 0.681), 0);
}
console.log("Press, hold and release delays, fade and cutoff OK");
