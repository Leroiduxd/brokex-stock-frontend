import type { Call } from "@spicenet-io/spiceflow-ui";
import { concatHex, encodeFunctionData, erc20Abi, type Address } from "viem";
import { BASE_USDC_ADDRESS } from "../config/assets";
import { BASE_BUILDER_DATA_SUFFIX } from "./builderAttribution";

export function fundedCalls({ net, allowance, spender, calls }: {
  net: bigint;
  allowance: bigint;
  spender: Address;
  calls: Call[];
}): Call[] {
  const approval: Call[] = allowance < net ? [{
    to: BASE_USDC_ADDRESS, value: 0n, data: encodeFunctionData({
      abi: erc20Abi, functionName: "approve", args: [spender, net],
    }),
  }] : [];
  return [...approval, ...calls].map(call => BASE_BUILDER_DATA_SUFFIX
    ? { ...call, data: concatHex([call.data, BASE_BUILDER_DATA_SUFFIX]) } : call);
}
