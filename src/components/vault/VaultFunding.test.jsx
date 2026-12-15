import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { VaultActionPanel } from "./VaultActionPanel";
import { VaultDrawer } from "./VaultDrawer";

const props = {
  summary: { lpPrice: 2, lpSymbol: "brkUSDC", apyPct: 0 },
  usdcBalance: 0,
  lpBalance: 0,
  isConnected: true,
  maxInstantWithdrawUsdc: 0,
  claimableUsdc: 0,
  open: true,
  initialSide: "deposit",
};
const quote = {
  amount: "0.00123456789",
  selector: <select aria-label="Funding asset"><option>ETH</option></select>,
  symbol: "ETH",
  maxAmount: "0.00123456789",
  netUsdc: "2.143219",
  canExecute: true,
  canRetry: false,
  busy: false,
};

for (const [layout, Form, label] of [
  ["responsive panel", VaultActionPanel, "Deposit USDC"],
  ["drawer", VaultDrawer, "Confirm Deposit"],
]) {
  const render = (depositFunding) => renderToStaticMarkup(
    <Form {...props} depositFunding={depositFunding} />
  );
  const button = (html, text) =>
    html.match(new RegExp("(<button[^>]*>)" + text + "</button>"))?.[1];

  test(layout + " shows the quoted net and enables a routed deposit with zero Base USDC", () => {
    const html = render(quote);
    assert.ok(html.includes('aria-label="Funding asset"'));
    assert.ok(html.includes('value="0.00123456789"'));
    assert.ok(html.includes("$2.143219"));
    assert.ok(html.includes("1.07 brkUSDC"));
    assert.ok(button(html, label));
    assert.doesNotMatch(button(html, label), /disabled=""/);
    assert.match(button(render(undefined), label), /disabled=""/);
  });

  test(layout + " follows SDK readiness and allows recovery after funding has moved", () => {
    const pending = { ...quote, netUsdc: null, canExecute: false };
    assert.match(button(render(pending), label), /disabled=""/);
    assert.doesNotMatch(render(pending), /\$2\.143219/);
    const resumed = { ...pending, amount: "", maxAmount: "", canRetry: true };
    assert.doesNotMatch(button(render(resumed), label), /disabled=""/);
    assert.match(button(render({ ...resumed, busy: true }), "Confirming..."), /disabled=""/);
  });
}
