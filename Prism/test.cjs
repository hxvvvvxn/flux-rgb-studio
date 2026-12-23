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
  recipe,
  effects,
} = vm.runInNewContext(
  src +
    "\n;({layout,color,prepare,defaults,shellMap,checksum,packets,compatible,pictures,scenes,recipe,effects})",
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
  for (let fx = 0; fx < effects.length; fx++)
    for (let react = 0; react <= 5; react++) {
      const cfg = prepare({ ...defaults, fx, react });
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
assert.equal(effects.length, 20);
for (const p of pictures)
  assert(p.rows.length === 5 && p.rows.every((r) => /^[.123]{13}$/.test(r)));
for (const model of ["68", "79", "81"]) {
  const board = layout(model);
  const signatures = new Set();
  for (const item of [...pictures, ...scenes]) {
    const settings = recipe(board, item);
    assert.equal(settings.length, board.lamps.length);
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
  assert.equal(signatures.size, 40);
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
console.log("120 gallery layouts OK");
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
  "Layout, 360 effect combinations, RGB reports, Hive and device filters OK",
);
