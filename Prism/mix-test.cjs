const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    p.setDefaultTimeout(7500);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e);
      console.error(e);
    });
    await p.route("http://localhost:3000/", (r) =>
      r.fulfill({ path: __dirname + "/Prism.html", contentType: "text/html" }),
    );
    const click = (id) => p.click("#" + id);
    const set = async (id, value) =>
      p.locator("#" + id).evaluate((el, val) => {
        el.value = val;
        el.dispatchEvent(new Event("input"));
        el.dispatchEvent(new Event("change"));
      }, value);
    await p.goto("http://localhost:3000/");
    await p.click("#hTrial");
    await click("mixTab");
    const dark = () =>
      p.waitForFunction(() => !document.querySelector("#trialBoard .lit"));
    const lit = () =>
      p.waitForFunction(() => document.querySelector("#trialBoard .lit"));
    assert.equal(await p.locator("#mixTracks button").count(), 3);
    await dark();
    await click("trialDemo");
    await lit();
    await click("trialBlack");
    await dark();
    await p.keyboard.press("a");
    assert(
      await p.evaluate(
        () => trial.mixOff && !trial.events.length && !trial.cfg.length,
      ),
    );
    await click("trialBlack");
    await click("mixB");
    assert(await p.isDisabled("#trialSave"));
    await click("mixAdd");
    await set("mixDelay", 300);
    await set("mixSpeed", 39);
    await set("mixDuration", 500);
    await set("mixColor", "#ee0077");
    await p.selectOption("#mixEffect", "36");
    assert(
      await p.evaluate(
        () =>
          currentPart().speed === 39 &&
          currentPart().color === "#ee0077" &&
          currentPart().delayMs === 300,
      ),
    );
    await p.keyboard.down("g");
    await lit();
    await dark();
    await p.keyboard.up("g");
    await click("mixEnable");
    assert(await p.isHidden("#trialDemo"));
    await click("mixEnable");
    await click("mixStar");
    await click("mixBrowse");
    assert.equal(await p.locator("#mixGrid canvas").count(), 1);
    const downloaded = p.waitForEvent("download");
    await click("mixExport");
    const json = JSON.parse(
      fs.readFileSync(await (await downloaded).path(), "utf8"),
    );
    assert.equal(json.parts[0].delayMs, 300);
    const upload = async (data) =>
      p.setInputFiles("#mixFile", {
        name: "mix.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
      });
    await upload({ ...json, parts: [{ ...json.parts[0], delayMs: -1 }] });
    await p.waitForFunction(() =>
      $("mixNotice").textContent.includes("Не удалось"),
    );
    await p.keyboard.press("Escape");
    await click("mixRemove");
    await click("mixBrowse");
    await upload(json);
    await p.waitForFunction(
      () => !$("mixDialog").open && mixTracks().length === 1,
    );
    await click("mixRemove");
    await click("mixBrowse");
    await p.click("#mixGrid button");
    assert(await p.evaluate(() => currentPart().delayMs === 300));
    await click("mixA");
    assert.equal(await p.locator("#mixTracks button").count(), 3);
    p.once("dialog", (d) => d.accept());
    await click("mixCopy");
    await click("mixAdd");
    await p.selectOption("#mixEffect", "37");
    assert(await p.isHidden("#mixAdd"));
    console.log(
      "Timed response, A/B copy, black idle, favourite thumbnails, JSON validation and reload OK",
    );
    const issues = [];
    for (const model of ["68", "79", "81"]) {
      await p.selectOption("#trialModel", model);
      for (const [width, height] of [
        [1920, 1080],
        [1366, 768],
        [1280, 720],
        [1024, 680],
        [800, 600],
      ]) {
        await p.setViewportSize({ width, height });
        const bad = await p.evaluate(() =>
          [
            ...document.querySelectorAll(
              "#trial,.simpleNav>div,.trialPanel,.trialTabs,.trialFooter,#mixTools,#mixTools label,#mixRail,#mixTracks,#mixBanks",
            ),
          ]
            .filter(
              (el) =>
                el.scrollWidth > el.clientWidth + 1 ||
                el.scrollHeight > el.clientHeight + 1,
            )
            .map((el) => [
              el.id || el.className,
              el.clientWidth,
              el.scrollWidth,
              el.clientHeight,
              el.scrollHeight,
            ]),
        );
        if (bad.length) issues.push([width, model, bad]);
      }
    }
    console.log("layout", JSON.stringify(issues.slice(0, 3)));
    await p.setViewportSize({ width: 1366, height: 768 });
    await click("trialQuality");
    await p.locator("#finishes button").nth(1).click();
    await set("saturation", 0);
    await set("gamma", 150);
    await p.selectOption("#pairFlow", "350");
    await p.selectOption("#refreshRate", "60");
    assert(
      await p.evaluate(() => {
        const c = corrected([255, 0, 0]);
        if (
          c[0] !== c[1] ||
          c[1] !== c[2] ||
          c[0] >= 54 ||
          corrected([0, 0, 0]).some(Boolean)
        )
          return false;
        const tape = [0, 12];
        pairMap = tape;
        const data = all.map(() => [100, 0, 0]);
        const sample = (t) => flowPair(data, profile().map, t).map((c) => c[0]);
        const ok =
          sample(0).join() === "0,0" &&
          sample(200).join() === "100,0" &&
          sample(400).join() === "100,100";
        profile().blackout = true;
        const off = sample(401).join() === "0,0";
        profile().blackout = false;
        pairMap = [];
        return ok && off;
      }),
    );
    await p.keyboard.press("Escape");
    await click("trialSave");
    assert(
      await p.evaluate(
        () =>
          profile().stack.length === 4 &&
          !profile().background &&
          compiled[1].durationMs === 1400,
      ),
    );
    assert(
      await p.evaluate(() => {
        const taps = [{ ...board.lamps[12], time: 0, up: 0.5, ids: [12] }];
        for (const t of [0, 0.08, 0.23, 0.47, 1.3, 1.8, 2.1]) {
          clock = t;
          for (const i of all)
            if (
              mixPixel(trial.cfg, i, t, taps).join() !==
              renderPixel(compiled[i], i, taps).join()
            )
              return false;
        }
        return true;
      }),
    );
    await click("trialExit");
    await p.reload();
    assert(
      await p.evaluate(
        () =>
          !storageBlocked &&
          profile().stack.length === 4 &&
          activeLayer().durationMs === 1400 &&
          quality.refreshRate === 60 &&
          quality.saturation === 0 &&
          document.body.dataset.finish === "ivory",
      ),
    );
    await click("layerOptions");
    await set("delayMs", 500);
    assert(await p.evaluate(() => compiled[4].delayMs === 500));
    await p.keyboard.press("Escape");
    await click("undo");
    assert(await p.evaluate(() => compiled[4].delayMs === 300));
    await click("trialOpen");
    await click("mixTab");
    assert(
      await p.evaluate(
        () => trial.banks[1].length === 4 && trial.banks[0].length === 3,
      ),
    );
    await click("trialMotions");
    await lit();
    await click("trialBlack");
    await dark();
    assert.deepEqual(errors, []);
    assert.deepEqual(issues, []);
    console.log(
      "3 layouts, quality, delayed USB mirror, per-layer persistence, undo and preview parity OK",
    );
  } finally {
    await browser.close();
  }
})();
