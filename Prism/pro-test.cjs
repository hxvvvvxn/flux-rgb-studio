const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (err) => {
      errors.push(err);
      console.error(err);
    });
    await p.addInitScript(() => {
      window.exe = "prism.exe";
      window.prismPC = {
        foreground: async () => window.exe,
        onExit() {},
        onStop() {},
        tray() {},
      };
    });
    await p.route("http://localhost:3000/", (route) =>
      route.fulfill({
        path: __dirname + "/Prism.html",
        contentType: "text/html",
      }),
    );
    await p.goto("http://localhost:3000/");
    await p.click("#hTrial");
    await p.click("#trialExit");
    const click = (id) => p.click("#" + id);
    await p.selectOption("#model", "79");
    await click("blank");
    await click("brush");
    await click("reflect");
    await p.locator("#board .led").first().click();
    assert.equal(
      await p.evaluate(() => activeLayer().pixels.filter(Boolean).length),
      2,
    );
    await click("box");
    const a = await p.locator("#board .led").first().boundingBox(),
      b = await p.locator("#board .led").nth(4).boundingBox();
    await p.mouse.move(a.x + 2, a.y + 3);
    await p.mouse.down();
    await p.mouse.move(b.x + 5, b.y + 5);
    await p.mouse.up();
    assert.equal(await p.evaluate(() => selected.size), 5);
    await click("layerOptions");
    await click("mask");
    await click("revLayer");
    await p.locator("#rate").press("End");
    await p.fill("#groupName", "A");
    await click("joinGroup");
    await click("solo");
    await click("lock");
    await p.keyboard.press("Escape");
    assert(
      await p.evaluate(
        () =>
          solo() === activeLayer() &&
          compiled[0].reverse &&
          compiled[0].speed === activeLayer().pixels[0].speed * 2 &&
          compiled.filter(Boolean).length === 1,
      ),
    );
    assert(await p.isDisabled("#deleteLayer"));
    const before = await p.evaluate(() => JSON.stringify(profile().stack));
    await click("fill");
    await click("clear");
    assert.equal(
      await p.evaluate(() => JSON.stringify(profile().stack)),
      before,
    );
    await click("layerOptions");
    await click("lock");
    await click("solo");
    await click("unmask");
    await click("toggleGroup");
    await p.keyboard.press("Escape");
    assert.equal(await p.evaluate(() => compiled.filter(Boolean).length), 0);
    await click("timeOpen");
    await click("capture");
    await p.evaluate(() => {
      activeLayer().enabled = true;
      refresh();
    });
    await click("capture");
    await click("cloneFrame");
    await click("earlier");
    await click("delFrame");
    await p.fill("#duration", "750");
    await p.locator("#duration").press("Tab");
    await click("clipPlay");
    assert(
      await p.evaluate(() => {
        const c = profile().clip;
        validate(profile());
        return (
          c.frames.length === 2 &&
          c.frames[1].ms === 750 &&
          c.playing &&
          c.frames[0].rgb !== c.frames[1].rgb
        );
      }),
    );
    await p.reload();
    await p.waitForFunction(() => sequenceRGB?.length === 79);
    await click("lighting");
    await p.waitForFunction(() => leds.every((el) => el.rgb === "rgb(0,0,0)"));
    await click("lighting");
    await click("timeOpen");
    await click("clipStop");
    assert(
      await p.evaluate(
        () =>
          !validClip(
            { frames: [{ ms: 30, rgb: "a" }], playing: true, fade: false },
            79,
          ) && !validLayer({ mask: [900] }, 79),
      ),
    );
    await p.on("dialog", (d) => d.accept());
    await p.setInputFiles("#gif", {
      name: "pixel.gif",
      mimeType: "image/gif",
      buffer: Buffer.from(
        "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
        "base64",
      ),
    });
    await p.waitForFunction(
      () => profile().clip.frames.length === 1 && profile().clip.playing,
    );
    await click("clipStop");
    await click("catalogOpen");
    await p.locator("#choices .star").first().click();
    await p.locator("#categories button").nth(5).click();
    assert.equal(await p.locator("#choices button").count(), 1);
    await p.click("#choices button");
    await click("catalogOpen");
    await p.locator("#categories button").last().click();
    assert.equal(await p.locator("#choices button").count(), 1);
    await click("catalogClose");
    assert(
      await p.evaluate(
        () => !profile().background && config().react === 31 && config().only,
      ),
    );
    await p.keyboard.down("g");
    await p.keyboard.down("j");
    await p.waitForFunction(
      () => pressed.size === 2 && leds.every((el) => el.rgb !== "rgb(0,0,0)"),
    );
    await p.keyboard.up("j");
    await p.keyboard.up("g");
    await p.waitForFunction(() => leds.every((el) => el.rgb === "rgb(0,0,0)"));
    await p.getByText("WASD", { exact: true }).click();
    await click("catalogOpen");
    await p
      .locator("#choices button")
      .first()
      .click({ modifiers: ["Alt"] });
    assert(
      await p.evaluate(
        () =>
          profile().stack.length === 2 &&
          activeLayer().pixels.filter(Boolean).length === 4,
      ),
    );
    await click("undo");
    assert(
      await p.evaluate(
        () =>
          profile().stack.length === 1 &&
          validate(structuredClone(profile())).piece === "Радужный захват",
      ),
    );
    await click("studioOpen");
    await p.click('#themes [data-theme="ivory"]');
    await p.fill("#gameName", "game.exe");
    await click("bindGame");
    await click("autoGames");
    await p.keyboard.press("Escape");
    const game = await p.evaluate(() => current);
    await click("blank");
    const prev = await p.evaluate(() => current);
    await p.evaluate(() => (window.exe = "game.exe"));
    await p.waitForFunction((i) => current === i, game);
    await p.evaluate(() => (window.exe = "other.exe"));
    await p.waitForFunction((i) => current === i, prev);
    assert(
      await p.evaluate(() => {
        const context = sampler(),
          source = document.createElement("canvas");
        const g = source.getContext("2d");
        g.fillStyle = "#e10203";
        g.fillRect(0, 0, 300, 150);
        if (
          !samplePixels(context, source).every(
            (rgb) => String(rgb) === "225,2,3",
          )
        )
          return false;
        liveSource = {
          audio: { sampleRate: 48000 },
          analyser: { getByteFrequencyData: (b) => b.fill(255) },
          bins: new Uint8Array(1024),
        };
        const levels = sourceColors(50);
        liveSource = null;
        return levels.length === all.length && levels.flat().some((v) => v > 0);
      }),
    );
    assert.deepEqual(errors, []);
    console.log(
      "Pro: mirror, box, locks, solo, mask, group, timeline, GIF, blackout, favorites, synthetic audio/colors, app switching OK",
    );
  } finally {
    await browser.close();
  }
})();
