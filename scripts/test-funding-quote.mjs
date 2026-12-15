// Exercise the installed SDK fee planner. Only RPC, pricing and swap responses are fixtures.
import assert from "node:assert/strict";
import { buildSupplyChainBatches, estimateFeePreview, relayerService } from "@spicenet-io/spiceflow-ui";
import { decodeFunctionData, encodeFunctionData, encodeFunctionResult, erc20Abi, formatUnits, multicall3Abi, toHex } from "viem";
import { BASE_USDC_ADDRESS as usdc } from "../src/config/assets.ts";
import { BROKEX_CONTRACTS, BROKEX_VAULT_ABI } from "../src/config/brokexContracts.ts";
import { openLongCall, addLongMarginCall } from "../src/lib/longFunding.ts";
import { vaultDepositCall } from "../src/components/vault/vaultDeposit.ts";
import { fundedCalls } from "../src/lib/brokexFunding.ts";

const signer = "0x0000000000000000000000000000000000000011";
const owner = "0x0000000000000000000000000000000000000022";
const amount = 10_000_000n;
const gas = 100_000_000_000_000n;
const gasPurchase = 200n;
const usdcAsset = { address: usdc, chainId: 8453, decimals: 6, symbol: "USDC", name: "USDC",
  balance: amount, balanceFormatted: 10, balanceUsd: 10, isNative: false, _source: "wallet" };
const originalFetch = globalThis.fetch;
const originalEstimate = relayerService.estimateBatchGas;
let balance;
let reads = 0;
globalThis.fetch = async (request, init) => {
  const data = JSON.parse(init?.body ?? await request.text());
  if (data.method === "eth_getBalance") {
    assert.equal(data.params[0].toLowerCase(), owner);
    reads++;
    return Response.json({ jsonrpc: "2.0", id: data.id, result: toHex(balance) });
  }
  assert.equal(data.method, "eth_call");
  assert.equal(data.params[0].to.toLowerCase(), "0xca11bde05977b3631167028862be2a173976ca11");
  const requested = data.params[0].data;
  const call = decodeFunctionData({ abi: multicall3Abi, data: requested });
  assert.equal(call.functionName, "aggregate3");
  const result = call.args[0].map(inner => {
    assert.equal(inner.target.toLowerCase(), data.params[0].to.toLowerCase());
    assert.equal(inner.callData, "0x4d2301cc" + owner.slice(2).padStart(64, "0"));
    reads++;
    return { success: true, returnData: toHex(balance, {size: 32}) };
  });
  return Response.json({ jsonrpc: "2.0", id: data.id, result:
    encodeFunctionResult({ abi: multicall3Abi, functionName: "aggregate3", result }) });
};
relayerService.estimateBatchGas = async () => ({ gasFee: gas, gasQuoteSource: "estimated" });
const transfer = (to, value) => ({
  to: usdc, data: encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [to, value] }), value: 0n,
});
try {
  for (const scenario of [
    { gasBalance: 0n, input: amount },
    { gasBalance: 20n * gas, input: amount },
    { gasBalance: 0n, input: amount - 1n },
  ]) {
    balance = scenario.gasBalance;
    const input = scenario.input;
    const selectedAsset = { asset: usdcAsset, amount: formatUnits(input, 6) };
    const batch = {
      selectedAsset, currentPaymentAmount: "", isFeeInclusiveInput: true,
      destinationToken: usdcAsset, embeddedWalletAddress: signer, recipient: owner,
      resolvedChainId: 8453, isPayMode: false, isNon7702: false, feeExecutionMode: "user-transfer",
      needsSwap: false, resolvedTokenIn: usdc,
      buildActionCalls: async net => [transfer(owner, net)],
    };
    const plan = await estimateFeePreview({
      ...batch, externalGasRecipient: owner, executionTokenAddress: usdc,
      parsedAmount: Number(selectedAsset.amount), exactOutputSwap: null, isSourceDestToken: true,
      isConnected: true, address: signer, ready: true, authenticated: true,
      isDirect: true, resolvedSwap: null, isQuoting: false,
      externalGasCalls: async quote => fundedCalls({
        net: quote.destinationAmount, allowance: 0n, spender: BROKEX_CONTRACTS.vault,
        calls: [vaultDepositCall(quote.destinationAmount, owner)],
      }),
      liquidityVenues: { includeDefaults: false, venues: [] },
      resolveExactOutputSwap: async intent => ({
        venue: "fixture", amountIn: gasPurchase, amountInMax: gasPurchase,
        amountOut: intent.amountOut, calls: [transfer(signer, gasPurchase)],
      }),
      buildSupplyChainBatches: options => buildSupplyChainBatches(batch, options),
      buildPayChainBatches: async () => { throw new Error("unexpected Pay quote"); },
      estimate: async () => ({ intents: [{ intentIndex: 0, batches: [{
        chainId: 8453, quotedAmount: input.toString(), totalDebit: (input + 1100n).toString(),
        gasQuoteSource: "estimated", feeBreakdown: { gasFee: "100", spicenetFee: "1000", bridgeFee: "0" },
      }] }] }),
    });
    const reserve = plan.externalGasReserve;
    assert.equal(reserve.recipient, owner);
    assert.equal(reserve.nativeAmount, balance ? 0n : 15n * gas);
    assert.equal(reserve.feeAmount, balance ? 0n : gasPurchase);
    assert.equal(plan.sourceSpendCap, input);
    assert.equal(plan.destinationAmount + plan.preview.totalFee, input);
    const action = vaultDepositCall(plan.destinationAmount, owner);
    const deposit = decodeFunctionData({ abi: BROKEX_VAULT_ABI, data: action.data });
    assert.deepEqual(deposit.args, [plan.destinationAmount, owner]);
    const calls = plan.batches.flatMap(b => b.calls);
    assert.ok(calls.some(call => call.data === transfer(owner, plan.destinationAmount).data));
    const gasTransfers = calls.filter(call => call.to === owner && call.data === "0x");
    assert.equal(gasTransfers.length, balance ? 0 : 1);
    if (!balance) assert.equal(gasTransfers[0].value, reserve.nativeAmount);
    console.log("Base gas balance", balance, "reserve", reserve.nativeAmount, "fee-inclusive input", input, "net USDC", plan.destinationAmount);
  }
  assert.ok(reads >= 2);

  const stock = "0xb20000000000000000000078ee7ce2fE4908108C";
  for (const action of [
    net => openLongCall(stock, net, 15000, 340000n, 100n, 1797300000),
    net => addLongMarginCall(stock, net),
    net => vaultDepositCall(net, owner),
  ]) {
    const expected = net => fundedCalls({ net, allowance: 0n, spender: action(net).to, calls: [action(net)] });
    const batch = {
      selectedAsset: { asset: usdcAsset, amount: formatUnits(amount, 6) }, currentPaymentAmount: "",
      isFeeInclusiveInput: true, destinationToken: usdcAsset, embeddedWalletAddress: signer,
      recipient: signer, externalWalletAddress: owner, address: signer, resolvedChainId: 8453,
      isPayMode: false, isNon7702: false, feeExecutionMode: "user-transfer", needsSwap: false, resolvedTokenIn: usdc,
      buildActionCalls: async (net, context) => {
        assert.equal(context.executorAddress, signer);
        return expected(net);
      },
    };
    const plan = await estimateFeePreview({
      ...batch, executionTokenAddress: usdc, parsedAmount: 10, exactOutputSwap: null, isSourceDestToken: true,
      isConnected: true, ready: true, authenticated: true, isDirect: true, resolvedSwap: null, isQuoting: false,
      buildSupplyChainBatches: options => buildSupplyChainBatches(batch, options),
      buildPayChainBatches: async () => { throw new Error("unexpected Pay quote"); },
      estimate: async () => ({ intents: [{ intentIndex: 0, batches: [{
        chainId: 8453, quotedAmount: amount.toString(), totalDebit: (amount + 1100n).toString(),
        gasQuoteSource: "estimated", feeBreakdown: { gasFee: "100", spicenetFee: "1000", bridgeFee: "0" },
      }] }] }),
    });
    assert.equal(plan.externalGasReserve, undefined);
    assert.equal(plan.destinationAmount + plan.preview.totalFee, amount);
    const destination = plan.batches.at(-1);
    assert.equal(Number(destination.chainId), 8453);
    const calls = destination.calls;
    const [approve, protocol] = expected(plan.destinationAmount);
    const pivot = { ...usdcAsset, chainId: 4663, address: "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168" };
    const source = { ...pivot, owner, isNative: true, decimals: 18, symbol: "ETH", balance: 218569700051203n,
      address: "0x0000000000000000000000000000000000000000", _fundingWallet: "external", location: "external" };
    const route = await buildSupplyChainBatches({
      ...batch, selectedAsset: { asset: source, amount: formatUnits(source.balance, 18) },
      pivot: { source: pivot, destination: usdcAsset },
      sourceSwap: { amountIn: source.balance, amountOut: amount, amountOutMinimum: amount,
        calls: [{ to: "0x8876789976dEcBfCbBbe364623C63652db8C0904", data: "0x3593564c", value: source.balance }] },
    }, { actionAmountOverride: plan.destinationAmount, fundingAmountOverride: amount });
    assert.deepEqual(route.map(b => Number(b.chainId)), [4663, 4321, 8453]);
    assert.deepEqual(route.at(-1).calls.slice(-2).map(c => c.data), [approve.data, protocol.data]);
    const index = calls.findIndex(c => c.data === approve.data);
    assert.ok(index >= 0 && calls[index + 1]?.data === protocol.data, "Missing approval or protocol action in Base batch");
    assert.ok(!calls.some(c => c.data === transfer(owner, plan.destinationAmount).data), "Unexpected wallet handoff");
  }
  console.log("Embedded Base batch includes approval and the net Brokex action for all three routes.");
} finally {
  globalThis.fetch = originalFetch;
  relayerService.estimateBatchGas = originalEstimate;
}
