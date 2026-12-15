import { beforeEach, expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

let funding;
let fundingOptions;
mock.module("./funding/BrokexFunding", () => ({
  useBrokexFunding(options) {
    fundingOptions = options;
    return funding;
  },
}));
mock.module("wagmi", () => ({ usePublicClient: () => ({}) }));
mock.module("@rainbow-me/rainbowkit", () => ({ ConnectButton: {} }));
mock.module("@tanstack/react-query", () => ({ useQueryClient: () => ({}) }));
mock.module("../hooks/useAerodromeQuote", () => ({
  aerodromeQuoteOptions: () => ({}),
  useAerodromeQuote: () => ({ data: undefined }),
}));
const { OrderPanel } = await import("./OrderPanel");
const { marginPresetInput, stepMarginAmount } = await import("../lib/longFunding");
const marketParams = {
  assetAddress: "0xb20000000000000000000078ee7ce2fE4908108C", assetDecimals: 8,
  pool: "0xF668e21993f0ACd7ab00BB1cFbAeD0df28A3C8EC", poolTickSpacing: 10, active: true, opensPaused: false, longEnabled: true,
  shortEnabled: false, minLeverageBps: 10000, maxLongLeverageBps: 20000,
  maxShortLeverageBps: 10000, longMaxLtvBps: 6000, longLiqLtvBps: 8000,
  shortLiqMarginBps: 1500, longOpenFeeBps: 10, shortOpenFeeBps: 10, longAprBps: 200,
  shortAprBps: 0, maxShortBorrowBps: 0, maxDeviationBps: 200,
};
const props = {
  ticker: "NVDA", tokenSymbol: "NVDAc", side: "long", poolPrice: 100,
  availableBalanceRaw: 0n, availableVaultLiquidityRaw: 10_000_000n,
  availableSharesForShortRaw: 0n, totalLongSharesRaw: 0n, totalBorrowedSharesRaw: 0n,
  riskPrice18Raw: 100n * 10n ** 18n, chainlinkPrice18Raw: 100n * 10n ** 18n,
  isConnected: true, marketParams,
};
const render = (overrides) => renderToStaticMarkup(<OrderPanel {...props} {...overrides} />);
const increase = html => html.match(/<button[^>]*aria-label="Increase value"[^>]*>/)[0];
const action = (html) => html.match(/<button[^>]+>[^<]*(?:BUY \/ OPEN LONG|Try again|Insufficient [^<]+|Market not available)<\/button>/)?.[0];

beforeEach(() => {
  funding = {
    configured: true, netAmount: 9_876_543n, canExecute: true, canRetry: false, busy: false,
    selector: <select aria-label="Funding asset"><option>ETH</option></select>,
  };
});

test("the responsive market order form previews and validates quoted USDC with zero Base USDC", () => {
  const html = render();
  expect(html).toContain('aria-label="Funding asset"');
  expect(html).toContain("$9.876543");
  expect(html).toContain("$14.81"); // 1.5x exposure on quoted net
  expect(action(html)).toContain("BUY / OPEN LONG");
  expect(action(html)).not.toContain('disabled=""');
  expect(fundingOptions.amount).toBe("0");
  expect(fundingOptions.enabled).toBe(true);
});

test("Brokex liquidity and SDK readiness independently govern the market button", () => {
  expect(action(render({ availableVaultLiquidityRaw: 1n }))).toContain("Insufficient Vault Liquidity");
  expect(action(render({ availableVaultLiquidityRaw: 1n }))).toContain('disabled=""');
  funding.canExecute = false;
  expect(action(render())).toContain('disabled=""');
});

test("an unconfigured host starts with zero margin and uses the USDC balance", () => {
  funding.configured = false;
  const html = render();
  expect(html).not.toContain('aria-label="Funding asset"');
  expect(action(html)).toContain('disabled=""');
  expect(increase(html)).toContain('disabled=""');
  expect(increase(render({ availableBalanceRaw: 80_000_000n }))).not.toContain('disabled=""');
});

test("margin arrows use only the selected funding balance", () => {
  expect(increase(render({ availableBalanceRaw: 80_000_000n }))).toContain('disabled=""');
  funding.asset = { balance: 1n, decimals: 18 };
  expect(increase(render())).not.toContain('disabled=""');
});

test("margin steps reach the exact balance and reverse without rounding drift", () => {
  const balance = 1234567890123456789n;
  const amounts = [0n, 308641972530864197n, 617283945061728394n, 925925917592592591n, balance];
  for (let i = 1; i < amounts.length; i++) {
    expect(stepMarginAmount(amounts[i - 1], balance, 1)).toBe(amounts[i]);
    expect(stepMarginAmount(amounts[i], balance, -1)).toBe(amounts[i - 1]);
  }
  expect(stepMarginAmount(balance, balance, 1)).toBe(balance);
  expect(stepMarginAmount(0n, balance, -1)).toBe(0n);
  expect(stepMarginAmount(0n, 1n, 1)).toBe(1n);
  expect(stepMarginAmount(1n, 1n, -1)).toBe(0n);
  expect(stepMarginAmount(0n, 0n, 1)).toBe(0n);
});

test("manual margin steps add or subtract a quarter and clamp to the wallet", () => {
  expect(stepMarginAmount(13n, 80n, 1)).toBe(33n);
  expect(stepMarginAmount(13n, 80n, -1)).toBe(0n);
  expect(stepMarginAmount(75n, 80n, 1)).toBe(80n);
  expect(stepMarginAmount(95n, 80n, -1)).toBe(75n);
});

test("destination recovery remains available after source spend and respects market status", () => {
  Object.assign(funding, { netAmount: null, canRetry: true });
  expect(action(render())).not.toContain('disabled=""');
  expect(action(render({ marketParams: { ...marketParams, opensPaused: true } }))).toContain('disabled=""');
});


test("dollar presets fill the selected token amount only when valuation is available", () => {
  const eth = { address: "0x0000000000000000000000000000000000000000",
    decimals: 18, chainId: 8453, balance: 2n * 10n ** 18n, balanceUsd: 5000, priceStatus: "fresh" };
  expect(marginPresetInput(250, eth)).toBe("0.1");
  expect(marginPresetInput(250, { ...eth, priceStatus: "unavailable" })).toBe(null);
  expect(marginPresetInput(250, null)).toBe(null);
});
