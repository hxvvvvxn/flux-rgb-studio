const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e));
    await p.route("http://localhost:3000/", (r) =>
      r.fulfill({ path: __dirname + "/Prism.html", contentType: "text/html" }),
    );
    await p.goto("http://localhost:3000/");
    await p.click("#hTrial");
    await p.click("#mixTab");
    await p.click("#mixBrowse");
    await p.setInputFiles("#mixFile", __dirname + "/presets/Space-WASD.json");
    await p.waitForFunction(
      () => !$("mixDialog").open && mixTracks().length === 4,
    );
    for (const model of ["68", "79", "81"]) {
      await p.selectOption("#trialModel", model);
      const stats = await p.evaluate(() => {
        const g = board.keys.find((k) => k.code === "KeyG");
        const space = board.keys.find((k) => k.code === "Space");
        const sample = (k, time, up) => ({
          ...board.lamps[k.ids[Math.floor(k.ids.length / 2)]],
          time,
          up,
          ids: k.ids,
        });
        const keys = (time, hits) =>
          board.keys
            .filter((k) =>
              k.ids.some((i) =>
                mixPixel(trial.cfg, i, time, hits).some(Boolean),
              ),
            )
            .map((k) => k.code);
        const taps = [sample(space, 0, 4)];
        const quick = Array.from({ length: 80 }, (_, i) =>
          sample(g, i / 60, i / 60 + 0.01),
        );
        const result = [
          keys(0.04, taps),
          [
            ...new Set(
              Array.from({ length: 28 }, (_, i) =>
                keys(0.27 + i * 0.03, taps),
              ).flat(),
            ),
          ],
          keys(3, taps),
          keys(4.05, taps),
          keys(6, taps),
          keys(1.34, quick),
        ];

        const hold = mixLights(
          [{ ...mixTracks()[1], trigger: "hold", delayMs: 100 }],
          100,
        );
        const check = (up, t) =>
          mixPixel(hold, board.keys.find((k) => k.code === "KeyW").ids[0], t, [
            sample(space, 0, up),
          ]).some(Boolean);
        return [
          result.map((keys) => keys.length),
          check(0.08, 0.27),
          check(null, 0.2),
          check(null, 0.27),
          check(null, 0.6),
          result[1].slice().sort().join() === result[0].slice().sort().join() &&
            result[3].includes("Space"),
        ];
      });
      assert.deepEqual(
        stats,
        [[8, 8, 4, 5, 4, 4], false, false, true, false, true],
        JSON.stringify(stats),
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "JSON fixture, 80 taps, short and long holds, delayed activation and release verified on all layouts",
    );
  } finally {
    await browser.close();
  }
})();
