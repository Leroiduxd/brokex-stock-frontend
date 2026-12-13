import { chromium } from "playwright";
import assert from "node:assert/strict";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
await mkdir("review", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const url = "http://127.0.0.1:" + (process.env.PORT || 5187) + "/#mechanics";
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 840 },
    reducedMotion: "no-preference",
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const frames = page.locator(".plates .print");
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForSelector(".plates.playing", { timeout: 12000 });
  assert.equal(await frames.count(), 3);
  for (const width of [1440, 390, 320, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await page
      .locator("#mechanics")
      .evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
    await page.waitForTimeout(700);
    const before = await page.screenshot({
      path: "review/cards-" + width + ".png",
    });
    await page.waitForTimeout(600);
    const after = await page.screenshot();
    for (const el of await frames.all()) {
      const box = await el.boundingBox();
      const crop = {
        left: Math.ceil(box.x),
        top: Math.ceil(box.y),
        width: Math.floor(box.width) - 1,
        height: Math.floor(box.height) - 1,
      };
      const pixels = (buffer) =>
        sharp(buffer).extract(crop).greyscale().raw().toBuffer();
      const a = await pixels(before),
        b = await pixels(after);
      let changed = 0;
      for (let p = 0; p < a.length; p++)
        if (Math.abs(a[p] - b[p]) > 12) changed++;
      assert.ok(changed > a.length * 0.01, "Stationary model at " + width);
      assert.equal(
        await el.evaluate(
          (e) =>
            document
              .elementFromPoint(
                e.getBoundingClientRect().left + 20,
                e.getBoundingClientRect().top + 20,
              )
              ?.closest("a")?.hash,
        ),
        await el.evaluate((e) => e.closest("a").hash),
      );
    }
  }
  await frames.last().hover();
  await page.waitForTimeout(800);
  await page.screenshot({ path: "review/cards-hover.png" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForSelector(".plates:not(.playing)");
  assert.deepEqual(
    await page
      .locator(".print img")
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity)),
    ["1", "1", "1"],
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForSelector(".plates.playing", { timeout: 12000 });
  await frames.nth(1).click();
  await page.waitForURL(/#positions$/);
  const fallback = await browser.newPage();
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (key, ...a) {
      return key === "webgl2" ? null : original.call(this, key, ...a);
    };
  });
  await fallback.goto(url, { waitUntil: "networkidle" });
  await fallback.waitForSelector(".plates:not(.playing)");
  assert.ok(
    await fallback
      .locator(".print img")
      .evaluateAll(
        (els) =>
          els.length === 3 &&
          els.every(
            (img) => img.naturalWidth && getComputedStyle(img).opacity === "1",
          ),
      ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Three animated cards, four layouts, link targets, reduced motion, resume and static fallback passed.",
  );
} finally {
  await browser.close();
}
