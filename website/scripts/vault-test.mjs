import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
await mkdir("review", { recursive: true });
const url = "http://127.0.0.1:" + (process.env.PORT || 5187);
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let loads = 0;
  page.on("request", (req) => {
    if (req.url().endsWith("vault.glb")) loads++;
  });
  await page.goto(url, { waitUntil: "networkidle" });
  assert.equal(loads, 0);
  const brands = await page.locator(".brand").allInnerTexts();
  assert.deepEqual(brands, [
    "brokex protocol",
    "brokex protocol",
    "brokex protocol",
  ]);
  assert.doesNotMatch(
    await page.locator("body").innerText(),
    /brokex(?!\s+protocol)/i,
  );
  await page.locator(".plates a").last().click();
  const turn = page.getByRole("button", { name: "Rotate the Vault model" });
  await turn.waitFor({ timeout: 10000 });
  const frame = page.locator(".maquette");
  await page.waitForTimeout(550);
  const first = await frame.screenshot({ path: "review/closed.png" });
  assert.equal(loads, 1);
  await page.locator("#vault .switch button").last().click();
  await page.waitForTimeout(380);
  const open = await frame.screenshot({ path: "review/open.png" });
  assert.notDeepEqual(first, open);
  await page.screenshot({ path: "review/vault-open.png" });
  await turn.click();
  await page.waitForTimeout(350);
  assert.notDeepEqual(
    await frame.screenshot({ path: "review/turned.png" }),
    open,
  );
  await page.locator("#vault .switch button").first().click();
  await page.waitForTimeout(350);
  const box = await frame.boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 140, y, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  assert.notDeepEqual(await frame.screenshot(), first);
  const fallback = await browser.newPage({ reducedMotion: "reduce" });
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (key, ...args) {
      return key === "webgl2" ? null : original.call(this, key, ...args);
    };
  });
  await fallback.goto(url + "/#vault", { waitUntil: "networkidle" });
  await fallback.locator("#vault").scrollIntoViewIfNeeded();
  await fallback.locator(".maquette img").evaluate((img) => img.decode());
  assert.equal(
    await fallback
      .locator(".maquette img")
      .evaluate((img) => getComputedStyle(img).opacity),
    "1",
  );
  assert.equal(await fallback.locator(".maquette button").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Brand, lazy GLB, layers, rotation, drag and WebGL fallback passed.",
  );
} finally {
  await browser.close();
}
