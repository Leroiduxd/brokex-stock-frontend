import { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { useBrokexFunding } from "../src/components/funding/BrokexFunding";

// Only the SDK controller and wallet/provider are replaced. The host hook, asset
// selection, scope handling, retry dispatch and rendered button are the candidate.
const owner = "0x000000000000000000000000000000000000de03";
const source = { address: "0x0000000000000000000000000000000000000001", chainId: 1,
  owner, symbol: "USDT", decimals: 6, balance: 10_000_000n };
let step = "ready", funds = 0, resumes = 0, resets = 0, finalizations = 0;
let amount = "10", scope = "leverage-2", active, lastOptions;
const options = [], updates = [];
const render = () => flushSync(() => root.render(<Harness amount={amount} scope={scope} />));
function check(condition, message) { if (!condition) throw new Error(message); }

window.testOwner = owner;
window.testSupply = (opts) => {
  options.push({ scope, key: opts.actionExecution.recoveryKey, amount: opts.selectedAsset?.amount, enabled: opts.enabled });
  lastOptions = opts;
  const accepted = ["delivered", "refresh", "success"].includes(step);
  return {
    assets: { selectable: accepted ? [] : [source] },
    fees: { ready: !accepted, destinationAmount: 9_900_000n }, quote: {},
    canExecute: opts.enabled && (step === "ready" || step === "delivered"),
    status: { step: step === "ready" ? "idle" : step === "success" ? "success" : "error",
      canRetry: step === "delivered", pending: step === "delivered", actionId: accepted ? "fixture-1" : null,
      finalizationError: step === "refresh" ? "wallet refresh failed" : null },
    retrySupply() { resets++; if (step === "rejected") step = "ready"; },
    async submitSupply() {
      if (step === "ready" && resets === 0) { step = "rejected"; return; }
      if (step === "ready") { funds++; step = "delivered"; return; }
      check(step === "delivered", "Unexpected submission during recovery");
      resumes++;
      try { await opts.onSuccess("0xreceipt"); } catch { step = "refresh"; }
    },
    retryFinalization() {
      opts.onSuccess("0xreceipt").then(() => { step = "success"; });
    },
  };
};
function Harness({ amount, scope }) {
  const [, refresh] = useState(0);
  active = useBrokexFunding({ actionKey: "open-long-0xb20000000000000000000078ee7ce2fE4908108C", quoteScope: scope, amount, spender: owner,
    buildCalls: async () => [], onConfirmed: async () => {
      finalizations++; if (finalizations === 1) throw new Error("wallet refresh failed");
    } });
  updates.push({ scope, net: active.netAmount, enabled: active.canExecute });
  return <><button disabled={!active.canExecute} onClick={async () => {
    await active.submit(); refresh(n => n + 1);
  }}>Submit</button>{active.selector}</>;
}
const root = createRoot(document.getElementById("root"));
const next = () => new Promise(resolve => setTimeout(resolve, 10));
async function click() {
  const button = document.querySelector("button");
  check(!button.disabled, "Recovery or submission button was disabled");
  button.click(); await next();
}
async function run() {
  render(); await next();
  await click(); check(step === "rejected" && funds === 0, "Rejection sent funds");
  await click(); check(step === "ready" && resets === 1 && funds === 0, "Requote submitted funding");
  await click(); check(step === "delivered" && funds === 1, "Expected exactly one funding submission");
  amount = ""; render(); await next();
  check(!lastOptions.selectedAsset && active.canRetry && active.netAmount === null, "Recovery required spent source");
  await click(); check(step === "refresh" && funds === 1 && resumes === 1, "Destination retry replayed funding");
  await click(); check(step === "success" && funds === 1 && resumes === 1 && finalizations === 2, "Refresh retry replayed destination");
  check(options.every(o => /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(o.key)), "Recovery identity exceeds the API contract");
  check(new Set(options.map(o => o.key)).size === 1, "Changing amount or retry step changed recovery identity");

  step = "ready"; amount = "5"; render(); await next();
  scope = "leverage-3"; render(); await next();
  const requote = options.filter(o => o.scope === scope);
  check(!requote[0].enabled && requote[0].amount == null, "Old quote remained enabled under new terms");
  check(requote.some(o => o.enabled && o.amount === "5"), "New terms did not obtain a fresh quote");
  check(updates.some(o => o.scope === scope && o.net === null && !o.enabled), "Stale net or action carried to new scope");
  check(resets === 2, "Unexpected quote resets");
  document.querySelector("output").textContent = JSON.stringify({ funds, resumes, finalizations, resets });
  document.body.dataset.result = "pass";
}
run().catch(error => {
  document.querySelector("output").textContent = error.message;
  document.body.dataset.result = "fail";
});
