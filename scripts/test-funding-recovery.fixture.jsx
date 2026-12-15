import { decodeFunctionData, erc20Abi, isAddressEqual } from "viem";
import { BROKEX_CONTRACTS, BROKEX_ROUTER_ABI, BROKEX_VAULT_ABI } from "../src/config/brokexContracts";
import { openLongCall, addLongMarginCall } from "../src/lib/longFunding";
import { vaultDepositCall } from "../src/components/vault/vaultDeposit";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { useBrokexFunding } from "../src/components/funding/BrokexFunding";
import { checkPositionClose } from "./test-position-close.fixture";
import { PositionAction } from "../src/components/funding/PositionAction";

// Only the SDK controller and wallet/provider are replaced. The host hook, asset
// selection, scope handling, retry dispatch and rendered button are the candidate.
const owner = "0x000000000000000000000000000000000000de03";
const source = { address: "0x0000000000000000000000000000000000000001", chainId: 1,
  owner, symbol: "USDT", decimals: 6, balance: 10_000_000n };
const alternate = { ...source, chainId: 8453, balance: 12_500_000n };
const otherError = "Unable to refresh balances on chain 99901";
const sourceError = "Unable to refresh balances on chain 1";
let balanceError = null, quoteError = null;
let step = "ready", funds = 0, resumes = 0, resets = 0, finalizations = 0;
let amount = "10", scope = "leverage-2", active, lastOptions;
const options = [], updates = [];
const render = () => flushSync(() => root.render(<Harness amount={amount} scope={scope} />));
function check(condition, message) { if (!condition) throw new Error(message); }

window.testOwner = owner;
window.signer = "0x000000000000000000000000000000000000be02";
let positionOwner, vault = false, approved = 0n;
const stock = "0xb20000000000000000000078ee7ce2fE4908108C";
window.allowance = async ({ args, functionName }) => {
  check(functionName === "allowance" && args[0] === (positionOwner ?? window.signer), "Read the wrong wallet allowance");
  check(args[1] === (vault ? BROKEX_CONTRACTS.vault : BROKEX_CONTRACTS.router), "Wrong approval spender");
  return approved;
};
window.testSupply = (opts) => {
  options.push({ scope, key: opts.actionExecution?.recoveryKey, amount: opts.selectedAsset?.amount, enabled: opts.enabled });
  lastOptions = opts;
  const accepted = ["delivered", "refresh", "success"].includes(step);
  return {
    selectedAsset: balanceError && opts.selectedAsset
      ? { ...opts.selectedAsset, asset: { ...source, balanceError, balanceStatus: "stale" } }
      : opts.selectedAsset,
    assets: { selectable: accepted || balanceError ? [] : [source, alternate],
      error: [otherError, balanceError].filter(Boolean).join("; ") },
    fees: { ready: !accepted, destinationAmount: 9_900_000n }, quote: { quoteError },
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
  active = useBrokexFunding({ actionKey: "open-long-0xb20000000000000000000078ee7ce2fE4908108C", quoteScope: scope, amount, positionOwner,
    spender: vault ? BROKEX_CONTRACTS.vault : BROKEX_CONTRACTS.router,
    buildCalls: async net => [vault ? vaultDepositCall(net, owner)
      : positionOwner ? addLongMarginCall(stock, net) : openLongCall(stock, net, 15000, 340000n, 100n, 1797300000)], onConfirmed: async () => {
      finalizations++; if (finalizations === 1) throw new Error("wallet refresh failed");
    } });
  updates.push({ scope, net: active.netAmount, enabled: active.canExecute });
  return <><button disabled={!active.canExecute} onClick={async () => {
    await active.submit(); refresh(n => n + 1);
  }}>Submit</button>{active.selector}<span role="alert">{active.error}</span></>;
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
  const warning = () => document.querySelector('[role="alert"]').textContent;
  check(active.canExecute && !warning(), "Unrelated chain warning reached the order form");
  const picker = document.querySelector('[role="combobox"]');
  const key = async key => {
    picker.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    await next();
  };
  picker.click(); await next();
  check(document.querySelector('[role="option"][aria-selected="true"]')?.textContent.includes("Ethereum"),
    "Picker did not mark the current asset");
  await key("End"); await key("Escape");
  check(!document.querySelector('[role="listbox"]') && lastOptions.selectedAsset.asset === source,
    "Dismissing the picker changed the asset");
  await key("ArrowDown"); await key("End"); await key("Enter");
  check(lastOptions.selectedAsset.asset === alternate && picker.textContent.includes("Base"),
    "Keyboard selection lost the chain for a duplicate symbol");
  picker.click(); await next();
  document.querySelector('[role="option"]').click(); await next();
  check(lastOptions.selectedAsset.asset === source, "Click did not restore the original asset");
  balanceError = sourceError; render(); await next();
  check(warning() === sourceError && !active.canExecute, "Selected source failure was lost or allowed execution");
  check(document.querySelector('[role="combobox"]').textContent.includes("USDT"), "Refresh failure cleared the selected token");
  quoteError = "Quote failed"; render(); await next();
  check(warning() === quoteError, "Balance warning hid a quote error");
  balanceError = null; quoteError = null; render(); await next();
  check(active.canExecute && !warning() && lastOptions.selectedAsset?.amount === amount,
    "Recovery did not restore the original selection and amount");
  await click(); check(step === "rejected" && funds === 0, "Rejection sent funds");
  await click(); check(step === "ready" && resets === 1 && funds === 0, "Requote submitted funding");
  await click(); check(step === "delivered" && funds === 1, "Expected exactly one funding submission");
  amount = ""; render(); await next();
  check(!lastOptions.selectedAsset && active.canRetry && active.netAmount === null, "Recovery required spent source");
  await click(); check(step === "refresh" && funds === 1 && resumes === 1, "Destination retry replayed funding");
  await click(); check(step === "success" && funds === 1 && resumes === 1 && finalizations === 2, "Refresh retry replayed destination");
  check(options.every(o => o.key == null), "Routed open requested a second external action");

  step = "ready"; amount = "5"; render(); await next();
  scope = "leverage-3"; render(); await next();
  const requote = options.filter(o => o.scope === scope);
  check(!requote[0].enabled && requote[0].amount == null, "Old quote remained enabled under new terms");
  check(requote.some(o => o.enabled && o.amount === "5"), "New terms did not obtain a fresh quote");
  check(updates.some(o => o.scope === scope && o.net === null && !o.enabled), "Stale net or action carried to new scope");
  check(resets === 2, "Unexpected quote resets");
  for (const action of ["openLong", "addLongMargin", "deposit"]) {
    vault = action === "deposit";
    positionOwner = action === "addLongMargin" ? window.signer : undefined;
    scope = action; render(); await next();
    check(lastOptions.recipient === window.signer && !lastOptions.actionExecution, "External execution requested for " + action);
    const net = 281062n;
    const build = executorAddress => lastOptions.buildActionCalls(net, { executorAddress });
    const [approval, call, extra] = await build(window.signer);
    check(!extra && approval && call, "Expected approval and protocol action together");
    const decoded = decodeFunctionData({ abi: erc20Abi, data: approval.data });
    check(decoded.functionName === "approve" && isAddressEqual(decoded.args[0], call.to) && decoded.args[1] === net, "Incorrect approval");
    const result = decodeFunctionData({ abi: vault ? BROKEX_VAULT_ABI : BROKEX_ROUTER_ABI, data: call.data });
    check(result.functionName === action && result.args[vault ? 0 : 1] === net, "Wrong " + action + " amount");
    if (vault) check(isAddressEqual(result.args[1], owner), "Vault changed share owner");
    approved = net;
    check((await build(window.signer)).length === 1, "Duplicated approval");
    approved = 0n;
    await build(owner).then(() => { throw Error("External signer accepted for routed action"); }, () => {});
  }
  vault = false; positionOwner = owner; scope = "legacy-margin"; render(); await next();
  check(lastOptions.actionExecution?.wallet === "external" && lastOptions.recipient === owner,
    "Existing external margin changed owner");
  check(/^0x[0-9a-f]{64}$/.test(lastOptions.actionExecution.recoveryKey), "Legacy recovery key unavailable");
  positionOwner = undefined;
  Object.assign(source, { address: BROKEX_CONTRACTS.usdc, symbol: "USDC", chainId: 8453 });
  scope = "direct-open"; render(); await next(); render(); await next();
  check(lastOptions.actionExecution?.wallet === "external" && lastOptions.recipient === owner,
    "Direct Base USDC should stay native");
  positionOwner = window.signer;
  scope = "embedded-margin"; render(); await next();
  check(!lastOptions.actionExecution && lastOptions.recipient === window.signer,
    "Base USDC margin must reach the existing embedded position");
  // A close spends shares and can cover its fee from proceeds. It has no deposit input.
  let submits = 0, deposits = 0;
  window.testSupply = opts => {
    lastOptions = opts;
    return {
      canExecute: opts.enabled, fees: { preview: { totalFee: 7369n } }, status: {}, quote: {},
      retrySupply: () => {},
      submit: () => { submits++; },
      submitSupply: () => { deposits++; },
    };
  };
  for (const shares of [310000n, 155000n]) {
    flushSync(() => root.render(<PositionAction close owner={window.signer} asset={stock}
      shares={shares} label="Confirm Close" onConfirmed={async () => {}} />));
    await next();
    check(lastOptions.feeOnlyAction && !lastOptions.selectedAsset && lastOptions.actionProceeds,
      "Close must use fee-only execution with proceeds");
    const [call, extra] = lastOptions.buildActionCalls(0n, { executorAddress: window.signer });
    const decoded = decodeFunctionData({ abi: BROKEX_ROUTER_ABI, data: call.data });
    check(!extra && call.to === BROKEX_CONTRACTS.router && decoded.functionName === "closeLong" &&
      isAddressEqual(decoded.args[0], stock) && decoded.args[1] === shares, "Close changed the requested shares");
    const before = submits;
    await click();
    check(!deposits && submits === before + 1, "Close used the deposit submitter instead of fee-only dispatch");
  }
  await checkPositionClose(root);
  document.querySelector("output").textContent = JSON.stringify({ funds, resumes, finalizations, resets, submits, deposits });
  document.body.dataset.result = "pass";
}
run().catch(error => {
  document.querySelector("output").textContent = error.message;
  document.body.dataset.result = "fail";
});
