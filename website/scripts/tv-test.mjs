import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("review", { recursive: true });
const url = "http://127.0.0.1:" + (process.env.PORT || 5187) + "/#simulator";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.setDefaultTimeout(7500);
  p.on("pageerror", (err) => errors.push(err.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const $ = (sel) => p.locator(sel);
  await p.goto(url, { waitUntil: "networkidle" });
  const ch = $(".rotary").first(),
    lev = $(".rotary").last(),
    stock = $(".tool select"),
    slider = $(".controls input[type=range]");
  await p.waitForTimeout(600);
  await p.screenshot({ path: "review/tv1440.png" });
  await ch.click();
  assert.equal(await stock.inputValue(), "1");
  assert.equal(await $(".channelID").innerText(), "CH 02");
  await ch.press("End");
  assert.equal(await stock.inputValue(), "6");
  await ch.click();
  assert.equal(await stock.inputValue(), "0");
  const { x, y, width, height } = await ch.boundingBox();
  await p.mouse.move(x + width / 2, y + height / 2);
  await p.mouse.down();
  await p.mouse.move(x + width / 2 + 45, y + height / 2, { steps: 10 });
  await p.mouse.up();
  assert.equal(await stock.inputValue(), "3");
  await lev.press("ArrowLeft");
  assert.equal(await slider.inputValue(), "2.9");
  await lev.press("Home");
  assert.equal(await slider.inputValue(), "1.1");
  await lev.press("End");
  assert.equal(await slider.inputValue(), "3");
  await $(".tvPower").click();
  assert.equal(await $(".broadcast").evaluate((e) => e.inert), true);
  await $(".wake").click();
  assert.equal(await stock.inputValue(), "3");
  await $(".tvPower").click();
  await $(".stockRow a").first().click();
  assert.equal(await $(".tvPower").getAttribute("aria-pressed"), "true");
  await p.emulateMedia({ reducedMotion: "reduce" });
  // React applies changes to the system preference after the media query event.
  await p.locator("html.still").waitFor({ state: "attached" });
  assert.equal(
    await $(".staticBurst").evaluate((e) => getComputedStyle(e).animationName),
    "none",
  );
  for (const width of [
    320, 390, 430, 700, 761, 768, 980, 1001, 1024, 1100, 1440,
  ]) {
    await p.setViewportSize({ width, height: 1100 });
    await $(".machine").evaluate((e) =>
      e.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    if (width <= 760) {
      await $(".editTV").click();
      await p.getByLabel("Margin (USDC)").fill("200");
      assert.equal(await $(".resultHead h3").innerText(), "$60.00");
      if (width === 390)
        await $(".machine").screenshot({ path: "review/tv-settings.png" });
      await $(".editTV").click();
      await $(".chart").waitFor();
      await $(".tool button").click();
    }
    const issues = await p.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          ".machine,.screen,.broadcast,.terminal,.controls,.results,.hardware,.readout,.summary,.levels,.tuner,.tool",
        ),
      )
        .filter((e) => e.scrollWidth > e.clientWidth + 2)
        .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
    );
    assert.deepEqual(issues, [], width + "px " + JSON.stringify(issues));
    if (width === 390) await p.screenshot({ path: "review/tv390.png" });
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed tuning, dragging, keyboard, leverage, power, market navigation, reduced motion and responsive controls.",
  );
} finally {
  await browser.close();
}
