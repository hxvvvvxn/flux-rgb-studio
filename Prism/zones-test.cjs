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
    const chip = (name) =>
      p.locator("#zoneChips").getByText(name, { exact: true }).click();
    const key = (c) => p.locator('#trialBoard [data-code="' + c + '"]');
    const black = () =>
      p.waitForFunction(() => !document.querySelector("#trialBoard .lit"));
    const target = async (name) => {
      await click("zoneOpen");
      await chip(name);
      await click("zoneDone");
    };
    await p.goto("http://localhost:3000/");
    await p.click("#hTrial");
    await click("mixTab");
    await click("mixRemove");
    await p.keyboard.press("Control+z");
    assert.equal(await p.locator("#mixTracks button").count(), 3);
    await click("mixB");
    assert(await p.isDisabled("#mixUndo"));
    await click("mixA");
    await p.keyboard.press("Control+Shift+z");
    assert.equal(await p.locator("#mixTracks button").count(), 2);
    await click("mixUndo");
    await click("trialBlack");
    await click("trialMotions");
    await click("mixTab");
    await p.keyboard.press("x");
    await black();
    assert(await p.evaluate(() => trial.mixOff && !trial.events.length));
    await click("trialBlack");
    await click("mixB");
    await click("mixAdd");
    await click("zoneOpen");
    await chip("WASD");
    await click("zoneSource");
    await p.keyboard.press("Space");
    assert.equal(await p.innerText("#zoneCount"), "1 / 68");
    await p.selectOption("#zoneTrigger", "release");
    await click("zoneDone");
    assert(
      await p.evaluate(
        () =>
          currentPart().keys.length === 4 &&
          currentPart().sourceKeys.join() === "Space" &&
          currentPart().trigger === "release",
      ),
    );
    await p.keyboard.press("q");
    await black();
    await p.keyboard.down("Space");
    await black();
    await p.keyboard.up("Space");
    await p.waitForFunction(
      () => document.querySelectorAll("#trialBoard .lit").length === 4,
    );
    await black();
    await click("mixAdd");
    await p.selectOption("#mixEffect", "fx9");
    await target("Стрелки");
    await p.waitForFunction(
      () => document.querySelectorAll("#trialBoard .lit").length === 4,
    );
    const check = () =>
      p.evaluate(() => {
        const on = trial.keys;
        return [...on]
          .filter(([_, el]) => el.querySelector(".lit"))
          .map(([code]) => code)
          .sort();
      });
    assert.deepEqual(await check(), [
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
    ]);
    await click("zoneOpen");
    assert(await p.isHidden("#zoneSource"));
    await chip("Снять");
    assert(await p.isDisabled("#zoneDone"));
    const start = await key("KeyQ").boundingBox(),
      end = await key("KeyT").boundingBox();
    const y = start.y + start.height / 2;
    await p.mouse.move(start.x + start.width / 2, y);
    await p.mouse.down();
    await p.mouse.move(end.x + end.width / 2, y);
    await p.mouse.up();
    assert.equal(await p.innerText("#zoneCount"), "5 / 68");
    await p.keyboard.press("Escape");
    assert(await p.isVisible("#mixPanel"));
    assert.deepEqual(await check(), [
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
    ]);
    await click("mixStar");
    await click("mixBrowse");
    const downloaded = p.waitForEvent("download");
    await click("mixExport");
    const json = JSON.parse(
      fs.readFileSync(await (await downloaded).path(), "utf8"),
    );
    assert.equal(json.version, 2);
    assert.equal(json.parts[0].sourceKeys[0], "Space");
    assert.equal(json.parts[1].motion, 9);
    await p.keyboard.press("Escape");
    await click("trialSave");
    const testParity = () =>
      p.evaluate(() => {
        const space = board.keys.find((k) => k.code === "Space"),
          q = board.keys.find((k) => k.code === "KeyQ");
        const event = (k) => ({
          ...board.lamps[k.ids[0]],
          ids: k.ids,
          time: 0,
          up: 0.5,
        });
        const expected = [
          ["ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp"],
          [
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight",
            "ArrowUp",
            "KeyA",
            "KeyD",
            "KeyS",
            "KeyW",
          ],
        ];
        for (const [k, t, want] of [
          [q, 0.51, 0],
          [space, 0.25, 0],
          [space, 0.51, 1],
          [space, 0.9, 0],
        ]) {
          clock = t;
          const hits = [event(k)];
          const keys = board.keys
            .filter((key) =>
              key.ids.some((i) =>
                renderPixel(compiled[i], i, hits).some(Boolean),
              ),
            )
            .map((k) => k.code)
            .sort();
          if (keys.join() !== expected[want].join())
            return { keys, want, k: k.code, t };
        }
        return true;
      });
    assert.equal(await testParity(), true);
    await click("trialExit");
    await p.reload();
    assert.equal(await testParity(), true);
    console.log(
      "Scoped release + static arrows, grouped history, blackout, pointer selection, export, compiled layer parity and reload OK",
    );
    await p.locator("#stack .layerRow").last().locator(".layerName").click();
    await click("layerOptions");
    assert(await p.isEnabled("#gateReset"));
    await click("gateReset");
    assert(await p.evaluate(() => !activeLayer().sourceKeys));
    await p.keyboard.press("Escape");
    await click("undo");
    assert.equal(await testParity(), true);
    await click("trialOpen");
    for (const m of ["79", "81", "68"]) {
      await p.selectOption("#trialModel", m);
      await click("trialMotions");
      await target("Пробел");
      await p.waitForFunction(
        () =>
          document.querySelectorAll("#trialBoard .lit").length ===
          (model === "79" ? 1 : 3),
      );
      await click("trialSave");
      assert(
        await p.evaluate(
          () =>
            activeLayer().pixels.filter(Boolean).length ===
            (model === "79" ? 1 : 3),
        ),
      );
      await click("trialReactions");
      await click("zoneOpen");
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
              "#trial,#zoneChips,.zoneHead,.zoneStatus,#zoneEditor,.simpleNav>div",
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
        assert.deepEqual(bad, [], width + " " + m + " " + JSON.stringify(bad));
      }
      await click("zoneCancel");
    }
    assert.deepEqual(errors, []);
    console.log(
      "Zone controls, Space LED layouts, editing layer triggers and desktop fit OK",
    );
  } finally {
    await browser.close();
  }
})();
