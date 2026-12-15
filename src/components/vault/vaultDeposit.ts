import { encodeFunctionData, type Address } from "viem";
import { BROKEX_CONTRACTS, BROKEX_VAULT_ABI } from "../../config/brokexContracts";

export function vaultDepositCall(netUsdc: bigint, owner: Address) {
  return {
    to: BROKEX_CONTRACTS.vault,
    data: encodeFunctionData({
      abi: BROKEX_VAULT_ABI,
      functionName: "deposit",
      args: [netUsdc, owner],
    }),
    value: 0n,
  };
}
