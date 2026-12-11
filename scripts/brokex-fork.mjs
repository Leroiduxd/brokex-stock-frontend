import assert from "node:assert/strict";
import { createTestClient, http, publicActions, walletActions } from "viem";
import { foundry } from "viem/chains";

export async function openFork(port, block) {
  const client = createTestClient({
    chain: foundry, mode: "anvil",
    transport: http(`http://127.0.0.1:${port}`, { timeout: 180_000, retryCount: 0 }),
  }).extend(publicActions).extend(walletActions);
  const info = await client.request({ method: "anvil_nodeInfo" });
  assert.equal(info.environment.chainId, foundry.id);
  assert.equal(info.forkConfig.forkBlockNumber, block);
  return client;
}

export async function sendForkCall(client, account, call) {
  // Accrued interest can cost more in the mined block than in the estimate.
  const gas = call.gas ?? (await client.estimateGas({ account, ...call })) * 120n / 100n;
  const hash = await client.sendTransaction({
    account, gas, maxPriorityFeePerGas: 100_000n, maxFeePerGas: 20_000_000n, ...call,
  });
  const receipt = await client.waitForTransactionReceipt({ hash });
  assert.equal(receipt.status, "success", `Fork transaction ${hash} reverted at ${call.to} (${call.data?.slice(0, 10) ?? "native"}, ${receipt.gasUsed}/${gas} gas)`);
  return hash;
}
