import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
await mkdir("review", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.setDefaultTimeout(5000);
  await page.goto("http://127.0.0.1:" + (process.env.PORT || 5187), {
    waitUntil: "networkidle",
  });
  const hero = page.locator(".hero");
  const frame = page.locator(".harbor");
  const snapshot = () => frame.evaluate((c) => c.toDataURL());
  for (const width of [1440, 390, 700, 768, 320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction((phone) => {
      const img = document.querySelector(".panorama");
      return img.complete && (img.naturalWidth === 1024) === phone;
    }, width <= 700);
    await page.waitForTimeout(300);
    const first = await hero.screenshot();
    await page.waitForTimeout(500);
    const second = await hero.screenshot({
      path: "review/harbor" + width + ".png",
    });
    const cut = async (buffer, top, height) =>
      sharp(buffer).extract({ left: 0, top, width, height }).raw().toBuffer();
    const h = (await sharp(first).metadata()).height;
    // Check motion in two separate bands. Avoid the folding headline.
    const regions =
      width > 700
        ? [
            [0, Math.round(h * 0.16)],
            [h - 32, 32],
          ]
        : [
            [h - Math.round(width * 0.53), Math.round(width * 0.12)],
            [h - 36, 36],
          ];
    for (const [y, height] of regions) {
      const a = await cut(first, y, height);
      const b = await cut(second, y, height);
      assert.ok(
        a.some((v, i) => Math.abs(v - b[i]) > 35),
        "Missing movement at " + width + " × " + y,
      );
    }
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
  }
  await page.evaluate(() => scrollBy({ top: 1500, behavior: "instant" }));
  await page.waitForTimeout(280);
  const hidden = await snapshot();
  await page.waitForTimeout(250);
  assert.ok(
    hidden === (await snapshot()),
    "Harbor still drawing below the fold",
  );
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(250);
  assert.ok(hidden !== (await snapshot()), "Playback did not resume");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForSelector("html.still");
  const frozen = await hero.screenshot();
  await page.waitForTimeout(250);
  assert.ok(
    frozen.equals(await hero.screenshot()),
    "Motion preference ignored",
  );
  await page.getByRole("button", { name: "Play motion" }).click();
  await page.waitForSelector("html:not(.still)");
  await page.getByRole("button", { name: "Pause motion" }).click();
  await page.waitForSelector("html.still");
  assert.deepEqual(errors, []);
  console.log(
    "Harbor motion, source changes, offscreen pause, reduced motion and footer controls passed.",
  );
} finally {
  await browser.close();
}
