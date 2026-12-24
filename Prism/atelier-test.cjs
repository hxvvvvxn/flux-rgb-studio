const { chromium } = require("playwright");
const assert = require("node:assert/strict");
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
    const click = (id) => p.click("#" + id),
      led = (i) => p.locator('#board .led[data-id="' + i + '"]');
    const effect = (id, react = false) =>
      p.locator(
        (react ? "#reactGrid" : "#effects") +
          ' button[data-effect="' +
          id +
          '"]',
      );
    const layout = async (w, h) => {
      await p.setViewportSize({ width: w, height: h });
      const issues = await p.evaluate(() => {
        const bad = [];
        const elements = [
          ...document.querySelectorAll(
            "body,.desk,.stage,.strip,#groups,.top,.paintbar,.fx>.line,#zoneTabs,#casePanel,.caseCard,#shelf,#selectionBar,#shelf button,#shelf button span,#inkMenu:popover-open",
          ),
        ];
        for (const el of elements) {
          if (!el.getClientRects().length) continue;
          if (
            el.scrollWidth > el.clientWidth + 1 ||
            (el.matches("#shelf button,#shelf button span") &&
              el.scrollHeight > el.clientHeight + 1)
          )
            bad.push([
              el.id || el.className || el.textContent,
              el.clientWidth,
              el.scrollWidth,
              el.clientHeight,
              el.scrollHeight,
            ]);
        }
        const boxes = [
          ...document.querySelectorAll(
            "#board .key,#board .trim,#board>.caseDot",
          ),
        ].map((el) => el.getBoundingClientRect());
        for (let i = 0; i < boxes.length; i++) {
          const a = boxes[i];
          if (
            boxes
              .slice(i + 1)
              .some(
                (b) =>
                  Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1,
              )
          )
            bad.push("overlap " + i);
        }
        return bad;
      });
      if (issues.length) console.log(w, issues.slice(0, 8));
      return issues;
    };
    await p.goto("http://localhost:3000/");
    await p.click("#hTrial");
    await p.evaluate(() => {
      link = { running: true, draw: (data) => (window.usbFrame = data) };
    });
    await p.hover('#trialChoices [data-mode="38"]');
    await p.waitForFunction(
      () => trial.hover && document.querySelector("#trialBoard .lit"),
    );
    assert(
      await p.evaluate(
        () =>
          trial.id === 1 && usbFrame.every((rgb) => rgb.every((c) => c === 0)),
      ),
    );
    await p.mouse.move(2, 2);
    await p.waitForFunction(
      () => !trial.hover && !document.querySelector("#trialBoard .lit"),
    );
    await p.evaluate(() => {
      link = null;
    });
    for (const id of [37, 38, 39, 40]) {
      await p.click('#trialChoices [data-mode="' + id + '"]');
      await click("trialDemo");
      await p.waitForFunction(
        () => document.querySelectorAll("#trialBoard .lit").length > 1,
      );
      await click("trialBlack");
      await p.waitForFunction(
        () => !document.querySelector("#trialBoard .lit"),
      );
    }
    await click("trialExit");
    await click("blank");
    await p.fill("#filterFX", "ртуть");
    assert.equal(await p.locator("#shelf button:visible").count(), 1);
    await effect(57).dragTo(led(3));
    assert(
      await p.evaluate(
        () =>
          activeLayer().pixels.filter(Boolean).length === 1 &&
          activeLayer().pixels[3].fx === 57,
      ),
    );
    await click("undo");
    assert(await p.evaluate(() => !profile().stack.length));
    await p.getByText("WASD", { exact: true }).click();
    await click("pickSelection");
    await p.locator("#inks button").nth(1).click();
    assert(
      await p.evaluate(
        () =>
          activeLayer().pixels.filter((s) => s?.colors[0] === "#ff6447")
            .length === 4,
      ),
    );
    const w = await p.evaluate(
      () => board.keys.find((k) => k.code === "KeyW").ids[0],
    );
    await led(w).click();
    await click("splitInk");
    assert(
      await p.evaluate(
        () =>
          profile().stack[0].pixels.filter(Boolean).length === 3 &&
          activeLayer().pixels.filter(Boolean).length === 1,
      ),
    );
    await click("eraseInk");
    assert(await p.evaluate(() => !activeLayer().pixels.some(Boolean)));
    await click("undo");
    await p.locator(".picked .padlock").click();
    assert(await p.isDisabled("#splitInk"));
    await effect(57).dragTo(led(w));
    assert(
      await p.evaluate(
        () => activeLayer().pixels.filter((s) => s?.fx === 9).length === 1,
      ),
    );
    await p.locator(".picked .padlock").click();
    await p.getByText("WASD", { exact: true }).click();
    await effect(57).dragTo(led(w));
    assert(
      await p.evaluate(
        () => activeLayer().pixels.filter((s) => s?.fx === 57).length === 4,
      ),
    );
    await click("reactionTab");
    await effect(39, true).dragTo(p.locator("#newLayer"));
    assert(
      await p.evaluate(
        () =>
          profile().stack.length === 3 &&
          activeLayer().pixels.filter((s) => s?.react === 39 && s.only)
            .length === 4,
      ),
    );
    await p.reload();
    assert(
      await p.evaluate(
        () =>
          profile().stack.length === 3 &&
          activeLayer().pixels.filter((s) => s?.react === 39 && s.only)
            .length === 4,
      ),
    );
    console.log(
      "New demos, drop, ink palette, split layer, locks, undo and reload OK",
    );
    const bad = [];
    for (const m of ["68", "79", "81"]) {
      await p.selectOption("#model", m);
      await click("blank");
      await led(2).click();
      if (m !== "68") {
        await p.click('#groups [data-case-tab="1"]');
        assert(
          (await p.isVisible("#case-mode-1")) &&
            (await p.isHidden("#case-mode-0")),
        );
        await p.selectOption("#case-mode-1", "silver");
        await p.waitForFunction(() =>
          caseDots.some(
            (d) => d.l.zone === "Панель" && d.dot.rgb !== "rgb(0,0,0)",
          ),
        );
        assert(
          await p.evaluate(
            () =>
              profile().map.length === Number(model) && !compiled.some(Boolean),
          ),
        );
        await p.click('#zoneTabs [data-case-tab="2"]');
        await p.selectOption("#case-mode-2", "ice");
        assert(
          await p.evaluate(
            () => caseStyles[2].fx === 58 && caseStyles[1].fx === 57,
          ),
        );
      }
      for (const size of [
        [1920, 1080],
        [1366, 768],
        [1280, 720],
        [1181, 768],
        [1024, 680],
        [800, 600],
      ])
        bad.push(...(await layout(...size)));
      await p.setViewportSize({ width: 1366, height: 768 });
      await click("pickSelection");
      await p.fill("#customInk", "#0183f4");
      await click("copyToBrush");
      await led(9).click();
      assert(
        await p.evaluate(() => activeLayer().pixels[9].colors[0] === "#0183f4"),
      );
    }
    assert.deepEqual(bad.slice(0, 10), []);
    assert.deepEqual(errors, []);
    console.log(
      "Independent case zones, physical geometry, custom brush and editor sizes OK",
    );
  } finally {
    await browser.close();
  }
})();
