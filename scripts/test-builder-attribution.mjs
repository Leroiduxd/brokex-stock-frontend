import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createWalletClient, custom, decodeFunctionData, encodeFunctionData } from "viem";
import { base } from "viem/chains";
import { Attribution } from "ox/erc8021";

const require = createRequire(import.meta.url);
const builderAttr = require("/tmp/brokex-attr-test/lib/builderAttribution.js");
const contracts = require("/tmp/brokex-attr-test/config/brokexContracts.js");

const EXPECTED_CODE = "bc_68qzrjkq";
const EXPECTED_SUFFIX = Attribution.toDataSuffix({ codes: [EXPECTED_CODE] });
const EXPECTED_SUFFIX_NO_0X = EXPECTED_SUFFIX.slice(2).toLowerCase();

// 1. Verify env/config & ERC-8021 suffix generation
assert.equal(builderAttr.BASE_BUILDER_CODE, EXPECTED_CODE);
assert.equal(builderAttr.BASE_BUILDER_DATA_SUFFIX, EXPECTED_SUFFIX);
assert.equal(
  EXPECTED_SUFFIX,
  "0x62635f3638717a726a6b710b0080218021802180218021802180218021"
);
console.log("PASS [1] Official ERC-8021 suffix verified:", EXPECTED_SUFFIX);

// 2. Capture eth_sendTransaction calldata via Viem writeContract for all Brokex flows
const captured = [];
const mockProvider = {
  async request({ method, params }) {
    if (method === "eth_chainId") return "0x2105"; // 8453 (Base)
    if (method === "eth_accounts") return ["0x1111111111111111111111111111111111111111"];
    if (method === "eth_sendTransaction") {
      captured.push(params[0]);
      return "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    }
    throw new Error(`Unexpected RPC method: ${method}`);
  },
};

const walletClient = createWalletClient({
  account: "0x1111111111111111111111111111111111111111",
  chain: base,
  transport: custom(mockProvider),
});

const ASSET = "0xb20000000000000000000078ee7ce2fE4908108C";
const OWNER = "0x1111111111111111111111111111111111111111";

const txCases = [
  {
    name: "USDC.approve (Router)",
    address: contracts.BROKEX_CONTRACTS.usdc,
    abi: contracts.ERC20_ABI,
    functionName: "approve",
    args: [contracts.BROKEX_CONTRACTS.router, 100_000_000n],
  },
  {
    name: "BrokexRouter.openLong",
    address: contracts.BROKEX_CONTRACTS.router,
    abi: contracts.BROKEX_ROUTER_ABI,
    functionName: "openLong",
    args: [ASSET, 100_000_000n, 15000, 100_000_000n, 1800000000],
  },
  {
    name: "BrokexRouter.closeLong",
    address: contracts.BROKEX_CONTRACTS.router,
    abi: contracts.BROKEX_ROUTER_ABI,
    functionName: "closeLong",
    args: [ASSET, 50_000_000n, 60_000_000n, 1800000000],
  },
  {
    name: "BrokexRouter.addLongMargin",
    address: contracts.BROKEX_CONTRACTS.router,
    abi: contracts.BROKEX_ROUTER_ABI,
    functionName: "addLongMargin",
    args: [ASSET, 25_000_000n],
  },
  {
    name: "BrokexRouter.createLimitOpenOrder",
    address: contracts.BROKEX_CONTRACTS.router,
    abi: contracts.BROKEX_ROUTER_ABI,
    functionName: "createLimitOpenOrder",
    args: [ASSET, true, 100_000_000n, 15000, 130_000000000000000000n, 0],
  },
  {
    name: "BrokexRouter.createCloseOrder",
    address: contracts.BROKEX_CONTRACTS.router,
    abi: contracts.BROKEX_ROUTER_ABI,
    functionName: "createCloseOrder",
    args: [ASSET, 4, 50_000_000n, 120_000000000000000000n, 200, 0],
  },
  {
    name: "BrokexRouter.cancelOrder",
    address: contracts.BROKEX_CONTRACTS.router,
    abi: contracts.BROKEX_ROUTER_ABI,
    functionName: "cancelOrder",
    args: [42n],
  },
  {
    name: "BrokexVault.deposit",
    address: contracts.BROKEX_CONTRACTS.vault,
    abi: contracts.BROKEX_VAULT_ABI,
    functionName: "deposit",
    args: [100_000_000n, OWNER],
  },
  {
    name: "BrokexVault.mint",
    address: contracts.BROKEX_CONTRACTS.vault,
    abi: contracts.BROKEX_VAULT_ABI,
    functionName: "mint",
    args: [100_000_000_000n, OWNER],
  },
  {
    name: "BrokexVault.withdraw",
    address: contracts.BROKEX_CONTRACTS.vault,
    abi: contracts.BROKEX_VAULT_ABI,
    functionName: "withdraw",
    args: [50_000_000n, OWNER, OWNER],
  },
  {
    name: "BrokexVault.redeem",
    address: contracts.BROKEX_CONTRACTS.vault,
    abi: contracts.BROKEX_VAULT_ABI,
    functionName: "redeem",
    args: [50_000_000_000n, OWNER, OWNER],
  },
  {
    name: "BrokexVault.requestRedeem",
    address: contracts.BROKEX_CONTRACTS.vault,
    abi: contracts.BROKEX_VAULT_ABI,
    functionName: "requestRedeem",
    args: [50_000_000_000n],
  },
  {
    name: "BrokexVault.claimWithdrawal",
    address: contracts.BROKEX_CONTRACTS.vault,
    abi: contracts.BROKEX_VAULT_ABI,
    functionName: "claimWithdrawal",
    args: [],
  },
];

for (const tc of txCases) {
  const beforeLen = captured.length;
  const req = builderAttr.withBuilderAttribution({
    address: tc.address,
    abi: tc.abi,
    functionName: tc.functionName,
    args: tc.args,
  });
  await walletClient.writeContract(req);
  assert.equal(captured.length, beforeLen + 1, `${tc.name} must emit 1 tx`);
  const txData = captured[captured.length - 1].data.toLowerCase();

  // Verify original ABI calldata is at the start
  const baseCalldata = encodeFunctionData({
    abi: tc.abi,
    functionName: tc.functionName,
    args: tc.args,
  }).toLowerCase();
  assert.equal(txData, `${baseCalldata}${EXPECTED_SUFFIX_NO_0X}`, `${tc.name} calldata must equal ABI + ERC-8021 suffix`);

  // Decode ABI function + args from the front
  const decodedAbi = decodeFunctionData({
    abi: tc.abi,
    data: txData,
  });
  assert.equal(decodedAbi.functionName, tc.functionName);

  // Decode ERC-8021 attribution from calldata tail
  const parsedAttr = Attribution.fromData(txData);
  assert.deepEqual(parsedAttr?.codes, [EXPECTED_CODE], `${tc.name} must decode builder code ${EXPECTED_CODE}`);
  console.log(`PASS [${tc.name}] -> calldata suffix verified & Attribution.fromData() = ${JSON.stringify(parsedAttr)}`);
}

console.log(`ALL ${txCases.length} ERC-8021 CALLDATA ATTRIBUTION TESTS PASSED!`);
