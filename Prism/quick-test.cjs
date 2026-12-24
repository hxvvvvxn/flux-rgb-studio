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
    p.on("pageerror", (err) => {
      errors.push(err);
      console.error(err);
    });
    p.setDefaultTimeout(7500);
    await p.addInitScript(() => {
      const device = Object.assign(new EventTarget(), {
        productName: "MADE68 V2",
        vendorId: 0x3854,
        productId: 0x040f,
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
          const event = new Event("inputreport");
          event.data = new DataView(
            window.packet(buf[1] & 127, [0, 0, 0, 0]).buffer,
          );
          this.dispatchEvent(event);
        },
      });
      const hid = new EventTarget();
      hid.requestDevice = async () => [device];
      Object.defineProperty(navigator, "hid", { value: hid });
    });
    await p.route("http://localhost:3000/", (r) =>
      r.fulfill({ path: __dirname + "/Prism.html", contentType: "text/html" }),
    );
    await p.goto("http://localhost:3000/");
    await p.click("#hTrial");
    const click = (id) => p.click("#" + id);
    const choose = (id) => p.click('#trialChoices [data-mode="' + id + '"]');
    const black = () =>
      p.waitForFunction(() => !document.querySelector("#trialBoard .lit"));
    await black();
    await click("trialUSB");
    await p.waitForFunction(() => link?.stats.frames > 0);
    assert(await p.isDisabled("#trialModel"));
    assert(
      await p.evaluate(() => link.previous.every((c) => !c.some(Boolean))),
    );
    await p.keyboard.down("g");
    await p.waitForFunction(() => link.previous.some((c) => c.some(Boolean)));
    await p.keyboard.up("g");
    await click("trialUSB");
    await p.waitForFunction(() => !link && !$("trialModel").disabled);
    await p.selectOption("#trialModel", "81");
    assert.equal(await p.locator("#trialBoard button").count(), 79);
    for (const [w, h] of [
      [1920, 1080],
      [1440, 900],
      [1366, 768],
      [1280, 720],
      [1024, 680],
      [800, 600],
    ]) {
      await p.setViewportSize({ width: w, height: h });
      for (const action of ["", "trialSettings", "trialAll"]) {
        if (action) await click(action);
        const bad = await p.evaluate(() =>
          [
            ...document.querySelectorAll(
              "#trial,.trialDeck,.simpleNav>div,.trialPanel,.trialTabs,.trialFooter,#trialOptions,#trialChoices button",
            ),
          ]
            .filter(
              (e) =>
                e.scrollWidth > e.clientWidth + 1 ||
                e.scrollHeight > e.clientHeight + 1,
            )
            .map((e) => [
              e.id || e.className,
              e.scrollWidth - e.clientWidth,
              e.scrollHeight - e.clientHeight,
            ]),
        );
        assert.deepEqual(bad, [], w + " " + action + " " + JSON.stringify(bad));
        assert(
          await p.evaluate(() => {
            const panel = $("trialBoard").getBoundingClientRect();
            const deck = $("trialBoard").parentNode.getBoundingClientRect();
            const controls = [...$("trialBoard").children].map((el) =>
              el.getBoundingClientRect(),
            );
            return (
              panel.top - panel.height * 0.048 >= deck.top - 1 &&
              panel.bottom + panel.height * 0.048 <= deck.bottom + 1 &&
              controls.every((b, i) =>
                controls
                  .slice(i + 1)
                  .every(
                    (other) =>
                      b.right <= other.left + 1 ||
                      b.left >= other.right - 1 ||
                      b.bottom <= other.top + 1 ||
                      b.top >= other.bottom - 1,
                  ),
              )
            );
          }),
          "Keyboard fit " + w + " " + action,
        );
      }
      await click("trialAll");
    }
    await p.setViewportSize({ width: 1366, height: 768 });
    await click("trialAll");
    await p.fill("#trialSearch", "ЧЕРНИЛА");
    assert.equal(await p.locator("#trialChoices [data-mode]").count(), 1);
    await p.keyboard.press("a");
    assert(await p.evaluate(() => trial.events.length === 0));
    await p.fill("#trialSearch", "Чернила");
    await p.click("#trialChoices .trialStar");
    await choose(29);
    await click("trialSettings");
    assert(await p.isHidden("#trialSearch"));
    assert.equal(
      await p
        .locator("#trialChoices [data-mode]")
        .first()
        .getAttribute("data-mode"),
      "29",
    );
    await p.reload();
    assert(await p.isVisible("#trial"));
    assert.equal(
      await p
        .locator("#trialChoices [data-mode]")
        .first()
        .getAttribute("data-mode"),
      "29",
    );
    await click("trialAll");
    await choose(2);
    await click("trialSettings");
    await p.click('[data-hex="#ff6549"]');
    await p.selectOption("#trialBase", "9");
    await p.waitForFunction(
      () => document.querySelectorAll("#trialBoard .lit").length === 81,
    );
    const before = await p.evaluate(() => trial.lamps.map((x) => x.rgb));
    await p.keyboard.press("g");
    await p.waitForFunction(
      (colors) => trial.lamps.some((x, i) => x.rgb !== colors[i]),
      before,
    );
    await p.waitForFunction(
      (colors) => trial.lamps.every((x, i) => x.rgb === colors[i]),
      before,
    );
    await click("trialSave");
    assert(await p.isVisible("#trial"));
    assert(await p.isDisabled("#trialSave"));
    await click("trialExit");
    await p.waitForFunction(() => !$("trial").open);
    await p.reload();
    assert(await p.isHidden("#trial"));
    assert(
      await p.evaluate(
        (colors) =>
          profile().stack.length === 2 &&
          compiled[0].accent === "#ff6549" &&
          compiled[0].under.fx === 9 &&
          leds.every((el, i) => el.rgb === colors[i]),
        before,
      ),
    );
    await click("trialOpen");
    await black();
    assert.equal(await p.inputValue("#trialBase"), "");
    await click("trialMotions");
    await choose(9);
    await click("trialSettings");
    await p.click('[data-hex="#ff6549"]');
    await p.waitForFunction(() => trial.lamps[0].rgb === "rgb(217,86,62)");
    await click("trialAuto");
    await p.waitForFunction(() => trial.lamps[0].rgb !== "rgb(217,86,62)");
    assert.deepEqual(errors, []);
    console.log(
      "Quick start, USB, keyboard switch, compact sizes, search, pins, color, background and save OK",
    );
  } finally {
    await browser.close();
  }
})();
