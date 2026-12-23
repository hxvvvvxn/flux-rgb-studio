const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const src = ["engine.js", "hid.js"]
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
} = vm.runInNewContext(
  src +
    "\n;({layout,color,prepare,defaults,shellMap,checksum,packets,compatible})",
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
  for (let fx = 0; fx < 12; fx++)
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
  "Layout, 216 effect combinations, RGB reports, Hive and device filters OK",
);
