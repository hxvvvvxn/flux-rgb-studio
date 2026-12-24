const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage();
    const errors = [];
    p.on("pageerror", (err) => {
      errors.push(err);
      console.error(err);
    });
    await p.addInitScript(() => {
      window.reports = [];
      const hid = new EventTarget();
      hid.requestDevice = async () => {
        const made = document.getElementById("model").value === "68";
        const d = Object.assign(new EventTarget(), {
          productName: made ? "MADE68 V2" : "CENTAURI80 EV",
          vendorId: 0x3854,
          productId: made ? 0x040f : 0x040a,
          collections: [
            {
              usagePage: 0xff60,
              usage: 97,
              outputReports: [
                { reportId: 0, items: [{ reportSize: 8, reportCount: 64 }] },
              ],
            },
          ],
          async open() {
            this.opened = true;
          },
          async close() {
            this.opened = false;
          },
          async sendReport(id, buf) {
            window.reports.push([...buf]);
            const e = new Event("inputreport");
            e.data = new DataView(
              window.packet(buf[1] & 127, [0, 0, 0, 0]).buffer,
            );
            this.dispatchEvent(e);
          },
        });
        return [d];
      };
      Object.defineProperty(navigator, "hid", { value: hid });
    });
    p.on("dialog", (d) => d.accept());
    await p.route("http://localhost:3000/", (route) =>
      route.fulfill({
        path: __dirname + "/Prism.html",
        contentType: "text/html",
      }),
    );
    await p.goto("http://localhost:3000/");
    await p.click("#hTrial");
    await p.click("#trialExit");
    p.setDefaultTimeout(4000);
    for (const [model, keys, n] of [
      ["68", 68, 285],
      ["79", 79, 79],
      ["81", 79, 81],
    ]) {
      await p.selectOption("#model", model);
      assert.equal(await p.locator(".key").count(), keys);
      assert.equal(await p.locator(".led").count(), n);
      await p.getByText("WASD", { exact: true }).click();
      assert.equal(await p.locator(".chosen").count(), 4);
      await p.locator("#effects").getByText("Статика", { exact: true }).click();
      await p.locator("#colors input[type=text]").first().fill("ff0000");
      await p.keyboard.press("Enter");
      await p.waitForTimeout(140);
      assert.equal(
        await p.evaluate(() => document.querySelector(".chosen").rgb),
        "rgb(217,0,0)",
      );
      await p.click("#cal");
      await p.locator(".led").nth(3).click();
      assert.equal(await p.inputValue("#probe"), "1");
      await p.click("#undo");
      await p.click("#cal");
      assert.equal(await p.locator("#library").count(), 0);
      assert.equal(await p.locator("#react option").count(), 41);
      await p.click("#clear");
      await p.waitForFunction(
        () =>
          document.querySelectorAll(".off").length ===
          document.querySelectorAll(".led").length,
      );
      assert.equal(await p.getAttribute("#select", "aria-pressed"), "true");
      await p.click("#brush");
      await p.locator("#swatches button").first().click();
      const lamp = (i) => p.locator('.led[data-id="' + i + '"]');
      await lamp(1).scrollIntoViewIfNeeded();
      const a = await lamp(1).boundingBox(),
        b = await lamp(6).boundingBox();
      await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await p.mouse.down();
      await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await p.mouse.up();
      const painted = () =>
        p.evaluate(() => activeLayer().pixels.filter(Boolean).length);
      assert.equal(await painted(), 6);
      await p.keyboard.press("Control+z");
      assert.equal(await painted(), 0);
      await p.keyboard.press("Control+Shift+z");
      assert.equal(await painted(), 6);
      await lamp(1).click({ button: "right" });
      assert.equal(await painted(), 5);
      await p.click("#erase");
      await lamp(2).click();
      assert.equal(await painted(), 4);
      await p.click("#sample");
      await lamp(5).click();
      assert.equal(await p.getAttribute("#brush", "aria-pressed"), "true");
      await p.locator("#effects").getByText("Плазма", { exact: true }).click();
      await p.selectOption("#react", "12");
      await p.selectOption("#blend", "screen");
      await lamp(8).click();
      assert(
        await p.evaluate(
          () =>
            activeLayer().pixels[8].fx === 13 &&
            activeLayer().pixels[8].react === 12 &&
            activeLayer().pixels[5].fx === 9,
        ),
      );
      await p.click("#base");
      await p.locator("#swatches button").nth(6).click();
      assert(
        await p.evaluate(
          () => profile().settings[0].fx === 9 && compiled[8].under?.fx === 9,
        ),
      );
      await p.click("#background");
      assert(
        await p.evaluate(
          () => !compiled[0] && compiled[8].fx === 13 && !compiled[8].under,
        ),
      );
      await p.getByText("WASD", { exact: true }).click();
      await p.click("#fill");
      await p.selectOption("#react", "6");
      await p.check("#only");
      await p.waitForFunction(() =>
        Array.from(document.querySelectorAll(".chosen")).every(
          (el) => el.rgb === "rgb(0,0,0)",
        ),
      );
      await p.keyboard.press("w");
      await p.waitForFunction(() =>
        Array.from(document.querySelectorAll(".chosen")).some(
          (el) => el.rgb !== "rgb(0,0,0)",
        ),
      );
      await p.reload();
      assert.equal(await painted(), 9);
      assert(
        await p.evaluate(
          () =>
            activeLayer().pixels[8].blend === "screen" && !profile().background,
        ),
      );
      await p.selectOption("#preset", "Ледяное кольцо");
      await p.click("#routeOpen");
      assert(
        await p.evaluate(
          () => route.length === selected.size && pathMode === 2,
        ),
      );
      await p.check("#pathMix");
      await p.click("#spiralPath");
      await p.click("#columnsPath");
      await p.waitForTimeout(100);
      await p.click("#pathApply");
      await p.reload();
      assert(
        await p.evaluate(
          () =>
            profile().piece === "Ледяное кольцо" &&
            activeLayer().pixels.filter(Boolean).length ===
              board.keys.flatMap((k) => k.ids).length,
        ),
      );
      await p.selectOption("#preset", "Пульс");
      assert((await painted()) > 10);
      await p.selectOption("#preset", "Полярная буря");
      assert.equal(await painted(), 0);
      await p.click("#undo");
      assert((await painted()) > 10);
      await p.click("#redo");
      assert.equal(await painted(), 0);
      const legacy = await p.evaluate(() => {
        const data = structuredClone(profile());
        delete data.stack;
        delete data.active;
        delete data.master;
        delete data.disabled;
        delete data.background;
        data.name = "Legacy";
        return JSON.stringify({ model, profile: data });
      });
      await p.setInputFiles("#upload", {
        name: "old.json",
        mimeType: "application/json",
        buffer: Buffer.from(legacy),
      });
      await p.waitForFunction(() => profile().name === "Legacy");
      assert(
        await p.evaluate(
          () =>
            profile().background &&
            activeLayer().pixels.every((s) => s === null),
        ),
      );
      await p.click("#connect");
      await p.waitForSelector("#status.live");
      await p.waitForFunction(() => link.stats.frames > 0);
      assert(
        await p.evaluate(
          () =>
            link.stats.confirmed === 2 &&
            link.stats.reports >= Math.ceil(all.length / 17),
        ),
      );
      await p.waitForTimeout(220);
      await p.click("#connect");
      await p.waitForSelector("#model:enabled");
      const packets = await p.evaluate(() => window.reports.splice(0));
      assert.deepEqual(
        packets.slice(0, 2).map((b) => b[1]),
        [133, 131],
      );
      assert.equal(packets.at(-1)[8], 0);
      assert.equal(
        packets.find((b) => b[1] === 134 && b[8] === 1)[11] +
          256 * packets.find((b) => b[1] === 134 && b[8] === 1)[12] +
          packets.find((b) => b[1] === 134 && b[8] === 1)[9],
        n,
      );
      console.log(model, n, "LED OK");
    }
    await p.selectOption("#model", "68");
    await p.click("#clear");
    await p.click("#select");
    await p.getByText("WASD", { exact: true }).click();
    await p.locator("#swatches button").first().click();
    await p.click("#newLayer");
    await p.locator("#swatches button").nth(6).click();
    assert.equal(await p.locator("#stack .layerRow").count(), 2);
    const w = await p.evaluate(
      () => board.keys.find((k) => k.code === "KeyW").ids[0],
    );
    const rgb = () => p.evaluate((i) => renderPixel(compiled[i], i), w);
    const top = await rgb();
    assert(top[2] > top[0]);
    await p.locator("#stack .eye").first().click();
    const base = await rgb();
    assert(base[0] > base[2]);
    await p.locator("#stack .eye").first().click();
    await p.click("#lower");
    assert.deepEqual(await rgb(), base);
    await p.click("#raise");
    assert.deepEqual(await rgb(), top);
    await p.selectOption("#blend", "screen");
    assert((await rgb())[0] > top[0]);
    await p.click("#copyLayer");
    assert.equal(await p.locator("#stack .layerRow").count(), 3);
    await p.click("#deleteLayer");
    await p.click("#undo");
    assert.equal(await p.locator("#stack .layerRow").count(), 3);
    await p.click("#redo");
    await p.locator("#zones button").first().click();
    await p.waitForFunction((i) => leds[i].rgb === "rgb(0,0,0)", w);
    await p.click("#undo");
    await p.waitForFunction((i) => leds[i].rgb !== "rgb(0,0,0)", w);
    await p.locator("#master").press("Home");
    await p.waitForFunction((i) => leds[i].rgb === "rgb(0,0,0)", w);
    await p.locator("#master").press("End");
    await p.click("#renderMode");
    assert(await p.locator("#board:not(.solid)").count());
    await p.locator("#sv").click({ position: { x: 50, y: 42 } });
    await p.locator("#hue").press("Home");
    await p.locator("#channels input").first().fill("183");
    await p.keyboard.press("Enter");
    assert.equal(
      await p.evaluate(() => config().colors[0].slice(0, 3)),
      "b7".padStart(3, "#"),
    );
    assert((await p.locator("#recent button").count()) > 0);
    await p.locator("#effects button").nth(50).click();
    await p.click("#reverse");
    await p.locator("#directions button").nth(2).click();
    assert(
      await p.evaluate(
        () => config().fx === 56 && config().angle === 90 && config().reverse,
      ),
    );
    await p.reload();
    assert.equal(await p.locator("#stack .layerRow").count(), 2);
    assert(await p.evaluate((i) => activeLayer().pixels[i].fx === 56, w));
    const v3 = await p.evaluate(() => {
      const old = structuredClone(profile());
      old.name = "0.3";
      old.paint = old.stack[0].pixels;
      delete old.stack;
      return JSON.stringify({ model, profile: old });
    });
    await p.setInputFiles("#upload", {
      name: "v3.json",
      mimeType: "application/json",
      buffer: Buffer.from(v3),
    });
    await p.waitForFunction(() => profile().name === "0.3");
    assert.equal(
      await p.evaluate(() => activeLayer().pixels.filter(Boolean).length),
      4,
    );
    console.log("Layers, visibility, controls, persistence and v0.3 import OK");
    assert.equal(await p.locator("#quick button").count(), 5);
    await p.keyboard.press("Alt+2");
    assert.equal(await p.evaluate(() => profile().name), "Арена");
    assert.equal(await p.locator("#stack .layerRow").count(), 2);
    for (const n of [2, 3, 4]) await p.locator("#quick button").nth(n).click();
    await p.click("#pin");
    await p.locator("#bindRows button").nth(2).click();
    await p.keyboard.press("Alt+1");
    await p.reload();
    await p.keyboard.press("Alt+3");
    assert.equal(await p.evaluate(() => profile().name), "Полночь");
    await p.click("#clear");
    await p.click("#select");
    await p.click("#swatches button");
    const saved = await p.evaluate(() => JSON.stringify(profile()));
    await p.waitForFunction(
      () =>
        leds[10].rgb === "rgb(" + renderPixel(compiled[10], 10).join(",") + ")",
    );
    const col = await p.evaluate(() => leds[10].rgb);
    await p.locator("#effects button").nth(2).hover();
    await p.waitForFunction((c) => !!preview && leds[10].rgb !== c, col);
    assert.equal(await p.evaluate(() => JSON.stringify(profile())), saved);
    await p.locator("#motionTab").hover();
    await p.waitForFunction((c) => !preview && leds[10].rgb === c, col);
    await p.locator("#effects button").nth(3).click();
    await p.click("#origin");
    await p.locator('.led[data-id="19"]').click();
    assert(
      await p.evaluate(
        () =>
          config().center[0] === board.lamps[19].x &&
          selected.size === all.length,
      ),
    );
    await p.click("#centerReset");
    assert(await p.evaluate(() => config().center === null));
    await p.click("#reactionTab");
    assert.equal(await p.locator("#reactGrid button").count(), 40);
    await p.locator("#reactGrid button").nth(1).click();
    await p.selectOption("#trigger", "release");
    await p.check("#only");
    await p.locator("#decay").press("End");
    assert(await p.evaluate(() => config().decay === 200));
    await p.click("#play");
    await p.keyboard.down("w");
    await p.keyboard.down("a");
    assert.equal(await p.locator(".pressed").count(), 2);
    await p.waitForTimeout(100);
    assert.equal(
      await p.evaluate(() => document.querySelector(".pressed").rgb),
      "rgb(0,0,0)",
    );
    await p.keyboard.up("w");
    await p.waitForFunction(
      () =>
        leds[board.keys.find((k) => k.code === "KeyW").ids[0]].rgb !==
        "rgb(0,0,0)",
    );
    await p.keyboard.up("a");
    assert.equal(await p.locator(".checked").count(), 2);
    await p.click("#restart");
    assert.equal(await p.locator(".checked").count(), 0);
    await p.click("#play");
    await p.click("#focusMode");
    assert.equal(await p.locator(".panels").isVisible(), false);
    await p.keyboard.press("Escape");
    assert.equal(await p.locator(".panels").isVisible(), true);
    await p.reload();
    assert.equal(await p.inputValue("#trigger"), "release");
    await p.click("#reactionTab");
    await p.click("#responseLayer");
    assert(
      await p.evaluate(
        () =>
          profile().stack.length === 2 &&
          activeLayer().pixels.every((s) => s.only && s.blend === "screen"),
      ),
    );
    await p.click("#undo");
    assert.equal(await p.locator("#stack .layerRow").count(), 1);
    console.log(
      "Quick profiles, hover, key tester, focus, centre and triggers OK",
    );
    await p.click("#clear");
    await p.click("#routeOpen");
    await p.click("#snake");
    assert(
      await p.evaluate(
        () => route.length === board.keys.flatMap((k) => k.ids).length,
      ),
    );
    await p.click("#clearPath");
    assert(await p.isDisabled("#pathNew"));
    const xy = async (id) => {
      const box = await p
        .locator('#routeBoard .led[data-id="' + id + '"]')
        .boundingBox();
      return [box.x + box.width / 2, box.y + box.height / 2];
    };
    await p.mouse.move(...(await xy(2)));
    await p.mouse.down();
    await p.mouse.move(...(await xy(8)));
    await p.mouse.up();
    assert.deepEqual(await p.evaluate(() => route), [2, 3, 4, 5, 6, 7, 8]);
    await p.keyboard.press("Control+z");
    assert(await p.isDisabled("#pathNew"));
    await p.click("#borderPath");
    await p.locator("#routeModes button").nth(1).click();
    await p.check("#pathReverse");
    await p.click("#pathNew");
    await p.waitForFunction(() => !document.querySelector("#routeBoard"));
    assert(
      await p.evaluate(
        () =>
          profile().stack.length === 1 &&
          activeLayer()
            .pixels.filter(Boolean)
            .every((s) => s.fx === 31 && s.reverse),
      ),
    );
    await p.click("#undo");
    assert.equal(await p.locator("#stack .layerRow").count(), 0);
    await p.click("#redo");
    await p.reload();
    const before = await p.evaluate(() => JSON.stringify(profile()));
    await p.click("#routeOpen");
    await p.click("#clearPath");
    await p.keyboard.press("Escape");
    assert.equal(await p.evaluate(() => JSON.stringify(profile())), before);
    await p.click("#routeOpen");
    await p.click("#clearPath");
    await p.locator('#routeBoard .led[data-id="2"]').click();
    await p.locator('#routeBoard .led[data-id="4"]').click();
    await p.click("#pathApply");
    assert(
      await p.evaluate(() => activeLayer().pixels.filter(Boolean).length === 2),
    );
    await p.getByText("WASD", { exact: true }).click();
    await p.click("#swatches button");
    await p.keyboard.press("Control+c");
    assert(await p.isEnabled("#pasteKeys"));
    await p.getByText("Стрелки", { exact: true }).click();
    await p.keyboard.press("Control+v");
    assert(
      await p.evaluate(() =>
        [...selected].every(
          (i) => activeLayer().pixels[i]?.colors[0] === "#ff365e",
        ),
      ),
    );
    await p.click("#mirrorKeys");
    assert(
      await p.evaluate(
        () =>
          selected.size === 4 &&
          [...selected].every(
            (i) => activeLayer().pixels[i]?.colors[0] === "#ff365e",
          ),
      ),
    );
    await p.click("#undo");
    await p.click("#files");
    const waiting = p.waitForEvent("download");
    await p.click("#backup");
    const backup = await waiting;
    assert.match(backup.suggestedFilename(), /^Prism-all-/);
    await p.setInputFiles("#backupFile", await backup.path());
    await p.waitForFunction(() => !$("menu").open);
    assert(
      await p.evaluate(() => {
        const data = makeBackup();
        if (Object.keys(data.entries).length < 3 || restoreBackup(data) !== 0)
          return false;
        const extra = structuredClone(data);
        extra.entries[key()].profiles[0].name = "Копия";
        const bad = structuredClone(extra);
        bad.entries["prism.v1.68"].profiles[0].map = [];
        const before = JSON.stringify(localStorage);
        try {
          restoreBackup(bad);
          return false;
        } catch {}
        if (before !== JSON.stringify(localStorage)) return false;
        extra.entries[key()].slots = [0, null, null, null, null];
        if (restoreBackup(extra, true) !== 1) return false;
        load();
        return (
          profiles[slots[0]].name === "Копия" && restoreBackup(extra) === 0
        );
      }),
    );
    assert(
      await p.evaluate(() => {
        const sample = makeBackup();
        for (const [k, v] of Object.entries(sample.entries))
          if (k.startsWith("prism.v1.")) v.profiles[0].name = "Quota test";
        const before = JSON.stringify(localStorage);
        const save = Storage.prototype.setItem;
        let calls = 0;
        Storage.prototype.setItem = function (k, v) {
          if (++calls === 2)
            throw new DOMException("Full", "QuotaExceededError");
          save.call(this, k, v);
        };
        try {
          restoreBackup(sample);
          return false;
        } catch {
          return calls === 3 && before === JSON.stringify(localStorage);
        } finally {
          Storage.prototype.setItem = save;
        }
      }),
    );
    console.log(
      "Routes, selection clipboard, mirror, backup, rollback and pin remapping OK",
    );
    assert(
      await p.evaluate(() => {
        const legacy = key(),
          id = bankStorage(legacy),
          saved = localStorage.getItem(id);
        localStorage.setItem(legacy, saved);
        localStorage.removeItem(id);
        load();
        profile().name = "Новая версия";
        store();
        load();
        if (
          localStorage.getItem(legacy) !== saved ||
          profile().name !== "Новая версия" ||
          makeBackup().entries[legacy].profiles[current].name !== "Новая версия"
        )
          return false;
        const valid = localStorage.getItem(id);
        localStorage.setItem(id, "{");
        load();
        if (localStorage.getItem(id) !== "{" || !storageBlocked) return false;
        localStorage.setItem(id, valid);
        load();
        return !storageBlocked;
      }),
    );
    console.log("Legacy migration and corrupt storage protection OK");
    await p.click("#routeOpen");
    for (const width of [1440, 1280, 1181, 1024, 768, 390]) {
      await p.setViewportSize({ width, height: 900 });
      const actual = await p.evaluate(() => document.body.scrollWidth);
      assert.equal(actual, width);
      const overflow = await p.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            "#routeDialog,#routeModes,.top,.panels,.work,#effects button,#colors,#layers,#swatches",
          ),
        )
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.id || el.className || el.textContent),
      );
      assert.deepEqual(overflow, []);
      console.log(width, "px layout OK");
    }
    await p.keyboard.press("Escape");
    await p.waitForSelector("#routeDialog", { state: "hidden" });
    await p.setViewportSize({ width: 1280, height: 900 });
    await p.selectOption("#model", "79");
    await p.click("#clear");
    await p.click("#catalogOpen");
    assert.equal(await p.locator("#choices button").count(), 9);
    await p.fill("#query", "вихрь");
    await p.locator("#choices button").first().hover();
    await p.waitForFunction(
      () => preview && leds.some((el) => el.rgb !== "rgb(0,0,0)"),
    );
    assert(await p.evaluate(() => compiled.every((c) => !c)));
    await p.click("#choices button");
    await p.reload();
    assert(
      await p.evaluate(
        () => profile().piece === "Радужный вихрь" && compiled[0].fx === 39,
      ),
    );
    await p.click("#clear");
    await p.click("#select");
    await p.click("#swatches button");
    await p.click("#newLayer");
    await p.getByText("WASD", { exact: true }).click();
    await p.click("#darken");
    const onW = () =>
      p.evaluate(() => {
        const i = [...selected][0];
        return renderPixel(compiled[i], i);
      });
    assert.deepEqual(await onW(), [0, 0, 0]);
    await p.selectOption("#layerBlend", "screen");
    assert(await p.isDisabled("#blend"));
    assert((await onW())[0] > 100);
    await p.selectOption("#layerBlend", "");
    assert.deepEqual(await onW(), [0, 0, 0]);
    await p.locator("#layerOpacity").press("Home");
    const under = await onW();
    assert(under[0] > 100);
    await p.locator("#layerOpacity").press("End");
    await p.locator("#opacity").press("Home");
    assert.deepEqual(await onW(), under);
    await p.locator("#opacity").press("End");
    await p.evaluate(() => {
      for (const id of ["layerOpacity", "opacity"]) {
        $(id).value = 50;
        $(id).dispatchEvent(new Event("input"));
        $(id).dispatchEvent(new Event("change"));
      }
    });
    assert.deepEqual(
      await onW(),
      under.map((x) => Math.round(x * 0.75)),
    );
    await p.locator("#stack .eye").first().click();
    await p.locator("#swatches button").nth(6).click();
    assert.deepEqual(await onW(), under);
    await p.click("#newLayer");
    await p.locator("#effects button").nth(3).click();
    assert(
      await p.evaluate(
        () => config().opacity == null && !config().only && !config().react,
      ),
    );
    await p.click("#caseOpen");
    assert.equal(await p.locator(".caseCard").count(), 3);
    await p.selectOption("#case-mode-1", "solid");
    await p.selectOption("#case-mode-0", "off");
    await p.click("#matchSides");
    await p.waitForFunction(() =>
      caseDots.every(
        ({ dot, l }) =>
          dot.rgb === (l.zone === "Панель" ? "rgb(107,115,255)" : "rgb(0,0,0)"),
      ),
    );
    await p.click("#lighting");
    await p.reload();
    await p.waitForFunction(
      () =>
        profile().blackout &&
        leds.every((el) => el.rgb === "rgb(0,0,0)") &&
        caseDots.every(({ dot }) => dot.rgb === "rgb(0,0,0)"),
    );
    await p.click("#lighting");
    const lamps = Array.from({ length: 79 }, (_, i) => ({
      lamp_id: i,
      lamp_purposes: 1,
      x: i % 16,
      y: Math.floor(i / 16),
    }));
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
      [0, 2],
      [2, 1],
      [2, 2],
    ])
      lamps.push({ lamp_id: lamps.length, lamp_purposes: 2, x, y });
    await p.setInputFiles("#cache", {
      name: "fixture.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ lamps })),
    });
    await p.waitForFunction(
      () =>
        !!housing && all.length === 86 && leds[79].rgb === "rgb(107,115,255)",
    );
    assert(
      await p.evaluate(
        () =>
          !caseDots.length &&
          profile().stack[1].opacity === 50 &&
          profile().shell[2].mode === "off",
      ),
    );
    await p.click("#connect");
    await p.waitForSelector("#status.live");
    await p.waitForFunction(() =>
      reports.some((b) => b[1] === 134 && b[8] === 1),
    );
    const usb = await p.evaluate(() => window.reports.splice(0));
    assert.equal(usb.find((b) => b[1] === 131)[8], 7);
    const payload = usb
      .filter((b) => b[1] === 134)
      .flatMap((b) => b.slice(13, 13 + b[9] * 3));
    assert.deepEqual(payload.slice(79 * 3, 86 * 3), [
      107,
      115,
      255,
      107,
      115,
      255,
      107,
      115,
      255,
      ...Array(12).fill(0),
    ]);
    await p.click("#lighting");
    await p.click("#cal");
    await p.keyboard.press("a");
    await p.waitForTimeout(125);
    await p.evaluate(() => (window.reports.length = 0));
    await p.waitForFunction(() =>
      reports.some((b) => b[1] === 134 && b[8] === 1),
    );
    assert(
      await p.evaluate(() =>
        reports
          .filter((b) => b[1] === 134)
          .every((b) => b.slice(13).every((v) => v === 0)),
      ),
    );
    await p.click("#connect");
    await p.click("#cal");
    await p.click("#lighting");
    await p.click("#caseOpen");
    await p.click("#catalogOpen");
    for (const width of [1440, 1280, 1024, 768, 390]) {
      await p.setViewportSize({ width, height: 900 });
      const issues = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            "body,#casePanel,.caseCard,#catalog,.deck,aside,.stage,.paintbar,.top,#caseRows,#effects button,.layerOps",
          ),
        ]
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.id || el.className, el.clientWidth, el.scrollWidth]),
      );
      assert.deepEqual(issues, [], width + " pixels " + JSON.stringify(issues));
    }
    console.log(
      "Reel, opacity, hidden edits, real black HID frames, case preview and mapped USB OK",
    );
    assert(
      await p.evaluate(() => {
        const previous = fresh();
        previous.piece = pictures[0].name;
        previous.settings[0] = {
          ...defaults,
          part: "back",
          fx: 9,
          react: 0,
          level: 5,
        };
        const data = JSON.stringify({ profiles: [previous], current: 0 });
        const oldId = key().replace("v1", "v2");
        localStorage.setItem(oldId, data);
        localStorage.removeItem(bankStorage(key()));
        load();
        return (
          profile().settings[0].level === 0 &&
          localStorage.getItem(oldId) === data
        );
      }),
    );
    await p.setViewportSize({ width: 1366, height: 768 });
    await p.selectOption("#model", "68");
    await p.click("#blank");
    await p.reload();
    const black = () =>
      p.waitForFunction(() => leds.every((el) => el.rgb === "rgb(0,0,0)"));
    const liveLed = (id) => p.locator('#board .led[data-id="' + id + '"]');
    await black();
    assert(
      await p.evaluate(
        () =>
          profile().active === -1 &&
          !profile().stack.length &&
          !profile().background,
      ),
    );
    await p.click("#brush");
    await p.locator("#swatches button").first().click();
    await liveLed(4).click();
    await p.waitForFunction(
      () => leds[4].rgb !== "rgb(0,0,0)" && leds[5].rgb === "rgb(0,0,0)",
    );
    assert.equal(await p.locator(".layerRow").count(), 1);
    await p.click("#deleteLayer");
    await black();
    assert.equal(await p.locator(".layerRow").count(), 0);
    await p.click("#undo");
    assert.equal(await p.locator(".layerRow").count(), 1);
    await p.click("#redo");
    await p.click("#firstLayer");
    await p.getByText("WASD", { exact: true }).click();
    await p.locator("#effects button").nth(13).click();
    await p.click("#useLayer");
    await liveLed(5).click();
    assert(
      await p.evaluate(
        () =>
          activeLayer().pixels.filter(Boolean).length === 5 &&
          activeLayer().pixels[5].fx === 13,
      ),
    );
    await liveLed(5).click({ button: "right" });
    await p.getByText("WASD", { exact: true }).click();
    await p.check("#ontoLayer");
    await p.locator("#effects button").nth(1).click();
    assert(
      await p.evaluate(
        () =>
          profile().stack.length === 2 &&
          activeLayer().name === "Волна" &&
          activeLayer().pixels.filter(Boolean).length === 4 &&
          profile()
            .stack[0].pixels.filter(Boolean)
            .every((s) => s.fx === 13),
      ),
    );
    await p.selectOption("#layerBlend", "difference");
    await p.locator(".layerRow").first().dragTo(p.locator(".layerRow").last());
    assert(
      await p.evaluate(
        () => profile().active === 0 && profile().stack[0].name === "Волна",
      ),
    );
    await p.click("#undo");
    assert(
      await p.evaluate(
        () => profile().active === 1 && profile().stack[1].name === "Волна",
      ),
    );
    await p.click("#rename");
    await p.fill("#nameInput", "Пульсация");
    await p.keyboard.press("Enter");
    assert(await p.evaluate(() => activeLayer().name === "Пульсация"));
    await p.uncheck("#ontoLayer");
    await p.click("#muteSelection");
    await black();
    await p.locator("#effects button").last().hover();
    await p.waitForFunction(() => !!preview);
    await black();
    await p.reload();
    assert(
      await p.evaluate(
        () => mutedKeys.size === 4 && activeLayer().blend === "difference",
      ),
    );
    await p.click("#unmute");
    await p.click("#clear");
    await p.click("#select");
    await p.locator("#swatches button").first().click();
    await p.click("#muteKeys");
    await liveLed(1).click();
    await p.waitForFunction(
      () => leds[1].rgb === "rgb(0,0,0)" && leds[2].rgb !== "rgb(0,0,0)",
    );
    await p.click("#connect");
    await p.waitForFunction(() => reports.some((r) => r[1] === 134 && r[8]));
    const emitted = await p.evaluate(() => reports.find((r) => r[1] === 134));
    assert.deepEqual(emitted.slice(16, 19), [0, 0, 0]);
    assert(emitted[19] > 0);
    await p.click("#connect");
    await liveLed(1).click();
    assert(await p.evaluate(() => mutedKeys.size === 0));
    await p.click("#select");
    await p.keyboard.press("Control+k");
    await p.fill("#lookup", "Комета");
    await p.keyboard.press("Alt+Enter");
    assert(
      await p.evaluate(
        () => activeLayer().name === "Комета" && profile().stack.length === 2,
      ),
    );
    await p.click("#lighting");
    await black();
    await p.reload();
    await black();
    await p.click("#lighting");
    await p.waitForFunction(() => leds.some((el) => el.rgb !== "rgb(0,0,0)"));
    for (const [width, height] of [
      [1280, 720],
      [1366, 768],
      [1536, 864],
      [1920, 1080],
    ]) {
      await p.setViewportSize({ width, height });
      const bad = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            "body,.desk,.stage,.top,.strip,.paintbar,.helper,#effects,#effects button",
          ),
        ]
          .filter(
            (el) =>
              el.scrollWidth > el.clientWidth + 1 ||
              el.scrollHeight > el.clientHeight + 1,
          )
          .map((el) => el.id || el.className || el.textContent),
      );
      assert.deepEqual(bad, [], width + "px " + JSON.stringify(bad));
    }
    console.log(
      "Blank canvas, last-layer deletion, lamp isolation, layer brush, drag and drop, search, power and desktop sizes OK",
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
