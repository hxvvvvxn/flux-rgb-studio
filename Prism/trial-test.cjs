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
    assert(await p.isVisible("#trial"));
    assert.equal(await p.locator("#trialChoices [data-mode]").count(), 6);
    assert(await p.isHidden("#trialOptions"));
    await p.click("#trialExit");
    const click = (id) => p.click("#" + id);
    const choose = (id) => p.click('#trialChoices [data-mode="' + id + '"]');
    const black = () =>
      p.waitForFunction(
        () =>
          window.lastFrame.every((rgb) => rgb.every((c) => c === 0)) &&
          !document.querySelector("#trialBoard .lit"),
      );
    for (const model of ["68", "79", "81"]) {
      await p.selectOption("#model", model);
      await p.evaluate(() => {
        profile().shell = defaultCase().map((s) => ({ ...s, mode: "solid" }));
        profile().offKeys = [0];
        [profile().map[1], profile().map[3]] = [3, 1];
        refresh();
        window.lastFrame = null;
        link = { running: true, draw: (data) => (window.lastFrame = data) };
      });
      const original = await p.evaluate(() =>
        JSON.stringify([profiles, current, selected.size, historyStack]),
      );
      await click("trialOpen");
      await black();
      assert.equal(await p.locator("#trialChoices [data-mode]").count(), 6);
      await click("trialAll");
      assert.equal(await p.locator("#trialChoices [data-mode]").count(), 44);
      assert.equal(
        await p.locator("#trialBoard button").count(),
        model === "68" ? 68 : 79,
      );
      await choose(31);
      await p.keyboard.down("g");
      await p.waitForFunction(
        () =>
          trial.held.size === 1 &&
          window.lastFrame.filter((c) => c.some(Boolean)).length > 50,
      );
      assert(
        await p.evaluate(
          () =>
            !window.lastFrame[0].some(Boolean) &&
            window.lastFrame
              .slice(model === "68" ? 70 : Number(model))
              .every((rgb) => !rgb.some(Boolean)),
        ),
      );
      await p.keyboard.up("g");
      await black();
      await choose(2);
      await p.locator("#trialBoard button").nth(1).click();
      await p.waitForFunction(
        () =>
          window.lastFrame[3].some(Boolean) &&
          !window.lastFrame[1].some(Boolean),
      );
      await click("trialMotions");
      assert.equal(await p.locator("#trialChoices [data-mode]").count(), 55);
      await p.waitForFunction(() => window.lastFrame[2].some(Boolean));
      await choose(56);
      await click("trialBlack");
      await black();
      await p.keyboard.press("a");
      await black();
      await click("trialReactions");
      await choose(35);
      await click("trialDemo");
      await p.waitForFunction(
        () => document.querySelectorAll("#trialBoard .lit").length > 3,
      );
      await p.keyboard.press("Escape");
      await p.waitForFunction(() => !$("trial").open);
      assert.equal(
        await p.evaluate(() =>
          JSON.stringify([profiles, current, selected.size, historyStack]),
        ),
        original,
      );
      await p.evaluate(() => (link = null));
    }
    await click("trialOpen");
    for (const [width, height] of [
      [1440, 900],
      [1280, 720],
      [1024, 680],
    ]) {
      await p.setViewportSize({ width, height });
      const size = await p.evaluate(() => {
        const d = $("trial"),
          b = $("trialBoard");
        return [
          d.scrollWidth - d.clientWidth,
          d.scrollHeight - d.clientHeight,
          b.clientWidth,
          b.clientHeight,
          $("trialChoices").clientHeight,
        ];
      });
      console.log(width, size);
      assert(
        size[0] <= 1 &&
          size[1] <= 1 &&
          size[2] > 400 &&
          size[3] > 140 &&
          size[4] >= 80,
      );
    }
    await click("trialAll");
    await choose(36);
    await click("trialSave");
    await click("trialExit");
    await p.reload();
    assert(
      await p.evaluate(
        () =>
          !profile().background &&
          profile().name === "Послесвечение" &&
          compiled[4].only &&
          compiled[4].react === 36,
      ),
    );
    await click("clear");
    await click("reactionTab");
    await p.locator("#reactGrid button").nth(1).click();
    assert(
      await p.evaluate(() => compiled.every((s) => s.only && s.react === 2)),
    );
    await p.waitForFunction(() => leds.every((el) => el.rgb === "rgb(0,0,0)"));
    await click("clear");
    await click("motionTab");
    await p.locator("#effects button").nth(2).click();
    await p.waitForFunction(
      () =>
        compiled.every((s) => s.fx === 2 && !s.react) &&
        leds.every((el) => el.rgb !== "rgb(0,0,0)"),
    );
    assert.deepEqual(errors, []);
    console.log(
      "Trial dark idle, live keys, mutes, USB map, profiles, reset and one-click effects OK",
    );
  } finally {
    await browser.close();
  }
})();
