import { flushSync } from "react-dom";
import { decodeFunctionData } from "viem";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { SpiceFlowProviderContext, relayerService, useSpiceSupply } from "@spicenet-io/spiceflow-ui";
import { PositionManager } from "../src/components/PositionManager";
import { BROKEX_ROUTER_ABI, BROKEX_CONTRACTS } from "../src/config/brokexContracts";
import { refreshAfterTrade } from "../src/hooks/useBrokexLiveData";

function check(condition, message) { if (!condition) throw new Error(message); }
const button = text => Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === text);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function closeShares(quote) {
  const call = quote?.fundingBatches?.flatMap(batch => batch.calls)
    .find(call => call.to.toLowerCase() === BROKEX_CONTRACTS.router.toLowerCase());
  if (!call) return;
  const decoded = decodeFunctionData({ abi: BROKEX_ROUTER_ABI, data: call.data });
  check(decoded.functionName === "closeLong", "Expected a long close");
  return decoded.args[1];
}

export async function checkPositionClose(root) {
  const snapshot = { assets: [], loading: false, refreshing: false, error: null, updatedAt: 1 };
  const entry = { snapshot: () => snapshot, refresh: async () => {}, invalidate: async () => {}, subscribe: () => () => {} };
  const context = {
    provider: "privy", supportedChainIds: [8453], skipFlow: [], mode: "7702", network: "mainnet",
    apiUrl: "https://fixture.invalid", embeddedWalletAddress: window.signer,
    inventory: { entry: () => entry, fetcherId: () => 1, registerTokens() {}, tokens: () => [], invalidate: async () => {} },
  };
  const position = {
    id: "nvda", owner: window.signer, side: "long", symbol: "NVDA", tokenSymbol: "NVDAc",
    assetAddress: "0xb20000000000000000000078ee7ce2fE4908108C", rawShares: 241869n, shares: 0.00241869,
    sizeUsd: 0.30, collateralUsd: 0.2, remainingCollateralUsd: 0.2, pnlUsd: 0, pnlPct: 0, entryPrice: 124,
    markPrice: 124, leverage: 1.5, liqPrice: 0, accruedInterestUsd: 0, tradingFeesUsd: 0,
  };
  // Exercise the installed SDK's quote cache and submission review. No wallet signs.
  let current, reviewed, simulated, unexpectedRequest, releaseQuarter;
  const inactiveMargin = { assets: { selectable: [], loading: true }, status: {}, fees: {}, quote: {} };
  window.testSupply = opts => {
    if (!opts.feeOnlyAction) return inactiveMargin;
    current = useSpiceSupply({ ...opts, beforeSubmit(review) {
      reviewed = closeShares(review.feeQuote);
      throw new Error("Stop before signing");
    } });
    return current;
  };
  window.fetch = async url => {
    if (new URL(url.url ?? url).pathname === "/actions/capabilities") return Response.json({});
    unexpectedRequest = true;
    throw new Error("Unexpected network request");
  };
  window.simulateClose = async ({ args, account }) => {
    check(account === position.owner && args[0] === position.assetAddress, "Simulated wrong position");
    simulated = args[1];
    if (simulated === 60467n) await new Promise(resolve => { releaseQuarter = resolve; });
    return { result: 96841n };
  };
  relayerService.estimateBatchGas = async () => ({
    gasFee: 7375n, platformFee: 0n, simulationVerified: true, gasQuoteSource: "estimated",
  });
  flushSync(() => root.render(<SpiceFlowProviderContext.Provider value={context}>
    <PositionManager positions={[position]} onMarginConfirmed={async () => {}} />
  </SpiceFlowProviderContext.Provider>));
  const click = text => {
    check(button(text), "Missing " + text);
    flushSync(() => button(text).click());
  };
  click("Close");
  await wait(500);
  check(current.canExecute && closeShares(current.feeQuote) === 120934n, "Missing initial half-close quote");
  click("100%");
  check(button("Confirm Close").disabled, "Half-close remained executable under 100%");
  await wait(500);
  check(current.canExecute && simulated === 241869n, "Full close simulation used stale shares");
  // A late partial quote must not replace the final selection.
  click("25%");
  await wait(250);
  check(releaseQuarter && button("Confirm Close").disabled, "Partial simulation did not start");
  click("100%");
  await wait(500);
  releaseQuarter();
  await wait(100);
  check(current.canExecute && closeShares(current.feeQuote) === position.rawShares, "Stale partial quote won");
  click("Confirm Close");
  await wait(100);
  check(reviewed === position.rawShares && !unexpectedRequest, "SDK submitted the wrong close for review");

  await checkTradeRefresh();
}

async function checkTradeRefresh() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  function observe(key, queryFn) {
    const observer = new QueryObserver(client, { queryKey: [key], queryFn, initialData: "previous" });
    observer.subscribe(() => {});
    return observer;
  }
  let offline = false;
  const positions = observe("brokex-trading-positions", async () => {
    if (offline) throw new Error("Position refresh failed");
    return [];
  });
  const liquidity = observe("brokex-vault-liquidity", async () => { throw new Error("HTTP 502"); });
  await refreshAfterTrade(client);
  check(positions.getCurrentResult().data.length === 0 && liquidity.getCurrentResult().isError,
    "A liquidity failure prevented position refresh");
  offline = true;
  await refreshAfterTrade(client).then(() => { throw new Error("Position failure hidden"); },
    error => check(error.message === "Position refresh failed", "Unexpected failure"));
  offline = false;
  await refreshAfterTrade(client);
  check(positions.getCurrentResult().isSuccess, "Position refresh did not recover");
  client.clear();
}
