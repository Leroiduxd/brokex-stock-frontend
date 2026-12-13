import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("review", { recursive: true });
const url = "http://127.0.0.1:" + (process.env.PORT || 5187);
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.setDefaultTimeout(7500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()]);
  });
  const $ = (sel) => p.locator(sel);
  const snap = async (name) => {
    await p.waitForTimeout(880);
    await p.screenshot({ path: "review/" + name + ".png" });
  };
  const center = async (sel) => {
    await $(sel).evaluate((e) =>
      e.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await p.waitForTimeout(650);
  };
  await p.goto(url + "/#costs", { waitUntil: "networkidle" });
  await center(".city");
  assert.match(p.url(), /#orders$/);
  assert.equal(await $(".rateRow").count(), 0);
  assert.equal(await $(".orderAmount b").textContent(), "$95.00");
  await p.waitForTimeout(1450);
  await snap("orders");
  for (const [i, price] of [
    [1, 120],
    [2, 90],
    [0, 95],
  ]) {
    const button = $(".orderChoices button").nth(i);
    await button.press("Enter");
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    assert.equal(await $(".orderAmount b").textContent(), "$" + price + ".00");
    assert.match(
      await $(".orderCopy p span[aria-hidden=false]").innerText(),
      new RegExp(String(price)),
    );
  }
  await $(".replayOrder").click();
  assert.ok(
    await $(".orderTrace").evaluate((el) =>
      el.getAnimations().some((a) => a.animationName === "orderDraw"),
    ),
  );
  await $(".tool select").selectOption("1");
  assert.match(await $(".orderHead").innerText(), /AAPL/);
  await $(".tool button").click();
  await $(".sim summary").click();
  await p.getByLabel("Holding period").selectOption("365");
  const input = p.getByLabel("Annual rate (%)");
  await input.fill("120");
  assert.match(
    await $(".loanEstimate output").innerText(),
    /between 0% and 100%/,
  );
  await input.fill("5");
  assert.match(await $(".loanEstimate output").innerText(), /10.00 USDC/);
  await $(".sim summary").click();
  await center(".machine");
  assert.match(await $(".readout").innerText(), /Long · USDC borrowed/);
  const box = await $(".chart").boundingBox();
  await p.mouse.move(box.x + 85, box.y + 55);
  await p.mouse.down();
  await p.mouse.move(box.x + 85, box.y + 80, { steps: 10 });
  await p.mouse.up();
  assert.ok(+(await p.getByLabel("Simulated price").inputValue()) < 110);
  await $(".levels .positive").click();
  assert.match(await $(".resultHead h3").innerText(), /60.00/);
  await snap("device");
  assert.equal(
    await $(".machine .aerial, .sim .receipt, .sim .keys").count(),
    0,
  );
  assert.equal(await $(".readout a").getAttribute("href"), "#orders");
  await $(".controls .switch button").last().click();
  assert.match(await $(".resultHead h3").innerText(), /-\$60.00/);
  assert.match(
    await $(".readout").innerText(),
    /Short · Stock tokens borrowed/,
  );
  assert.equal(await $(".loanEstimate").count(), 0);
  for (const [row, count] of [
    [".stockRow", 7],
    [".logos", 6],
  ]) {
    await center(row);
    await $(row + ".inView").waitFor();
    const delays = await $(row).evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .filter((a) => a.animationName === "logoWave")
        .map((a) => a.effect.getTiming().delay),
    );
    assert.equal(new Set(delays).size, count);
  }
  await center(".observatory");
  await $(".liveTower canvas").waitFor({ timeout: 15000 });
  await $(".floorKeys button").first().click();
  for (let i = 0; i < 9; i++) {
    await $(".floorKeys button").nth(i).click();
    await p.waitForTimeout(110);
    assert.equal(
      await $(".floorKeys button").nth(i).getAttribute("aria-pressed"),
      "true",
    );
    await $(".shaft img[data-pos=here]").evaluate((img) => img.decode());
    await snap(i ? "level" + (i + 1) : "layers1440");
  }
  await p.keyboard.press("Home");
  await p.waitForTimeout(150);
  assert.equal(
    await $(".floorKeys button").first().getAttribute("aria-pressed"),
    "true",
  );
  const tower = $(".observatory");
  const level = () =>
    $(".floorKeys button").evaluateAll((buttons) =>
      buttons.findIndex((b) => b.ariaPressed === "true"),
    );
  const step = await $(".flight").evaluate(
    (el) => (el.offsetHeight - el.firstElementChild.offsetHeight) / 8,
  );
  const docked = (await tower.boundingBox()).y;
  // Scroll outside the illustration, including while the pointer is over the header.
  await p.mouse.move(10, 25);
  for (let i = 1; i <= 8; i++) {
    await p.mouse.wheel(0, step);
    await p.waitForTimeout(230);
    assert.equal(await level(), i);
    if (i === 3) {
      await p.mouse.wheel(0, -100);
      await p.waitForTimeout(220);
      assert.ok((await tower.boundingBox()).y > docked + 90);
      assert.equal(await level(), i);
      await p.mouse.wheel(0, 100);
      await p.waitForTimeout(200);
    }
  }
  await p.waitForTimeout(850);
  const image = $(".shaft img[data-pos=here]");
  assert.ok(
    await image.evaluate(
      (el) =>
        el.naturalHeight > el.naturalWidth &&
        el.getBoundingClientRect().bottom >
          el.closest(".shaft").getBoundingClientRect().bottom,
    ),
  );
  assert.equal(await $(".liveTower canvas").count(), 1);
  await p.mouse.wheel(0, 350);
  await p.waitForTimeout(230);
  assert.ok((await tower.boundingBox()).y < docked - 340);
  await p.mouse.wheel(0, -470);
  await p.waitForTimeout(250);
  assert.ok((await tower.boundingBox()).y > docked + 110);
  assert.equal(await level(), 8);
  await p.setViewportSize({ width: 390, height: 844 });
  await center(".observatory");
  await $(".floorKeys button").nth(4).click();
  await snap("phone-layer");
  const area = await $(".shaft").boundingBox();
  await p.mouse.move(area.x + 220, area.y + 100);
  await p.mouse.down();
  await p.mouse.move(area.x + 80, area.y + 100, { steps: 5 });
  await p.mouse.up();
  assert.equal(
    await $(".floorKeys button").nth(5).getAttribute("aria-pressed"),
    "true",
  );
  await center(".machine");
  await snap("phone-monitor");
  await p.setViewportSize({ width: 320, height: 680 });
  await center(".city");
  await $(".orderChoices button").last().click();
  await p.waitForTimeout(1300);
  await snap("small-orders");
  await center(".machine");
  await snap("small-monitor");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await $(".replayOrder").waitFor({ state: "hidden" });
  await $(".orderChoices button").nth(1).click();
  assert.equal(await $(".orderAmount b").textContent(), "$120.00");
  assert.equal(
    await $(".orderTrace").evaluate((el) => el.getAnimations().length),
    0,
  );
  await center(".observatory");
  await $(".floorKeys button").nth(2).click();
  assert.equal(await $(".storyText h3").innerText(), "USDC Vault");
  assert.equal(await $(".liveTower").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Onchain order examples, replay, optional interest estimate, chart drag, TP, long/short results, nine layers, scroll, keyboard, mobile and reduced motion passed.",
  );
} finally {
  await browser.close();
}
