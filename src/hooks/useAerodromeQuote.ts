"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import {
  AERODROME_QUOTER_V2_ADDRESS,
  AERODROME_QUOTER_V2_ABI,
  BROKEX_CHAIN_ID,
  BROKEX_CONTRACTS,
} from "../config/brokexContracts";

export interface AerodromeQuoteParams {
  enabled: boolean;
  side: "long" | "short";
  assetAddress: `0x${string}` | null;
  tickSpacing: number;
  usdcAmountRaw: bigint; // usdcToSwap for LONG, targetNotionalUsdc for SHORT
}

export function useAerodromeQuote(params: AerodromeQuoteParams) {
  const publicClient = usePublicClient({ chainId: BROKEX_CHAIN_ID });
  const [debouncedAmount, setDebouncedAmount] = useState(params.usdcAmountRaw);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedAmount(params.usdcAmountRaw), 250);
    return () => clearTimeout(t);
  }, [params.usdcAmountRaw]);

  return useQuery<{
    quotedShares: bigint | null;
    insufficientLiquidity: boolean;
  }>({
    queryKey: [
      "aerodrome-quote",
      params.side,
      params.assetAddress ?? "none",
      params.tickSpacing,
      debouncedAmount.toString(),
    ],
    enabled: Boolean(
      params.enabled &&
        params.assetAddress &&
        debouncedAmount > 0n &&
        publicClient
    ),
    staleTime: 8_000,
    retry: false,
    queryFn: async () => {
      if (!publicClient || !params.assetAddress || debouncedAmount <= 0n) {
        return { quotedShares: null, insufficientLiquidity: false };
      }
      try {
        if (params.side === "long") {
          const { result } = await publicClient.simulateContract({
            address: AERODROME_QUOTER_V2_ADDRESS,
            abi: AERODROME_QUOTER_V2_ABI,
            functionName: "quoteExactInputSingle",
            args: [
              {
                tokenIn: BROKEX_CONTRACTS.usdc,
                tokenOut: params.assetAddress,
                amountIn: debouncedAmount,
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
              amount: debouncedAmount,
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
  });
}
