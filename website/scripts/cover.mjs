import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    reducedMotion: "reduce",
  });
  await page.goto("http://127.0.0.1:" + (process.env.PORT || 5187), {
    waitUntil: "networkidle",
  });
  await page.addStyleTag({
    content:
      "header{position:absolute;background:transparent;box-shadow:none;width:100%} nav,.mast .btn,.actions,#menu{display:none}.hero{height:630px}.lead{padding-bottom:0}.lead p{margin-bottom:0}.mast{height:200px}.brand{color:white;font-size:32px}.hero h1{font-size:48px}",
  });
  await page.screenshot({ path: "public/og.png" });
} finally {
  await browser.close();
}
