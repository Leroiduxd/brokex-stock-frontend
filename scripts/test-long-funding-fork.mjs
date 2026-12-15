// Run against an isolated copy of the deployed Base contracts:
// Foundry v1.9.0 (the stock token uses Base’s native B20 precompile).
// anvil --network base --silent --accounts 0 --fork-url https://mainnet.base.org --fork-block-number 69139801 --chain-id 31337 --port 18547
// bun scripts/test-long-funding-fork.mjs
import assert from "node:assert/strict";
import { encodeFunctionData, erc20Abi, parseAbi } from "viem";
import { openFork, sendForkCall } from "./brokex-fork.mjs";
import { aerodromeQuoteOptions } from "../src/hooks/useAerodromeQuote.ts";
import { computeLongOpenPreview } from "../src/lib/brokexMath.ts";
import { STOCK_REGISTRY } from "../src/config/assets.ts";
import { BROKEX_CONTRACTS, BROKEX_ROUTER_ABI, LONG_MANAGER_ABI } from "../src/config/brokexContracts.ts";
import { BASE_BUILDER_DATA_SUFFIX } from "../src/lib/builderAttribution.ts";
import { fundedCalls } from "../src/lib/brokexFunding.ts";
import { addLongMarginCall, openLongCall } from "../src/lib/longFunding.ts";

const node = await openFork(18547, 69139801);
const send = (account, call) => sendForkCall(node, account, call);

const { router, usdc, longManager } = BROKEX_CONTRACTS;
const stock = STOCK_REGISTRY.NVDA.tokenAddress;
const source = "0xBA12222222228d8Ba445958a75a0704d566BF2C8";
const trader = "0x000000000000000000000000000000000000bea2";
const balance = (account) => node.readContract({ address: usdc, abi: erc20Abi, functionName: "balanceOf", args: [account] });
const position = (account) => node.readContract({ address: longManager, abi: LONG_MANAGER_ABI, functionName: "getPosition", args: [account, stock] });
async function trade(amount, call) {
  const allowance = await node.readContract({ address: usdc, abi: erc20Abi, functionName: "allowance", args: [trader, router] });
  const calls = fundedCalls({ net: amount, allowance, spender: router, calls: [call] });
  assert.equal(calls.length, allowance < amount ? 2 : 1);
  for (const item of calls) assert.ok(item.data.endsWith(BASE_BUILDER_DATA_SUFFIX.slice(2)));
  let hash;
  for (const item of calls) hash = await send(trader, item);
  return hash;
}
const checkpoint = await node.snapshot();
try {
  await node.impersonateAccount({ address: source });
  await node.impersonateAccount({ address: trader });
  await node.setBalance({ address: source, value: 10n ** 18n });
  assert.equal(await node.getBalance({ address: trader }), 0n);
  assert.equal(await balance(trader), 0n);
  assert.equal((await position(trader)).shares, 0n);

  // Model the net USDC at the executor. Fork-only ETH covers local test transactions.
  // The SDK and the fee payment/delivery service are outside this fork.
  const netOpen = 9_900_000n;
  const netAdd = 3_300_000n;
  await send(source, { to: usdc, data: encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [trader, netOpen + netAdd] }) });
  const approval = { to: usdc, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [router, netOpen] }) };
  await assert.rejects(node.sendTransaction({ account: trader, ...approval, gas: 100_000n }), /insufficient funds/i);
  await send(source, { to: trader, value: 200_000_000_000_000n });

  const feeBps = 10n; // Base registry long open fee at the pinned block
  const leverageBps = 15000;
  const riskPrice = await node.readContract({
    address: BROKEX_CONTRACTS.registry, abi: parseAbi(["function getRiskPrice18(address) view returns (uint256)"]),
    functionName: "getRiskPrice18", args: [stock],
  });
  const preview = computeLongOpenPreview({ marginUsdc: netOpen, leverageBps: BigInt(leverageBps),
    assetDecimals: 8, longOpenFeeBps: feeBps, longMaxLtvBps: 6000n, longLiqLtvBps: 8000n, spotPrice18: riskPrice });
  const quote = await aerodromeQuoteOptions(node, { assetAddress: stock, side: "long", tickSpacing: 10,
    registeredPool: "0xF668e21993f0ACd7ab00BB1cFbAeD0df28A3C8EC",
    usdcAmountRaw: preview.usdcToSwap }).queryFn();
  assert.equal(quote.insufficientLiquidity, false);
  assert.ok(quote.quotedShares > 0n, "requires a quote from the registered NVDA pool");
  const quotedShares = quote.quotedShares;
  const deadline = Number((await node.getBlock()).timestamp) + 600;
  console.log("Quoted NVDA shares", String(quotedShares));
  const openHash = await trade(netOpen, openLongCall(stock, netOpen, leverageBps, quotedShares, 100, deadline));
  const opened = await position(trader);
  assert.ok(opened.shares >= quotedShares * 9900n / 10000n);
  assert.ok(opened.shares <= quotedShares * 10100n / 10000n);
  assert.ok(opened.debtShares > 0n);
  assert.equal(await balance(trader), netAdd);

  console.log("Opened", openHash);
  const addHash = await trade(netAdd, addLongMarginCall(stock, netAdd));
  const increased = await position(trader);
  assert.equal(increased.shares, opened.shares);
  assert.ok(increased.debtShares < opened.debtShares && increased.debtShares > 0n);
  assert.equal(await balance(trader), 0n);
  assert.equal((await position(source)).shares, 0n);

  console.log("Added margin", addHash);
  // The embedded signer that opened the long must also be able to close it.
  const closeHash = await send(trader, {
    to: router,
    data: encodeFunctionData({ abi: BROKEX_ROUTER_ABI, functionName: "closeLong", args: [stock, increased.shares, 0n, deadline] }) +
      BASE_BUILDER_DATA_SUFFIX.slice(2),
  });
  assert.equal((await position(trader)).shares, 0n);
  assert.equal((await position(trader)).debtShares, 0n);
  assert.ok(await balance(trader) > 0n);
  console.log({ forkBlock: 69139801, openHash, addHash, closeHash, shares: String(opened.shares),
    debtSharesBefore: String(opened.debtShares), debtSharesAfter: String(increased.debtShares),
    proceedsUsdcRaw: String(await balance(trader)), remainingWei: String(await node.getBalance({ address: trader })) });
} finally {
  await node.revert({ id: checkpoint });
}
