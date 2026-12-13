import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("review", { recursive: true });
const url = "http://127.0.0.1:" + (process.env.PORT || 5187) + "/#positions";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto(url, { waitUntil: "networkidle" });
  const stage = page.locator(".coinStudio canvas.ready");
  await stage.waitFor({ timeout: 12000 });
  const first = await stage.screenshot();
  await page.waitForTimeout(500);
  assert.notDeepEqual(first, await stage.screenshot());
  await page.screenshot({ path: "review/positions-long.png" });
  await page
    .locator(".chapters button")
    .nth(1)
    .locator("i span")
    .waitFor({ timeout: 18000 });
  await page.waitForTimeout(1350);
  await page.screenshot({ path: "review/positions-buy.png" });
  await page.getByLabel("Pause example").click();
  await page.waitForTimeout(300);
  const paused = await stage.screenshot();
  await page.waitForTimeout(440);
  assert.deepEqual(await stage.screenshot(), paused);
  await page.getByLabel("Play example").click();
  await page.getByLabel("Next step").click();
  await page.waitForTimeout(1350);
  await page.screenshot({ path: "review/positions-close.png" });
  assert.equal(await page.locator(".storyMessage b").innerText(), "$130");
  await page.locator(".walkHead button").last().click();
  await page.waitForTimeout(1300);
  await page.screenshot({ path: "review/positions-short.png" });
  assert.equal(await page.locator(".storyMessage b").innerText(), "1 NVDAc");
  await page
    .locator(".storyStage")
    .dispatchEvent("touchstart", {
      touches: [{ clientX: 240, clientY: 120, identifier: 1 }],
    });
  await page
    .locator(".storyStage")
    .dispatchEvent("touchend", {
      changedTouches: [{ clientX: 90, clientY: 130, identifier: 1 }],
    });
  assert.equal(await page.locator(".storyMessage b").innerText(), "$100");
  await page.locator(".walkHead button").first().click();
  await page.setViewportSize({ width: 390, height: 900 });
  await page
    .locator("#positions")
    .evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
  await page.waitForTimeout(1500);
  await page
    .locator("#positions")
    .screenshot({ path: "review/positions-long-mobile.png" });
  await page.close();
  const basic = await browser.newPage({
    viewport: { width: 320, height: 750 },
    reducedMotion: "reduce",
  });
  await basic.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k === "webgl2" ? null : get.call(this, k, ...args);
    };
  });
  await basic.goto(url, { waitUntil: "networkidle" });
  assert.equal(await basic.locator(".playback button").count(), 2);
  for (let i = 0; i < 6; i++) {
    if (i === 3) await basic.locator(".walkHead button").last().click();
    await basic
      .locator(".chapters button")
      .nth(i % 3)
      .click();
    const img = basic.locator(".coinStudio img");
    await img.evaluate((i) => i.decode());
    assert.equal(await img.getAttribute("src"), "/art/trade-" + i + ".webp");
    assert.ok(
      await basic
        .locator(".storyContent")
        .evaluate((e) => e.scrollWidth <= e.clientWidth),
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed 3D motion, autoplay, pause, replay controls, swipe, mobile layout and all six no-WebGL posters.",
  );
} finally {
  await browser.close();
}
