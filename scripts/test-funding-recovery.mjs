// bun scripts/test-funding-recovery.mjs (set CHROME_BIN if Chrome is not on PATH or in /Applications)
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const modules = {
  "@spicenet-io/spiceflow-ui": "export const assetPositionId=a=>a.address, getChainName=()=> 'Ethereum', isExternalSource=()=>true, useSpiceSupply=o=>window.testSupply(o)",
  "wagmi": "export const useAccount=()=>({address:window.testOwner}), usePublicClient=()=>({})",
  "../BrokexFundingProvider": "export const useBrokexFundingSession=()=>({configured:true, authenticated:true})",
};
const build = await Bun.build({
  entrypoints: [join(import.meta.dir, "test-funding-recovery.fixture.jsx")], target: "browser",
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_PRIVY_APP_ID": '"browser-fixture"' },
  plugins: [{ name: "controlled-wallet", setup(builder) {
    builder.onResolve({ filter: /^(?:wagmi|@spicenet-io\/spiceflow-ui|\.\.\/BrokexFundingProvider)$/ }, ({ path }) => ({ path, namespace: "fixture" }));
    builder.onLoad({ filter: /.*/, namespace: "fixture" }, ({ path }) => ({ contents: modules[path], loader: "js" }));
  } }],
});
assert.ok(build.success, build.logs.map(String).join("\n"));
const server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch(req) {
  if (new URL(req.url).pathname === "/fixture.js") return new Response(build.outputs[0], { headers: { "content-type": "text/javascript" } });
  return new Response('<!doctype html><div id="root"></div><output></output><script>window.process={env:{}};window.onerror=(message)=>{document.querySelector("output").textContent=message;document.body.dataset.result="fail"}</script><script type="module" src="/fixture.js"></script>', { headers: { "content-type": "text/html" } });
} });
const profile = mkdtempSync(join(tmpdir(), "brokex-test-chrome-"));
try {
  const chrome = process.env.CHROME_BIN || ["google-chrome", "chromium", "chromium-browser"].map(name => Bun.which(name)).find(Boolean) ||
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  assert.ok(existsSync(chrome), "Set CHROME_BIN to Chrome or Chromium");
  const child = Bun.spawn([chrome, "--headless", "--disable-gpu", "--no-first-run", "--disable-background-networking",
    "--disable-extensions", "--dump-dom", "--virtual-time-budget=5000", "--user-data-dir=" + profile, String(server.url)],
    { stdout: "pipe", stderr: "ignore" });
  const body = await new Response(child.stdout).text();
  assert.equal(await child.exited, 0);
  const details = body.match(/<output>([^<]*)<\/output>/)?.[1];
  assert.ok(body.includes('data-result="pass"'), details || body.slice(-800));
  console.log("Controlled SDK rejection, resume, refresh and quote scope passed.", details);
} finally {
  server.stop(true);
  rmSync(profile, { recursive: true, force: true });
}
