import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
await mkdir("review", { recursive: true });
import sharp from "sharp";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    reducedMotion: process.env.MOTION === "off" ? "reduce" : "no-preference",
  });
  page.on("pageerror", (err) => console.log("Error", err.message));
  page.on("console", (e) => {
    if (["warning", "error"].includes(e.type()))
      console.log(e.text().slice(0, 200));
  });
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.url(), r.status());
  });
  for (const view of process.argv.slice(2)) {
    const [w, h, ...ids] = view.split(",");
    await page.setViewportSize({ width: +w, height: +h });
    await page.goto("http://127.0.0.1:" + (process.env.PORT || 5186), {
      waitUntil: "networkidle",
    });
    await page.waitForTimeout(800);
    for (const id of ids.length ? ids : ["top"]) {
      await page
        .locator("#" + id)
        .first()
        .evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
      await page.waitForTimeout(id === "top" ? 200 : 1550);
      console.log(
        view,
        id,
        await page.evaluate(() => [
          document.body.scrollWidth,
          document.querySelectorAll("canvas").length,
        ]),
      );
      const shot = await page.screenshot();
      await sharp(shot)
        .resize(Math.min(1340, +w))
        .png()
        .toFile("review/" + id + w + ".png");
    }
  }
} finally {
  await browser.close();
}
