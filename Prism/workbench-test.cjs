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
    const tile = (id) => p.locator('#hLibrary [data-effect="' + id + '"]');
    const range = async (name, value) =>
      p
        .locator('#hDetails input[aria-label="' + name + '"]')
        .evaluate((el, n) => {
          el.value = n;
          el.dispatchEvent(new Event("input"));
          el.dispatchEvent(new Event("change"));
        }, value);
    const fit = async () =>
      assert.deepEqual(
        await p.evaluate(() =>
          ["home", "hStrip", "hLibrary", "hDetails", "hHead"].filter(
            (id) => $(id).scrollWidth > $(id).clientWidth + 1,
          ),
        ),
        [],
      );
    await click("hBlank");
    await p.evaluate(() => {
      link = { running: true, draw: (data) => (window.frame25 = data) };
    });
    const blank = await state();
    await tile(60).hover();
    await p.waitForFunction(
      () =>
        benchTools.sample && leds.some((el) => !el.classList.contains("off")),
    );
    assert.equal(await state(), blank);
    assert(
      await p.evaluate(() => frame25.every((rgb) => rgb.every((v) => v === 0))),
    );
    await p.mouse.move(1, 1);
    await p.waitForFunction(
      () =>
        !benchTools.sample && leds.every((el) => el.classList.contains("off")),
    );
    const led = await p.evaluate(
      () => board.keys.find((k) => k.code === "KeyA").ids[0],
    );
    await tile(60).dragTo(p.locator('#board .led[data-id="' + led + '"]'));
    assert.deepEqual(
      await p.evaluate(() => areaKeys(currentArea()).map((k) => k.code)),
      ["KeyA"],
    );
    await button("Движение");
    await range("Длина следа", 86);
    await range("Скорость", 72);
    await button("Реверс");
    await fit();
    await button("Мои");
    await p
      .locator("#hDetails")
      .getByLabel("Имя эффекта", { exact: true })
      .fill("Rain 86");
    await button("★ Сохранить");
    await fit();
    await p.mouse.click(...(await key("KeyA")), { button: "right" });
    await p.waitForFunction(
      () =>
        home.page === "inspect" &&
        /^#[0-9A-F]{6}$/.test(
          document.querySelector(".benchLED code").textContent,
        ),
    );
    await button("Пипетка");
    await p.mouse.click(...(await key("Space")));
    assert(
      await p.evaluate(() =>
        board.keys
          .find((k) => k.code === "Space")
          .ids.every((i) =>
            profile().stack.some((l) => l.pixels[i]?.trail === 86),
          ),
      ),
    );
    await p.keyboard.press("Control+z");
    assert(
      await p.evaluate(() =>
        board.keys
          .find((k) => k.code === "Space")
          .ids.every(
            (i) => !profile().stack.some((l) => l.pixels[i]?.trail === 86),
          ),
      ),
    );
    await button("Завершить");
    await p.keyboard.press("a");
    await button("Выключить");
    await p.waitForFunction(
      () => document.querySelector(".benchLED code").textContent === "#000000",
    );
    await fit();
    await click("hCinema");
    await p.waitForFunction(
      () => home.cinema && $("hBottom").offsetHeight === 0,
    );
    await p.keyboard.press("Escape");
    await p.waitForFunction(() => !home.cinema);
    await click("hInspect");
    await click("hBlank");
    await tab("response");
    await fx(42);
    await button("Движение");
    await range("Интенсивность", 72);
    await fit();
    await button("Мои");
    await p
      .locator("#hDetails")
      .getByLabel("Имя эффекта", { exact: true })
      .fill("Chain 72");
    await button("★ Сохранить");
    await p.reload();
    await click("hBlank");
    await tab("light");
    await button("Мои");
    await button("Rain 86");
    assert.deepEqual(
      await p.evaluate(() => {
        const s = profile().settings[0];
        return [s.fx, s.trail, s.speed, s.reverse];
      }),
      [60, 86, 72, true],
    );
    await tab("response");
    await button("Мои");
    await button("Chain 72");
    assert.deepEqual(
      await p.evaluate(() => {
        const s = homeTarget().pixels.find(Boolean);
        return [s.react, s.power];
      }),
      [42, 72],
    );
    await p.evaluate(() => {
      const id = "prism.v1.79.444";
      localStorage.setItem("prism.v11.79.444", "old");
      if (readBank(id) !== "old") throw Error("migration");
      localStorage.setItem(bankStorage(id), "new");
      if (
        readBank(id) !== "new" ||
        localStorage.getItem("prism.v11.79.444") !== "old"
      )
        throw Error("rollback");
    });
    assert.deepEqual(errors, []);
    console.log(
      "Preview separated from USB, drag, inspector, multi-LED stamp, undo, mute, fullscreen, favorites, migration OK",
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
