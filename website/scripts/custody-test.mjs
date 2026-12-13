import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

await mkdir("review", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 1440 ? 900 : 844 },
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto(
      "http://127.0.0.1:" + (process.env.PORT || 5187) + "/#compare",
      { waitUntil: "networkidle" },
    );
    const section = page.locator("#compare");
    await page.waitForTimeout(800);
    assert.ok((await section.boundingBox()).y < 110);
    let walletTop;
    for (const direction of ["Long", "Short", "Long"]) {
      const short = direction === "Short";
      const choice = section.getByRole("button", {
        name: direction,
        exact: true,
      });
      if (width === 320) await choice.press("Enter");
      else await choice.click();
      assert.equal(await choice.getAttribute("aria-pressed"), "true");
      assert.equal(
        await page.locator(".walkHead button[aria-pressed=true]").innerText(),
        direction,
      );
      assert.match(
        await section.locator("h2").textContent(),
        short ? /hold the USDC/ : /hold the stock tokens/,
      );
      assert.match(
        await section.locator(".holder p").textContent(),
        short ? /margin as collateral/ : /lend some/,
      );
      assert.equal(
        await section.locator(".contractSource").getAttribute("href"),
        "https://github.com/Leroiduxd/brokex-base-stock-/blob/main/src/" +
          direction +
          "Manager.sol",
      );
      const canvas = section.locator(".spotTrade canvas.ready");
      await canvas.waitFor({ timeout: 15000 });
      assert.ok(await canvas.evaluate((c) => c.width > 240 && c.height > 180));
      await page.waitForTimeout(width === 320 ? 100 : 1300);
      const offset = await canvas.evaluate(
        (node) =>
          node.getBoundingClientRect().top -
          node.closest("#compare").getBoundingClientRect().top,
      );
      walletTop ??= offset;
      assert.ok(Math.abs(offset - walletTop) < 1, "Wallet stays anchored");
      for (const selector of [
        ".walkHead .tradeToggle",
        "#compare .tradeToggle",
      ]) {
        const { slide, expected, seconds } = await page
          .locator(selector)
          .evaluate((group) => {
            const style = getComputedStyle(group, "::before");
            const slide = new DOMMatrixReadOnly(
              style.transform === "none" ? undefined : style.transform,
            ).m41;
            const expected =
              group.querySelector("[aria-pressed=true]").getBoundingClientRect()
                .x - group.firstElementChild.getBoundingClientRect().x;
            return {
              slide,
              expected,
              seconds: parseFloat(style.transitionDuration),
            };
          });
        assert.ok(
          Math.abs(slide - expected) < 1,
          selector + " selection alignment",
        );
        assert.equal(seconds > 0, width !== 320);
      }
      assert.ok(
        await section.evaluate((el) =>
          [...el.querySelectorAll("h2,p,button,.spotTrade,canvas,img")].every(
            (e) => {
              const box = e.getBoundingClientRect();
              return box.left >= 0 && box.right <= innerWidth + 1;
            },
          ),
        ),
      );
      if (width !== 320) {
        const name =
          "review/compare-" +
          direction.toLowerCase() +
          (width === 390 ? "-mobile" : "") +
          ".png";
        await section.evaluate((e) =>
          e.scrollIntoView({ behavior: "instant" }),
        );
        if (width === 1440) await page.screenshot({ path: name });
        else await section.screenshot({ path: name });
      }
    }
    await section.locator("summary").click();
    await section.locator(".instruments").waitFor();
    await section.locator(".tokenRights a").click();
    assert.match(page.url(), /#risks$/);
    await page.locator("#risks details[open] p").first().waitFor();
    assert.match(
      await page.locator("#risks details[open] p").first().textContent(),
      /LongManager/,
    );
    assert.deepEqual(errors, []);
    console.log(
      "Passed both directions, wallet rendering, contract links and risk information at",
      width,
    );
    await page.close();
  }
  const fallback = await browser.newPage({
    viewport: { width: 375, height: 844 },
    reducedMotion: "reduce",
  });
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k === "webgl2" ? null : get.call(this, k, ...args);
    };
  });
  await fallback.goto(
    "http://127.0.0.1:" + (process.env.PORT || 5187) + "/#compare",
    { waitUntil: "networkidle" },
  );
  for (const [index, name] of ["Long", "Short"].entries()) {
    await fallback
      .locator("#compare")
      .getByRole("button", { name, exact: true })
      .click();
    const art = fallback.locator(".spotTrade img");
    await art.evaluate((img) => img.decode());
    assert.equal(
      await art.getAttribute("src"),
      "/art/wallet-" + index + ".webp",
    );
  }
  console.log("Both wallet views available without WebGL.");
} finally {
  await browser.close();
}
