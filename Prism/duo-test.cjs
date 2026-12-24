const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    p.on("pageerror", (err) => {
      errors.push(err);
      console.error(err);
    });
    p.setDefaultTimeout(7500);
    p.on("dialog", (dialog) => dialog.accept());
    await p.addInitScript(() => {
      window.hid = new EventTarget();
      window.devices = [];
      hid.requestDevice = async () => {
        const device = Object.assign(new EventTarget(), {
          productName: devices.length ? "CENTAURI80 EV" : "MADE68 V2",
          vendorId: 0x3854,
          productId: devices.length ? 0x040a : 0x040f,
          collections: [
            {
              usagePage: 0xff60,
              usage: 97,
              outputReports: [
                { reportId: 0, items: [{ reportSize: 8, reportCount: 64 }] },
              ],
            },
          ],
          out: [],
          async open() {
            this.opened = true;
          },
          async close() {
            this.opened = false;
          },
          async sendReport(id, buf) {
            this.out.push([...buf]);
            const event = new Event("inputreport");
            event.data = new DataView(
              window.packet(buf[1] & 127, [0, 0, 0, 0]).buffer,
            );
            this.dispatchEvent(event);
          },
        });
        devices.push(device);
        return [device];
      };
      Object.defineProperty(navigator, "hid", { value: hid });
    });
    await p.route("http://localhost:3000/", (route) =>
      route.fulfill({
        path: __dirname + "/Prism.html",
        contentType: "text/html",
      }),
    );
    await p.goto("http://localhost:3000/");
    await p.click("#hTrial");
    await p.click("#trialExit");
    const click = (id) => p.click("#" + id);
    await p.selectOption("#model", "79");
    await click("blank");
    await p.evaluate(() => {
      profile().offKeys = [1];
      [profile().map[0], profile().map[3]] = [3, 0];
      refresh();
    });
    await p.selectOption("#model", "68");
    await click("blank");
    await p.evaluate(() =>
      edit({
        fx: 9,
        react: 0,
        colors: ["#ff0000", "#00ff00", "#0000ff"],
        angle: 0,
        level: 100,
      }),
    );
    await click("ramp");
    assert(
      await p.evaluate(
        () =>
          new Set(
            activeLayer()
              .pixels.filter(Boolean)
              .map((s) => s.colors[0]),
          ).size > 10,
      ),
    );
    await click("undo");
    await click("newLayer");
    await click("reactionTab");
    await p.locator("#reactGrid button").nth(35).click();
    assert(
      await p.evaluate(() =>
        activeLayer().pixels.every(
          (s) => s.only && s.react === 36 && s.blend === "screen",
        ),
      ),
    );
    await p.locator("#stack .padlock").first().click();
    assert(await p.isDisabled("#deleteLayer"));
    await p.locator("#stack .padlock").first().click();
    await p
      .locator("#stack .eye")
      .first()
      .click({ modifiers: ["Shift"] });
    assert(await p.evaluate(() => solo() === activeLayer()));
    await click("deleteLayer");
    await click("motionTab");
    await click("routeOpen");
    await click("snake");
    const ids = await p.evaluate(() => route.slice());
    await click("flipRoute");
    await click("shiftRoute");
    assert.equal(await p.evaluate(() => route[0]), ids.at(-2));
    await click("reflectRoute");
    await click("showOrder");
    assert(await p.locator('#routeBoard [data-order="1"]').count());
    await click("routeClose");
    await click("connect");
    await p.waitForSelector("#status.live");
    await click("studioOpen");
    await p.click("#duet summary");
    await p.selectOption("#targetModel", "79");
    await click("pair");
    await p.waitForFunction(
      () =>
        pairLink?.running && devices[1].out.some((b) => b[1] === 134 && b[8]),
    );
    assert(
      await p.evaluate(
        () => pairMap[3] === 0 && pairMap[1] === -1 && pairMap.length === 79,
      ),
    );
    await p.keyboard.press("Escape");
    await click("lighting");
    await p.waitForFunction(() =>
      devices.every(
        (d) =>
          d.out.at(-1)?.[1] === 134 &&
          d.out.slice(-5).every((b) => b.slice(13).every((n) => !n)),
      ),
    );
    await p.evaluate(() => {
      const e = new Event("disconnect");
      e.device = devices[1];
      hid.dispatchEvent(e);
    });
    await p.waitForFunction(() => !pairLink && !devices[1].opened);
    assert(
      await p.evaluate(() => link.running && devices[1].out.at(-1)[1] === 133),
    );
    await click("connect");
    await p.waitForSelector("#model:enabled");
    assert(
      await p.evaluate(async () => {
        const frames = [];
        let release;
        const first = new Promise((r) => (release = r));
        const sink = new RGBLink(
          {
            async sendReport(_, bytes) {
              frames.push(bytes[13]);
              await first;
            },
          },
          "68",
          (err) => {
            throw err;
          },
        );
        sink.running = true;
        for (let i = 0; i < 20; i++) sink.draw([[i, 0, 0]]);
        release();
        await sink.pending;
        await sink.pending;
        sink.draw([[19, 0, 0]]);
        return String(frames) === "0,19";
      }),
    );
    for (const theme of ["graphite", "titanium", "ivory"]) {
      const bad = await p.evaluate((t) => {
        document.body.dataset.finish = t;
        return Array.from(
          document.querySelectorAll(
            "header .line,.work,.top,.stage,.desk,.paintbar,.strip,#effects,#effects button",
          ),
        )
          .filter(
            (el) =>
              el.scrollWidth > el.clientWidth + 1 ||
              el.scrollHeight > el.clientHeight + 1,
          )
          .map((el) => el.id || el.className);
      }, theme);
      assert.deepEqual(bad, [], theme + " " + JSON.stringify(bad));
    }
    assert.deepEqual(errors, []);
    console.log(
      "Duet, calibration, blackout, independent disconnect, slow HID, static frames, gradient, routes and themes OK",
    );
  } finally {
    await browser.close();
  }
})();
