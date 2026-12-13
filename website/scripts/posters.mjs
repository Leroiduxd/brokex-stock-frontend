import { chromium } from "playwright";
import sharp from "sharp";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
    deviceScaleFactor: 2,
  });
  p.setDefaultTimeout(10000);
  await p.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, options) {
      return original.call(
        this,
        kind,
        kind === "webgl2"
          ? { ...options, preserveDrawingBuffer: true }
          : options,
      );
    };
  });
  p.on("pageerror", (e) => console.log(e.message));
  const wallet = process.argv.includes("--wallet");
  await p.goto(
    "http://127.0.0.1:" +
      (process.env.PORT || 5186) +
      (wallet ? "/#compare" : "/#positions"),
    { waitUntil: "networkidle" },
  );
  for (let i = 0; i < (wallet ? 2 : 6); i++) {
    if (wallet) await p.locator("#compare .tradeToggle button").nth(i).click();
    else {
      if (i === 3) await p.locator(".walkHead button").last().click();
      await p
        .locator(".chapters button")
        .nth(i % 3)
        .click();
    }
    const canvas = p.locator(
      wallet ? ".spotTrade canvas.ready" : ".coinStudio canvas.ready",
    );
    await canvas.waitFor();
    await p.waitForTimeout(380);
    const url = await canvas.evaluate((c) => c.toDataURL());
    const poster = sharp(Buffer.from(url.split(",")[1], "base64"));
    if ((await poster.stats()).channels[3].max < 200)
      throw Error("Empty poster " + i);
    await poster
      .webp({ quality: 91 })
      .toFile(
        (wallet ? "public/art/wallet-" : "public/art/trade-") + i + ".webp",
      );
    console.log("Poster", i);
  }
} finally {
  await browser.close();
}
