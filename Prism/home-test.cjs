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
    p.on("pageerror", (e) => {
      errors.push(e);
      console.error(e);
    });
    p.on("dialog", async (d) => {
      errors.push(d.message());
      await d.dismiss();
    });
    p.setDefaultTimeout(7500);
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
    const effect = (id) => p.click('#hLibrary [data-effect="' + id + '"]');
    const data = () => p.evaluate(() => JSON.stringify(profile()));
    const key = async (code) =>
      p.evaluate((c) => {
        const r = board.keys
          .find((k) => k.code === c)
          .caption.parentElement.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      }, code);
    const tap = async (code, button = "left") => {
      const { x, y } = await key(code);
      await p.mouse.click(x, y, { button });
    };
    const dark = () =>
      p.waitForFunction(() =>
        window.frame22?.every((rgb) => !rgb.some(Boolean)),
      );
    const lit = () =>
      p.waitForFunction(() => window.frame22?.some((rgb) => rgb.some(Boolean)));
    const start = await data();
    for (const [width, height] of [
      [1000, 640],
      [1280, 720],
      [1490, 900],
      [1920, 1080],
    ]) {
      await p.setViewportSize({ width, height });
      for (const name of [
        "light",
        "response",
        "ink",
        "themes",
        "layers",
        "profiles",
        "shell",
        "device",
      ]) {
        await tab(name);
        const geometry = await p.evaluate(() => {
          const boardRect = $("board").getBoundingClientRect();
          return {
            overflow: ["home", "hLibrary", "hDetails", "hHead", "hRail"].filter(
              (id) => $(id).scrollWidth > $(id).clientWidth + 1,
            ),
            board:
              boardRect.width > 500 &&
              boardRect.bottom <= $("hStrip").getBoundingClientRect().top,
            modal: !!document.querySelector(
              "dialog[open],:popover-open,#home select",
            ),
            swatches: [...document.querySelectorAll("#home .hDot")].every(
              (el) => el.offsetWidth >= 16 && el.offsetWidth < 42,
            ),
            details: $("hDetails").scrollHeight < 500,
          };
        });
        assert.deepEqual(
          geometry,
          {
            overflow: [],
            board: true,
            modal: false,
            swatches: true,
            details: true,
          },
          width + " " + name + " " + JSON.stringify(geometry),
        );
      }
    }
    assert.equal(await data(), start);
    console.log(
      "8 sections, 4 sizes, stable board, no popups or implicit changes OK",
    );
    await p.setViewportSize({ width: 1280, height: 720 });
    for (const model of ["68", "79", "81"]) {
      await tab("device");
      await button(
        await p.evaluate(
          (m) => [...$("model").options].find((o) => o.value === m).textContent,
          model,
        ),
      );
      await click("hBlank");
      await p.evaluate(() => {
        window.frame22 = null;
        link = { running: true, draw: (data) => (window.frame22 = data) };
      });
      await dark();
      await tab("response");
      await effect(2);
      await dark();
      await p.keyboard.down("Space");
      await lit();
      await p.keyboard.up("Space");
      await dark();
      await tab("light");
      await effect(1);
      await lit();
      await tab("response");
      await button("Отпускание");
      await darkAfterSolo();
      async function darkAfterSolo() {
        const state = await data();
        await button("Только отклик");
        await dark();
        await p.keyboard.down("a");
        await p.waitForTimeout(140);
        await dark();
        await p.keyboard.up("a");
        await lit();
        assert.equal(await data(), state);
      }
      await tab("ink");
      await lit();
      await button("WASD");
      assert.equal(await p.textContent("#hInk"), "Клавиш · 4");
      await tap("KeyA", "right");
      assert.equal(await p.textContent("#hInk"), "Клавиш · 3");
      await click("hUndo");
      assert.equal(await p.textContent("#hInk"), "Клавиш · 4");
      await click("hRedo");
      assert.equal(await p.textContent("#hInk"), "Клавиш · 3");
      await button("Выключить");
      await tap("Space");
      assert(
        await p.evaluate(() =>
          board.keys
            .find((k) => k.code === "Space")
            .ids.every((i) => mutedKeys.has(i)),
        ),
      );
      await button("Кисть");
      await tap("Space");
      assert(await p.evaluate(() => !mutedKeys.size));
      await tab("light");
      await button("Без фона");
      await tab("response");
      await button("Без отклика");
      assert(
        await p.evaluate(
          () =>
            !profile().background &&
            homeInk().pixels.some(Boolean) &&
            !homeTarget().enabled,
        ),
      );
      await tab("themes");
      await p.click("#hLibrary .hArt button");
      assert(
        await p.evaluate(
          () =>
            homeInk().pixels.some(Boolean) &&
            profile().piece &&
            validate(structuredClone(profile())) !== null,
        ),
      );
      await tab("shell");
      await button("Слева");
      await button("Дыхание");
      await button("Сзади");
      await button("Цвет");
      assert.deepEqual(
        await p.evaluate(() => profile().shell.map((z) => z.mode)),
        ["breath", "solid", "layers"],
      );
      await click("hPower");
      await dark();
      await click("hPower");
      await lit();
      const saved = await data();
      await p.reload();
      assert.equal(await data(), saved);
      assert(await p.isVisible("#home"));
      console.log(
        model,
        "idle/press/release, audition, ink, undo, isolation, theme, zones and reload OK",
      );
    }
    await tab("ink");
    await button("Ластик");
    const field = p.locator(".hPick");
    await field.click({ position: { x: 50, y: 35 } });
    assert(await p.evaluate(() => home.pen === "color" && validHex(home.hex)));
    await p.fill("#hDetails input[type=text]", "#1affdd");
    await button("Принять");
    assert.equal(await p.evaluate(() => home.hex), "#1affdd");
    const a = await key("KeyZ"),
      b = await key("KeyM");
    const before = await data();
    await p.mouse.move(a.x, a.y);
    await p.mouse.down();
    await p.mouse.move(b.x, b.y);
    await p.mouse.up();
    assert(
      await p.evaluate(() =>
        board.keys
          .filter((k) => /^Key[ZXCVBNM]$/.test(k.code))
          .every((k) => k.ids.every((i) => homeInk().pixels[i])),
      ),
    );
    await p.keyboard.press("Control+z");
    assert.equal(await data(), before);
    await click("hPro");
    assert(await p.isVisible("#toHome"));
    await click("toHome");
    assert.equal(await data(), before);
    await click("hTrial");
    await click("trialHome");
    assert(await p.isVisible("#home"));
    await click("hUSB");
    await button("Отмена");
    assert.equal(await data(), before);
    await tab("light");
    await p.fill("#hLibrary input", "ртуть");
    await effect(57);
    assert.equal(await p.textContent("#hLight"), "Ртуть");
    await p.fill("#hLibrary input", "");
    await effect(9);
    assert.equal(await p.textContent("#hLight"), "Статика");
    await tab("layers");
    await p
      .locator("#hLibrary button")
      .filter({ hasText: "Удалить" })
      .first()
      .click();
    await click("hUndo");
    await click("hBlank");
    await tab("response");
    await effect(4);
    await tab("ink");
    await button("WASD");
    await tab("themes");
    await button("Рисунки");
    await p.click("#hLibrary .hArt button");
    await tab("light");
    await button("Без фона");
    await tab("response");
    assert(
      await p.evaluate(() => !!homeTarget() && homeInk().pixels.some(Boolean)),
    );
    await click("hBlank");
    await tab("response");
    await effect(2);
    await click("hRoute");
    await button("Пробел");
    await p.click('[data-route="target"]');
    await button("WASD");
    await tap("KeyF");
    assert.equal(await p.locator("#board .routed").count(), 5);
    await click("hUndo");
    assert.equal(await p.locator("#board .routed").count(), 4);
    await p.keyboard.press("Escape");
    assert(await p.isVisible("#hLibrary .hGrid"));
    await p.reload();
    await p.evaluate(() => {
      window.frame22 = null;
      link = { running: true, draw: (data) => (window.frame22 = data) };
    });
    await dark();
    await p.keyboard.press("a");
    await p.waitForTimeout(120);
    await dark();
    await p.keyboard.press("Space");
    await lit();
    assert.deepEqual(
      await p.evaluate(() =>
        board.keys
          .filter((k) => k.ids.some((i) => window.frame22[i].some(Boolean)))
          .map((k) => k.code)
          .sort(),
      ),
      ["KeyA", "KeyD", "KeyS", "KeyW"],
    );
    console.log(
      "Inline Space-to-WASD routing, undo, reload and output frames OK",
    );
    assert.deepEqual(errors, []);
    console.log("Fast brush stroke, one-step undo and Pro round trip OK");
  } finally {
    await browser.close();
  }
})();
