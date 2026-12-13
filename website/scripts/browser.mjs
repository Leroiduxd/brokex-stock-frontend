import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(5000);
  p.on("pageerror", (err) => errors.push(err.message));
  p.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()]);
  });
  const $ = (sel) => p.locator(sel);
  await p.goto("http://127.0.0.1:" + (process.env.PORT || 5187), {
    waitUntil: "networkidle",
  });
  assert.equal(
    await p.evaluate(() =>
      document.documentElement.classList.contains("still"),
    ),
    true,
  );
  assert.equal(
    await p.evaluate(
      () =>
        Array.from(document.links).filter(
          (a) => a.hash && !document.getElementById(a.hash.slice(1)),
        ).length,
    ),
    0,
  );
  assert.equal(await $('a[href="https://app.brokex.trade/"]').count(), 3);
  await $(".sound").click();
  assert.equal(await $(".sound").getAttribute("aria-pressed"), "true");
  await $(".sound").click();
  for (let i = 0; i < 7; i++) {
    await $(".stockRow a").nth(i).click();
    assert.match(p.url(), /#simulator$/);
    assert.equal(await $(".tool select").inputValue(), String(i));
    assert.match(await $(".resultHead h3").textContent(), /\$30.00/);
  }
  await $(".tool select").selectOption("0");
  await $(".controls .switch button").last().click();
  await p.getByLabel("Simulated price").fill("80");
  assert.equal(await $(".resultHead h3").textContent(), "$60.00");
  assert.match(await $(".notes").textContent(), /Take profit level reached/);
  await p.getByLabel("Margin (USDC)").fill("200");
  await $(".controls input[type=range]").press("ArrowLeft");
  assert.equal(await $(".resultHead h3").textContent(), "$116.00");
  await p.getByRole("spinbutton", { name: "Stop loss ($)" }).fill("75");
  assert.match(await $(".notes").textContent(), /Set TP/);
  await p.getByLabel("Entry price").fill("0");
  await $("[role=alert]").waitFor();
  await $(".tool button").click();
  assert.equal(await $(".resultHead h3").textContent(), "$30.00");
  await p.getByLabel("Simulated price").fill("80");
  assert.equal(await $(".resultHead h3").textContent(), "-$60.00");
  assert.match(await $(".notes").textContent(), /Stop loss level reached/);
  await $(".tool button").click();
  for (let i = 0; i < 2; i++) {
    await $(".plates a").nth(i).click();
    assert.equal(
      await $(".walkHead button").nth(i).getAttribute("aria-pressed"),
      "true",
    );
    for (let j = 1; j <= 3; j++) {
      await $(".playback button").last().click();
      assert.equal(
        await $(".chapters button")
          .nth(j % 3)
          .getAttribute("aria-current"),
        "step",
      );
      if (j === 2)
        assert.equal(
          await $(".storyMessage b").textContent(),
          i ? "$20" : "$130",
        );
    }
  }
  await $(".plates a").last().click();
  await $("#vault .switch button").last().click();
  assert.match(await $(".route").textContent(), /Aave/);
  await $("#vault .switch button").first().click();
  assert.match(await $(".route").textContent(), /Long positions/);
  await $("#risks summary").last().press("Enter");
  await $("#risks details[open] p").last().waitFor();
  await $(".footline a").click();
  await p.setViewportSize({ width: 390, height: 844 });
  await $("#menu").click();
  await $("nav.open").waitFor();
  await p.keyboard.press("Escape");
  await $("nav").waitFor({ state: "hidden" });
  await $("#menu").click();
  await $('nav a[href="#simulator"]').click();
  assert.match(p.url(), /#simulator$/);
  await $(".footline button").last().click();
  assert.equal(
    await p.evaluate(() =>
      document.documentElement.classList.contains("still"),
    ),
    false,
  );
  await $(".footline button").last().click();
  for (const width of [
    320, 360, 375, 390, 430, 600, 700, 701, 761, 768, 820, 1024, 1280, 1440,
    1920,
  ]) {
    await p.setViewportSize({ width, height: 900 });
    const over = await p.evaluate(() =>
      [
        ...document.querySelectorAll(
          ".machine,.orderChoices,.orderTicket,.orderHead,.orderStub,.orderCopy,.floors,.mast,nav,h1,h2,.plates,.stockRow,.controls,.summary,.route,.actions,.logos,body,.storyContent,.legend,.tradeInfo,.spotTrade,.instruments,footer",
        ),
      ]
        .filter((e) => e.scrollWidth > e.clientWidth + 2)
        .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
    );
    assert.deepEqual(over, [], width + "px " + JSON.stringify(over));
    const stats = await p.evaluate(() => {
      let hero = document.querySelector(".hero").getBoundingClientRect(),
        box = document.querySelector(".actions").getBoundingClientRect(),
        h = document.querySelector("h1");
      return {
        lines: h.offsetHeight / parseFloat(getComputedStyle(h).lineHeight),
        safe:
          box.bottom - hero.top <
          hero.height - Math.max(innerWidth * 0.63, hero.height * 0.42),
      };
    });
    assert.ok(stats.lines < 2.1, width + "px heading");
    if (width <= 700) assert.ok(stats.safe, width + "px hero content");
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed seven markets, simulator, walkthroughs, Vault, navigation, keyboard, reduced motion and 15 responsive widths.",
  );
} finally {
  console.log("Errors:", errors);
  await browser.close();
}
