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
    p.on("pageerror", (err) => {
      errors.push(err);
      console.error(err);
    });
    p.setDefaultTimeout(7500);
    await p.route("http://localhost:3000/", (r) =>
      r.fulfill({ path: __dirname + "/Prism.html", contentType: "text/html" }),
    );
    await p.goto("http://localhost:3000/");
    await p.click("#hTrial");
    await p.click("#trialExit");
    const click = (id) => p.click("#" + id);
    await p.selectOption("#model", "68");
    await click("blank");
    await p.getByText("WASD", { exact: true }).click();
    await click("studioOpen");
    await click("openLab");
    await p.selectOption("#labFX", "56");
    await p.selectOption("#labReact", "35");
    await p.selectOption("#labBlend", "screen");
    await p.fill("#labName", "Заряд");
    await click("labHit");
    assert(
      await p.evaluate(
        () =>
          !profile().stack.length &&
          !hits.length &&
          $("lab").scrollWidth <= $("lab").clientWidth + 1,
      ),
    );
    await click("labApply");
    assert(
      await p.evaluate(
        () =>
          activeLayer().name === "Заряд" &&
          activeLayer().pixels.filter((s) => s?.fx === 56 && s.react === 35)
            .length === 4,
      ),
    );
    await click("layerOptions");
    await click("mask");
    await click("maskCut");
    assert(
      await p.evaluate(
        () => activeLayer().mask.length === 0 && compiled.every((s) => !s),
      ),
    );
    await click("maskFlip");
    assert(await p.evaluate(() => activeLayer().mask.length === 285));
    await click("maskCut");
    await click("maskAdd");
    assert(
      await p.evaluate(
        () =>
          activeLayer().mask.length === 285 &&
          compiled.filter(Boolean).length === 4,
      ),
    );
    await p.keyboard.press("Escape");
    await p.reload();
    assert(
      await p.evaluate(
        () =>
          activeLayer().name === "Заряд" &&
          activeLayer().mask.length === 285 &&
          !storageBlocked,
      ),
    );
    await click("clear");
    await click("brush");
    const lamp = (i) => p.locator('.led[data-id="' + i + '"]');
    const a = await lamp(0).boundingBox(),
      b = await lamp(6).boundingBox();
    await p.keyboard.down("Shift");
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await p.mouse.down();
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
    await p.mouse.up();
    await p.keyboard.up("Shift");
    assert(
      await p.evaluate(() => {
        const colors = activeLayer()
          .pixels.filter(Boolean)
          .map((s) => s.colors[0]);
        return (
          new Set(colors).size === 7 &&
          colors[0] === brush.colors[0] &&
          colors[6] === brush.colors[2]
        );
      }),
    );
    await click("undo");
    assert(await p.evaluate(() => !profile().stack.length));
    await click("studioOpen");
    await p.click("#health summary");
    await click("openScan");
    await p.waitForFunction(() => probe() > 0);
    await click("scan");
    await p.selectOption("#scanZone", "Панель");
    await click("scan");
    await p.waitForFunction(() => probe() >= 70);
    await click("cal");
    assert(
      await p.evaluate(
        () => !scanTimer && profile().map.every((v, i) => i === v),
      ),
    );
    await click("studioOpen");
    await p.click("#automation summary");
    await p.selectOption("#idleTime", "30");
    await p.selectOption("#fadeTime", "600");
    await p.keyboard.press("Escape");
    assert(
      await p.evaluate(async () => {
        lastInput = performance.now() - 31000;
        await checkIdle();
        const dims = idleTarget === 0.15;
        wake();
        lastColors = all.map(() => [100, 0, 0]);
        beginFade();
        const half = finalLight([0, 100, 0], 4, fadeStart + 300);
        setMuted(4, true);
        const off = finalLight([0, 0, 0], 4, fadeStart + 320);
        return (
          dims &&
          idleTarget === 1 &&
          half.join() === "50,50,0" &&
          off.join() === "0,0,0"
        );
      }),
    );
    await p.reload();
    assert.equal(await p.inputValue("#fadeTime"), "600");
    assert.equal(await p.inputValue("#idleTime"), "30");
    assert.deepEqual(errors, []);
    console.log(
      "Designer isolation, layer persistence, masks, gradient stroke, LED scan, fade and idle OK",
    );
  } finally {
    await browser.close();
  }
})();
