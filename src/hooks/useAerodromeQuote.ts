"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { parseAbi } from "viem";
import { usePublicClient } from "wagmi";
import {
  AERODROME_QUOTER_V2_ADDRESS,
  AERODROME_QUOTER_V2_ABI,
  BROKEX_CHAIN_ID,
  BROKEX_CONTRACTS,
} from "../config/brokexContracts";

// dromos-labs/metadex-slipstream-public, deployment-addresses/cl-base.json.
const METAQUOTER = "0x1dDfeC5058180C207F55BB77D95AcDd0d8227868";
const METAQUOTER_ABI = parseAbi([
  "function quoteExactInputSingleV3(address pool, address tokenIn, uint256 amountIn, uint160 sqrtPriceLimitX96) returns (uint256, uint160, uint32)",
]);

export interface AerodromeQuoteParams {
  enabled: boolean;
  side: "long" | "short";
  assetAddress: `0x${string}` | null;
  tickSpacing: number;
  registeredPool?: `0x${string}`;
  usdcAmountRaw: bigint; // usdcToSwap for LONG, targetNotionalUsdc for SHORT
}

export function useAerodromeQuote(params: AerodromeQuoteParams) {
  const publicClient = usePublicClient({ chainId: BROKEX_CHAIN_ID });
  const [debouncedAmount, setDebouncedAmount] = useState(params.usdcAmountRaw);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedAmount(params.usdcAmountRaw), 250);
    return () => clearTimeout(t);
  }, [params.usdcAmountRaw]);

  // The funded preview can use the exact quote already fetched by its call builder.
  const amount = params.registeredPool ? params.usdcAmountRaw : debouncedAmount;
  return useQuery({
    ...aerodromeQuoteOptions(publicClient, { ...params, usdcAmountRaw: amount }),
    enabled: Boolean(params.enabled && params.assetAddress && amount > 0n && publicClient),
  });
}

// The order preview and the executable openLong bound share the exact-input market quote.
export function aerodromeQuoteOptions(
  publicClient: ReturnType<typeof usePublicClient>,
  params: Omit<AerodromeQuoteParams, "enabled">
) {
  return {
    queryKey: ["aerodrome-quote", params.side, params.assetAddress ?? "none", params.tickSpacing, params.registeredPool ?? "default", params.usdcAmountRaw.toString()],
    staleTime: 8_000,
    retry: false as const,
    queryFn: async () => {
      if (!publicClient || !params.assetAddress || params.usdcAmountRaw <= 0n) {
        return { quotedShares: null, insufficientLiquidity: false };
      }
      try {
        if (params.side === "long" && params.registeredPool) {
          const { result: [shares, sqrtPriceAfter] } = await publicClient.simulateContract({
            address: METAQUOTER,
            abi: METAQUOTER_ABI,
            functionName: "quoteExactInputSingleV3",
            args: [params.registeredPool, BROKEX_CONTRACTS.usdc, params.usdcAmountRaw, 0n],
          });
          // With no price limit an exhausted CL pool stops one unit inside a TickMath extreme.
          const exhausted = sqrtPriceAfter === 4295128740n ||
            sqrtPriceAfter === 1461446703485210103287273052203988822378723970341n;
          return { quotedShares: shares, insufficientLiquidity: shares === 0n || exhausted };
        }

        if (params.side === "long") {
          const { result } = await publicClient.simulateContract({
            address: AERODROME_QUOTER_V2_ADDRESS,
            abi: AERODROME_QUOTER_V2_ABI,
            functionName: "quoteExactInputSingle",
            args: [
              {
                tokenIn: BROKEX_CONTRACTS.usdc,
                tokenOut: params.assetAddress,
                amountIn: params.usdcAmountRaw,
                tickSpacing: params.tickSpacing,
                sqrtPriceLimitX96: 0n,
              },
            ],
          });
          return {
            quotedShares: result[0] > 0n ? result[0] : null,
            insufficientLiquidity: result[0] === 0n,
          };
        }

        const { result } = await publicClient.simulateContract({
          address: AERODROME_QUOTER_V2_ADDRESS,
          abi: AERODROME_QUOTER_V2_ABI,
          functionName: "quoteExactOutputSingle",
          args: [
            {
              tokenIn: params.assetAddress,
              tokenOut: BROKEX_CONTRACTS.usdc,
              amount: params.usdcAmountRaw,
              tickSpacing: params.tickSpacing,
              sqrtPriceLimitX96: 0n,
            },
          ],
        });
        return {
          quotedShares: result[0] > 0n ? result[0] : null,
          insufficientLiquidity: result[0] === 0n,
        };
      } catch {
        return { quotedShares: null, insufficientLiquidity: false };
      }
    },
  };
}
