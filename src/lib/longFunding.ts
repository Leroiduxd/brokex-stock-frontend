import type { Asset } from "@spicenet-io/spiceflow-ui";
import { encodeFunctionData, formatUnits, isAddressEqual, type Address } from "viem";
import { BROKEX_CHAIN_ID, BROKEX_CONTRACTS, BROKEX_ROUTER_ABI } from "../config/brokexContracts";
import { BPS } from "./brokexMath";

export function openLongCall(
  stock: Address,
  marginUsdc: bigint,
  leverageBps: number,
  sharesOut: bigint,
  slippageBps: number,
  deadline: number
) {
  const minSharesOut = (sharesOut * (BPS - BigInt(slippageBps))) / BPS;
  if (minSharesOut <= 0n) throw new Error("Insufficient Pool Liquidity");
  return {
    to: BROKEX_CONTRACTS.router,
    value: 0n,
    data: encodeFunctionData({
      abi: BROKEX_ROUTER_ABI,
      functionName: "openLong",
      args: [stock, marginUsdc, leverageBps, minSharesOut, deadline],
    }),
  };
}

export function addLongMarginCall(stock: Address, marginUsdc: bigint) {
  return {
    to: BROKEX_CONTRACTS.router,
    value: 0n,
    data: encodeFunctionData({
      abi: BROKEX_ROUTER_ABI,
      functionName: "addLongMargin",
      args: [stock, marginUsdc],
    }),
  };
}

export function stepMarginAmount(current: bigint, balance: bigint, direction: 1 | -1) {
  // Round each milestone once so four clicks reach even an indivisible balance.
  const quarters = [0n, balance / 4n, balance / 2n, (balance * 3n) / 4n, balance];
  if (quarters.includes(current)) {
    return direction === 1
      ? quarters.find(amount => amount > current) ?? balance
      : quarters.reverse().find(amount => amount < current) ?? 0n;
  }

  // Keep the user's offset when stepping from a manually entered amount.
  const next = current + BigInt(direction) * (balance / 4n);
  return next < 0n ? 0n : next > balance ? balance : next;
}

// Preserve Brokex's dollar shortcuts while the editable field is denominated
// in the selected token. Only the SDK quote determines the executable margin.
export function marginPresetInput(dollars: number, source: Asset | null) {
  if (!source) return null;
  if (source.chainId === BROKEX_CHAIN_ID && isAddressEqual(source.address, BROKEX_CONTRACTS.usdc)) {
    return String(dollars);
  }
  if (source.priceStatus === "unavailable" || source.priceStatus === "stale" || !Number.isFinite(source.balanceUsd)) return null;
  const portfolioMicroUsd = BigInt(Math.round(source.balanceUsd * 1_000_000));
  if (source.balance <= 0n || portfolioMicroUsd <= 0n) return null;
  const units = BigInt(dollars) * 1_000_000n * source.balance / portfolioMicroUsd;
  return units > 0n ? formatUnits(units, source.decimals) : null;
}
