const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1000, height: 640 } });
    p.setDefaultTimeout(7500);
    const errors = [];
    p.on("pageerror", (err) => {
      errors.push(err);
      console.error(err);
    });
    await p.route("http://localhost:3000/", (r) =>
      r.fulfill({ path: __dirname + "/Prism.html", contentType: "text/html" }),
    );
    await p.goto("http://localhost:3000/");
    const click = (id) => p.click("#" + id);
    const tab = (name) => p.click('#hNav [data-page="' + name + '"]');
    const button = (name) =>
      p
        .locator("#hContent")
        .getByRole("button", { name, exact: true })
        .first()
        .click();
    const fx = (id) => p.click('#hLibrary [data-effect="' + id + '"]');
    const state = () => p.evaluate(() => JSON.stringify(profile()));
    const key = (code) =>
      p.evaluate((code) => {
        const r = board.keys
          .find((k) => k.code === code)
          .caption.parentElement.getBoundingClientRect();
        return [r.x + r.width / 2, r.y + r.height / 2];
      }, code);
    const fit = async () =>
      assert.deepEqual(
        await p.evaluate(() =>
          ["home", "hLibrary", "hDetails", "hHead", "hRail"].filter(
            (id) => $(id).scrollWidth > $(id).clientWidth + 1,
          ),
        ),
        [],
      );
    const pixels = () =>
      p.evaluate(() =>
        board.keys
          .filter((k) =>
            k.ids.some((i) => renderPixel(compiled[i], i, []).some(Boolean)),
          )
          .map((k) => k.code)
          .sort(),
      );
    await click("hBlank");
    const blank = await state();
    await click("hArea");
    await fx(9);
    assert.equal(await state(), blank);
    await button("Стрелки");
    await p.keyboard.press("Escape");
    assert.equal(await state(), blank);
    await click("hArea");
    await button("WASD");
    await fx(9);
    assert.deepEqual(await pixels(), ["KeyA", "KeyD", "KeyS", "KeyW"]);
    await button("#ff5544");
    const first = await state();
    await click("hArea");
    await button("Стрелки");
    await fx(4);
    await fit();
    assert.equal(
      await p.evaluate(() => profile().stack[0].pixels.find(Boolean).colors[0]),
      "#ff5544",
    );
    await click("hUndo");
    assert.equal(await state(), first);
    await click("hRedo");
    assert(await p.evaluate(() => currentArea() === profile().stack[1]));
    await button("Клавиши");
    await p.fill("#areaName", "Линия");
    await click("areaClear");
    const left = await key("KeyZ"),
      right = await key("KeyM");
    await p.mouse.move(...left);
    await p.mouse.down();
    await p.mouse.move(...right);
    await p.mouse.up();
    assert.equal(await p.locator("#board .routed").count(), 7);
    await p.mouse.click(...right, { button: "right" });
    await click("areaDone");
    assert.equal(await p.evaluate(() => areaKeys(currentArea()).length), 6);
    assert.equal(await p.evaluate(() => currentArea().name), "Линия");
    await p.locator(".areaList button").filter({ hasText: "WASD" }).hover();
    assert.equal(await p.locator("#board .areaOutline").count(), 4);
    await button("Скрыть");
    assert.deepEqual(await pixels(), ["KeyA", "KeyD", "KeyS", "KeyW"]);
    await button("Включить");
    await button("К фону");
    await fx(1);
    await button("Без фона");
    await tab("response");
    await fx(2);
    await click("hArea");
    await button("Стрелки");
    await fx(1);
    await fit();
    assert.equal(await p.evaluate(() => homeResponses().length), 2);
    await click("hRoute");
    await button("Пробел");
    await click("hRoute");
    assert(
      await p.evaluate(
        () =>
          homeTarget().sourceKeys[0] === "Space" &&
          !homeResponses()[0].sourceKeys,
      ),
    );
    const saved = await state();
    await p.reload();
    assert.equal(await state(), saved);
    await tab("layers");
    await fit();
    await button("Настроить WASD");
    assert(
      await p.evaluate(
        () => home.page === "light" && currentArea().name === "WASD",
      ),
    );
    await tab("themes");
    await button("Зоны");
    await fit();
    await button("Стартовая сетка");
    assert.equal(await p.evaluate(() => profile().stack.length), 4);
    await button("Изменить зоны");
    await fit();
    assert(await p.evaluate(() => currentArea().name === "WASD"));
    await click("hUndo");
    assert.equal(await state(), saved);
    console.log(
      "Zone painting, independent adjustments, cancellation, undo/redo, two reactive layers, theme switching and persistence OK",
    );
    for (const m of ["68", "79", "81"]) {
      const report = await p.evaluate((m) => {
        $("model").value = m;
        load();
        homePage("themes");
        const tests = [];
        for (const item of areaStarters) {
          homeTheme(item);
          const p = profile();
          validate(structuredClone(p));
          const enabled = p.stack.filter(isArea);
          const used = enabled.flatMap((l) => areaKeys(l).map((k) => k.code));
          if (
            enabled.length !== 3 ||
            !enabled.every((l) => areaKeys(l).length) ||
            new Set(used).size !== used.length
          )
            throw Error(item.name + " invalid group");
          if (!homeTarget()?.enabled)
            throw Error(item.name + " missing reaction");
          if (
            !all.every((i) =>
              renderPixel(compiled[i], i, []).every(Number.isFinite),
            )
          )
            throw Error(item.name + " output");
          tests.push(item.name);
        }
        newBlank();
        homePage("light");
        areaPick();
        home.picking.keys.add(board.keys.find((k) => k.code === "Space"));
        areaCommit(9);
        const space = board.keys.find((k) => k.code === "Space");
        if (
          !space.ids.every((i) => renderPixel(compiled[i], i, []).some(Boolean))
        )
          throw Error("Space LED");
        if (
          !all
            .filter((i) => !space.ids.includes(i))
            .every((i) => !renderPixel(compiled[i], i, []).some(Boolean))
        )
          throw Error("Not black");
        const z = currentArea();
        z.locked = true;
        const snapshot = JSON.stringify(profile());
        homeLight({ fx: 3 });
        areaPick(z);
        if (home.picking || JSON.stringify(profile()) !== snapshot)
          throw Error("lock");
        while (profile().stack.length < limitLayers)
          profile().stack.push(emptyLayer(all.length, "test"));
        areaPick();
        if (home.picking) throw Error("limit");
        return tests;
      }, m);
      assert.equal(report.length, 6);
      console.log(
        m,
        "6 editable presets, valid outputs, Space LEDs, lock and limit OK",
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
