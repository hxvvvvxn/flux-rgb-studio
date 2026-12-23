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
      await p.click("#artTab");
      await p.click("#cards button");
      assert.equal(await p.textContent("#pickName"), "Пульс");
      assert((await p.locator(".chosen").count()) > 10);
      await p.selectOption("#movement", "17");
      assert(
        await p.evaluate(() =>
          profile().settings.every((s) =>
            s.part === "ink" ? s.fx === 17 : s.fx !== 17,
          ),
        ),
      );
      await p.click("#back");
      await p.selectOption("#movement", "13");
      await p.click("#ink");
      assert.equal(await p.inputValue("#movement"), "17");
      await p.click("#forwardPage");
      await p.click("#cards button");
      await p.click("#undo");
      assert.equal(await p.textContent("#pickName"), "Пульс");
      await p.click("#restore");
      assert.equal(await p.evaluate(() => profile().name), "Основной");
      await p.click("#sceneTab");
      await p.click("#cards button");
      assert.equal(await p.textContent("#pickName"), "Полярная буря");
      assert.equal(await p.locator(".chosen").count(), 0);
      await p.reload();
      assert.equal(await p.textContent("#pickName"), "Полярная буря");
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
      console.log(width, await p.evaluate(() => document.body.scrollWidth));
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
