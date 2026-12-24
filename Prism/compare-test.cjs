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
        .locator("#home")
        .getByRole("button", { name, exact: true })
        .first()
        .click();
    const variant = (id) => p.click('[data-variant="' + id + '"]');
    const effect = (id) => p.click('#hLibrary [data-effect="' + id + '"]');
    const profileData = () => p.evaluate(() => JSON.stringify(profile()));
    const fit = async () =>
      assert.deepEqual(
        await p.evaluate(() =>
          ["home", "hStrip", "hLibrary", "hDetails", "hHead", "hRail"].filter(
            (id) => $(id).scrollWidth > $(id).clientWidth + 1,
          ),
        ),
        [],
      );
    await click("hBlank");
    await effect(9);
    await button("#ff5544");
    const original = await profileData();
    await button("Сравнить");
    await fit();
    await p.keyboard.press("Escape");
    assert.equal(await profileData(), original);
    await button("Сравнить");
    await p.click(".compareCopy");
    await fit();
    assert(await p.isDisabled("#hUndo"));
    await button("#30caff");
    const edited = await profileData();
    await variant("A");
    assert.equal(await profileData(), original);
    await click("hUndo");
    assert.notEqual(await profileData(), original);
    await variant("B");
    assert.equal(await profileData(), edited);
    await click("hUndo");
    assert.notEqual(await profileData(), edited);
    await variant("A");
    await click("hRedo");
    assert.equal(await profileData(), original);
    await variant("B");
    await click("hRedo");
    assert.equal(await profileData(), edited);
    await p.reload();
    assert.equal(await profileData(), edited);
    await variant("A");
    assert.equal(await profileData(), original);
    await click("hCompareDone");
    assert.equal(await p.evaluate(() => profiles.length), 3);
    await button("Сравнить");
    await p.locator(".compareCard").last().click();
    assert.equal(await profileData(), edited);
    await click("hCompareDone");
    assert.equal(await p.evaluate(() => profiles.length), 3);
    console.log(
      "A/B new and existing profiles, isolated undo and redo, persistence, no duplicate on exit OK",
    );
    await tab("themes");
    await button("Зоны");
    await button("Стартовая сетка");
    await tab("layers");
    await fit();
    const state = await profileData();
    await button("Параметры слоя WASD");
    await button("Только слой");
    assert.equal(await profileData(), state);
    assert(
      await p.evaluate(
        () => solo().name === "WASD" && compiled.filter(Boolean).length === 4,
      ),
    );
    await p.keyboard.press("Escape");
    assert(
      await p.evaluate(() => !solo() && compiled.filter(Boolean).length > 4),
    );
    await button("Сложение");
    assert.equal(await p.evaluate(() => home.inspected.blend), "add");
    await p.locator("#hDetails input[type=range]").fill("37");
    assert.equal(await p.evaluate(() => home.inspected.opacity), 37);
    await button("Защитить");
    assert(await p.isDisabled('button[aria-label="Удалить · WASD"]'));
    await button("Снять защиту");
    await button("Дублировать слой");
    assert.equal(await p.evaluate(() => profile().stack.length), 5);
    await click("hUndo");
    assert.equal(await p.evaluate(() => profile().stack.length), 4);
    await button("Только слой");
    await tab("light");
    assert(await p.evaluate(() => !solo()));
    await tab("layers");
    await button("Сравнить");
    await p.click(".compareCopy");
    const source = await profileData();
    await button("Параметры слоя WASD");
    await button("Копировать в A");
    assert(
      await p.evaluate(
        () =>
          comparison[0] === current &&
          profile().stack.length === 5 &&
          home.inspected.name.includes("WASD"),
      ),
    );
    await click("hUndo");
    assert.equal(await p.evaluate(() => profile().stack.length), 4);
    await variant("B");
    assert.equal(await profileData(), source);
    await variant("A");
    await click("hRedo");
    assert.equal(await p.evaluate(() => profile().stack.length), 5);
    console.log("Layer copy and rollback between profiles OK");
    await tab("device");
    await button("Centauri80 · 3 LED пробела");
    assert.equal(await p.evaluate(() => comparison), null);
    await button("MADE68 Ultra V2");
    assert(await p.evaluate(() => comparison.includes(current)));
    assert.deepEqual(errors, []);
    console.log(
      "Layer isolation, opacity, blend, locks, clone, undo and model-specific A/B OK",
    );
  } finally {
    await browser.close();
  }
})();
