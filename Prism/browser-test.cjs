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
      await p.getByText("Статика", { exact: true }).last().click();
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
      assert.equal(await p.locator("#react option").count(), 16);
      await p.click("#clear");
      await p.waitForFunction(
        () =>
          document.querySelectorAll(".off").length ===
          document.querySelectorAll(".led").length,
      );
      assert.equal(await p.getAttribute("#brush", "aria-pressed"), "true");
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
        p.evaluate(() => profile().paint.filter(Boolean).length);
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
      await p.getByText("Плазма", { exact: true }).click();
      await p.selectOption("#react", "12");
      await p.selectOption("#blend", "screen");
      await lamp(8).click();
      assert(
        await p.evaluate(
          () =>
            profile().paint[8].fx === 13 &&
            profile().paint[8].react === 12 &&
            profile().paint[5].fx === 9,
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
          () => profile().paint[8].blend === "screen" && !profile().background,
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
        delete data.paint;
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
            profile().background && profile().paint.every((s) => s === null),
        ),
      );
      await p.click("#connect");
      await p.waitForSelector("#status.live");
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
    for (const width of [1440, 1024, 768, 390]) {
      await p.setViewportSize({ width, height: 900 });
      const actual = await p.evaluate(() => document.body.scrollWidth);
      assert.equal(actual, width);
      console.log(width, actual);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
