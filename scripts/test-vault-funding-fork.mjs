// anvil --silent --accounts 0 --fork-url https://mainnet.base.org --fork-block-number 69139498 --chain-id 31337 --port 19864
// bun scripts/test-vault-funding-fork.mjs
import assert from "node:assert/strict";
import { concatHex, encodeFunctionData, erc20Abi, parseAbi, parseEventLogs } from "viem";
import { BROKEX_CONTRACTS, BROKEX_VAULT_ABI } from "../src/config/brokexContracts.ts";
import { vaultDepositCall } from "../src/components/vault/vaultDeposit.ts";
import { fundedCalls } from "../src/lib/brokexFunding.ts";
import { BASE_BUILDER_DATA_SUFFIX } from "../src/lib/builderAttribution.ts";
import { openFork, sendForkCall } from "./brokex-fork.mjs";

const block = 69139498;
const node = await openFork(19864, block);
const { vault, usdc } = BROKEX_CONTRACTS;
const owner = "0x000000000000000000000000000000000000de03";
const signer = "0x000000000000000000000000000000000000be02";
const source = "0xBA12222222228d8Ba445958a75a0704d566BF2C8";
const balance = (token, account = owner) => node.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [account] });
const allowance = () => node.readContract({ address: usdc, abi: erc20Abi, functionName: "allowance", args: [signer, vault] });
const budget = 10_000_000n;
const net = 9_923_457n; // Fixture for the executable destination amount passed by the SDK.
const buildCalls = async () => fundedCalls({ net, allowance: await allowance(), spender: vault, calls: [vaultDepositCall(net, owner)] });

const checkpoint = await node.snapshot();
try {
  await node.impersonateAccount({ address: owner });
  await node.impersonateAccount({ address: signer });
  await node.impersonateAccount({ address: source });
  await node.setBalance({ address: source, value: 10n ** 18n });
  assert.equal(await balance(vault), 0n);
  assert.equal(await balance(usdc), 0n);
  assert.equal(await node.getBalance({ address: owner }), 0n);
  await sendForkCall(node, source, { to: usdc, data: encodeFunctionData({
    abi: erc20Abi, functionName: "transfer", args: [signer, budget],
  }) });

  const calls = await buildCalls();
  assert.equal(calls.length, 2);
  for (const call of calls) assert.ok(call.data.endsWith(BASE_BUILDER_DATA_SUFFIX.slice(2)));
  await assert.rejects(node.sendTransaction({ account: signer, ...calls[0], gas: 100_000n }), /insufficient funds/i);
  // Fork-only gas for the two accounts standing in for the relayer and the share holder.
  await node.setBalance({address: signer, value: 10n ** 17n});
  await sendForkCall(node, source, { to: owner, value: 1_000_000_000_000_000n });
  const approveHash = await sendForkCall(node, signer, calls[0]);
  assert.equal(await allowance(), net);
  assert.deepEqual(await buildCalls(), [calls[1]]);
  const depositHash = await sendForkCall(node, signer, calls[1]);
  const { logs } = await node.getTransactionReceipt({ hash: depositHash });
  const [deposit] = parseEventLogs({ abi: parseAbi([
    "event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)",
  ]), logs });
  assert.equal(deposit.address.toLowerCase(), vault.toLowerCase());
  assert.equal(deposit.args.sender.toLowerCase(), signer);
  assert.equal(deposit.args.owner.toLowerCase(), owner);
  assert.equal(deposit.args.assets, net);
  const shares = await balance(vault);
  assert.ok(shares > 0n);
  assert.equal(deposit.args.shares, shares);
  assert.equal(await balance(usdc, signer), budget - net);
  assert.equal(await balance(vault, signer), 0n);
  assert.equal(await allowance(), 0n);

  const redeemHash = await sendForkCall(node, owner, { to: vault, data: concatHex([
    encodeFunctionData({ abi: BROKEX_VAULT_ABI, functionName: "redeem", args: [shares, owner, owner] }),
    BASE_BUILDER_DATA_SUFFIX,
  ]) });
  assert.equal(await balance(vault), 0n);
  const finalUsdc = await balance(usdc);
  assert.ok(finalUsdc >= net - 1n);
  console.log({ block, approveHash, depositHash, redeemHash, shares: String(shares), net: String(net), finalUsdc: String(finalUsdc) });
} finally {
  await node.revert({ id: checkpoint });
}
