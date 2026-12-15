"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUnits, parseUnits } from "viem";
import type { TradeSide } from "./TradingDrawer";
import type { TxStage } from "../hooks/useBrokexTransactions";
import { usePublicClient } from "wagmi";
import { useQueryClient } from "@tanstack/react-query";
import { BROKEX_CHAIN_ID, BROKEX_CONTRACTS } from "../config/brokexContracts";
import { openLongCall, stepMarginAmount } from "../lib/longFunding";
import { useBrokexFunding } from "./funding/BrokexFunding";
import { aerodromeQuoteOptions, useAerodromeQuote } from "../hooks/useAerodromeQuote";
import {
  BPS,
  computeLongOpenPreview,
  computeMaxLongMarginFromVault,
  computeMaxLongNotionalFromVault,
  computeShortOpenPreview,
} from "../lib/brokexMath";

export interface ProtocolMarketParams {
  assetAddress: `0x${string}` | null;
  assetDecimals: number;
  poolTickSpacing: number;
  pool?: `0x${string}`;
  active: boolean;
  opensPaused: boolean;
  longEnabled: boolean;
  shortEnabled: boolean;
  minLeverageBps: number;
  maxLongLeverageBps: number;
  maxShortLeverageBps: number;
  longMaxLtvBps: number;
  longLiqLtvBps: number;
  shortLiqMarginBps: number;
  longOpenFeeBps: number;
  shortOpenFeeBps: number;
  longAprBps: number;
  shortAprBps: number;
  maxShortBorrowBps: number;
  maxDeviationBps: number;
}

interface OrderPanelProps {
  ticker: string;
  tokenSymbol: string;
  side: TradeSide;
  onSideChange: (side: TradeSide) => void;
  poolPrice: number | null;
  riskPrice18Raw: bigint | null;
  chainlinkPrice18Raw: bigint | null;
  availableBalanceRaw: bigint | null;
  availableVaultLiquidityRaw: bigint;
  availableSharesForShortRaw: bigint;
  totalLongSharesRaw: bigint;
  totalBorrowedSharesRaw: bigint;
  embeddedLong?: { rawShares?: bigint; rawDebtUsdc?: bigint };
  existingLongSharesRaw?: bigint;
  existingLongDebtUsdcRaw?: bigint;
  isConnected: boolean;
  marketParams: ProtocolMarketParams;
  txStage?: TxStage;
  txHash?: `0x${string}` | null;
  txError?: string | null;
  onLongConfirmed: (txHash: string) => Promise<void>;
  onSubmitOrder: (params: {
    side: TradeSide;
    orderType: "Market" | "Limit";
    marginUsdcRaw: bigint;
    leverageBps: number;
    slippageBoundRaw: bigint;
    limitPrice18?: bigint;
  }) => void;
}

interface StepperNumberInputProps {
  value: string;
  onChange: (value: string) => void;
  step: number | { balance: bigint; decimals: number };
  buttonStep?: number;
  decimals?: number;
  min?: number;
}

function StepperNumberInput({
  value,
  onChange,
  step,
  buttonStep,
  decimals = 0,
  min = 0,
}: StepperNumberInputProps) {
  const amount = typeof step === "number" ? 0n : safeParseUnits(value, step.decimals);
  const atMax = typeof step !== "number" && amount >= step.balance;
  const atMin = typeof step !== "number" && amount === 0n;
  const adjust = (dir: 1 | -1) => {
    if (typeof step !== "number") {
      if (dir === 1 ? atMax : atMin) return;
      onChange(formatUnits(stepMarginAmount(amount, step.balance, dir), step.decimals));
      return;
    }
    const delta = buttonStep ?? step;
    const current = Number(value) || 0;
    const next = Math.max(min, current + dir * delta);
    onChange(
      decimals > 0
        ? next.toFixed(decimals)
        : String(Math.round(next * 10000) / 10000)
    );
  };

  return (
    <div className="flex items-center h-[40px] rounded-lg bg-[#15171b] border border-white/[0.08] focus-within:border-white/[0.22] overflow-hidden transition-colors">
      <input
        type="number"
        min={min}
        step={typeof step === "number" ? step : "any"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (typeof step === "number" || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
          e.preventDefault();
          adjust(e.key === "ArrowUp" ? 1 : -1);
        }}
        className="w-full h-full bg-transparent pl-3.5 pr-2 font-mono-num text-[13.5px] text-[#f1f3f5] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <div className="flex flex-col justify-center gap-px py-1.5 pr-1.5 shrink-0">
        <button
          type="button"
          onClick={() => adjust(1)}
          disabled={atMax}
          aria-label="Increase value"
          className="w-5 h-[13.5px] rounded-t-[4px] bg-[#1e2127] hover:bg-[#2a2e36] border border-white/[0.06] flex items-center justify-center text-[#e8e8e6]/55 hover:text-[#f1f3f5] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <svg
            className="w-2.5 h-2.5"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 7.5L6 4.5L9 7.5" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => adjust(-1)}
          disabled={atMin}
          aria-label="Decrease value"
          className="w-5 h-[13.5px] rounded-b-[4px] bg-[#1e2127] hover:bg-[#2a2e36] border border-white/[0.06] flex items-center justify-center text-[#e8e8e6]/55 hover:text-[#f1f3f5] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <svg
            className="w-2.5 h-2.5"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 4.5L6 7.5L9 4.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function safeParseUnits(val: string, decimals: number): bigint {
  const trimmed = val.trim();
  if (!trimmed || Number.isNaN(Number(trimmed)) || Number(trimmed) <= 0) {
    return 0n;
  }
  try {
    const [whole, frac = ""] = trimmed.split(".");
    const clean = `${whole || "0"}.${frac.slice(0, decimals)}`;
    return parseUnits(clean, decimals);
  } catch {
    return 0n;
  }
}

export function OrderPanel({
  ticker,
  tokenSymbol,
  side,
  onSideChange,
  poolPrice,
  riskPrice18Raw,
  chainlinkPrice18Raw,
  availableBalanceRaw,
  availableVaultLiquidityRaw,
  availableSharesForShortRaw,
  totalLongSharesRaw,
  totalBorrowedSharesRaw,
  embeddedLong,
  existingLongSharesRaw = 0n,
  existingLongDebtUsdcRaw = 0n,
  isConnected,
  marketParams,
  txStage = "idle",
  txHash,
  onLongConfirmed,
  onSubmitOrder,
}: OrderPanelProps) {
  const [orderType, setOrderType] = useState<"Market" | "Limit">("Market");
  const [marginInput, setMarginInput] = useState("0");
  const [leverage, setLeverage] = useState(1.5);
  const [limitPrice, setLimitPrice] = useState("");
  const [slippageBps, setSlippageBps] = useState<number>(100); // 1.00% default
  const [slippageOpen, setSlippageOpen] = useState(false);
  const [customSlippageInput, setCustomSlippageInput] = useState("1");
  const slippageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = Number(window.localStorage.getItem("brokex_slippage_bps"));
    if (Number.isFinite(saved) && saved >= 10 && saved <= 2000) {
      const clamped = Math.round(saved);
      setSlippageBps(clamped);
      setCustomSlippageInput((clamped / 100).toString());
    }
  }, []);

  useEffect(() => {
    if (!slippageOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        slippageRef.current &&
        !slippageRef.current.contains(e.target as Node)
      ) {
        setSlippageOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSlippageOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [slippageOpen]);

  const updateSlippageBps = (bps: number) => {
    const clamped = Math.min(2000, Math.max(10, Math.round(bps)));
    setSlippageBps(clamped);
    setCustomSlippageInput((clamped / 100).toString());
    if (typeof window !== "undefined") {
      window.localStorage.setItem("brokex_slippage_bps", String(clamped));
    }
  };

  const minLev = Math.max(1.1, marketParams.minLeverageBps / 10_000);
  const maxLev =
    side === "long"
      ? Math.max(minLev, marketParams.maxLongLeverageBps / 10_000)
      : Math.max(minLev, marketParams.maxShortLeverageBps / 10_000);

  useEffect(() => {
    setLeverage((prev) => Math.min(maxLev, Math.max(minLev, prev)));
  }, [minLev, maxLev, ticker]);

  const refPrice18 = useMemo(() => {
    if (riskPrice18Raw != null && riskPrice18Raw > 0n) return riskPrice18Raw;
    if (poolPrice != null && poolPrice > 0) {
      return safeParseUnits(poolPrice.toFixed(6), 18);
    }
    return 0n;
  }, [riskPrice18Raw, poolPrice]);

  const refPriceNum =
    refPrice18 > 0n ? Number(formatUnits(refPrice18, 18)) : poolPrice ?? 0;

  useEffect(() => {
    if (refPriceNum > 0) {
      setLimitPrice(refPriceNum.toFixed(2));
    }
  }, [ticker, refPriceNum]);

  const leverageBps = BigInt(Math.round(leverage * 10_000));


  const execRefPrice18 =
    orderType === "Limit"
      ? safeParseUnits(limitPrice, 18) || refPrice18
      : refPrice18;

  const longParams = useMemo(() => ({
    leverageBps,
    assetDecimals: marketParams.assetDecimals,
    longOpenFeeBps: BigInt(marketParams.longOpenFeeBps),
    longMaxLtvBps: BigInt(marketParams.longMaxLtvBps),
    longLiqLtvBps: BigInt(marketParams.longLiqLtvBps),
    spotPrice18: execRefPrice18,
  }), [leverageBps, marketParams, execRefPrice18]);

  const publicClient = usePublicClient({ chainId: BROKEX_CHAIN_ID });
  const queryClient = useQueryClient();
  const marketLong = side === "long" && orderType === "Market";
  const buildCalls = useCallback(async (amount: bigint) => {
    if (!marketParams.assetAddress || !marketParams.pool || !publicClient) throw new Error("Market not available");
    const preview = computeLongOpenPreview({ ...longParams, marginUsdc: amount });
    const marketQuote = await queryClient.fetchQuery(aerodromeQuoteOptions(publicClient, {
      assetAddress: marketParams.assetAddress,
      side: "long",
      tickSpacing: marketParams.poolTickSpacing,
      registeredPool: marketParams.pool,
      usdcAmountRaw: preview.usdcToSwap,
    }));
    if (marketQuote.insufficientLiquidity) throw new Error("Insufficient Pool Liquidity");
    return [openLongCall(
      marketParams.assetAddress, amount, Number(leverageBps),
      marketQuote.quotedShares ?? preview.sharesReceived, slippageBps,
      Math.floor(Date.now() / 1000) + 600
    )];
  }, [marketParams.assetAddress, marketParams.pool, marketParams.poolTickSpacing, publicClient, queryClient, longParams, leverageBps, slippageBps]);

  const funding = useBrokexFunding({
    enabled: marketLong && Boolean(marketParams.assetAddress && marketParams.pool),
    actionKey: `open-long-${marketParams.assetAddress}`,
    quoteScope: `${marketParams.assetAddress}:${marketParams.pool}:${leverageBps}:${slippageBps}`,
    amount: marginInput,
    onAssetChange: () => setMarginInput("0"),
    spender: BROKEX_CONTRACTS.router,
    buildCalls,
    onConfirmed: onLongConfirmed,
  });
  const fundedLong = marketLong && funding.configured;
  const visibleHash = fundedLong ? funding.confirmedHash : txHash;
  const marginUsdcRaw = fundedLong ? funding.netAmount ?? 0n : safeParseUnits(marginInput, 6);
  const preLong = useMemo(() =>
    computeLongOpenPreview({ ...longParams, marginUsdc: marginUsdcRaw }),
    [longParams, marginUsdcRaw]
  );

  const preShort = useMemo(
    () =>
      computeShortOpenPreview({
        marginUsdc: marginUsdcRaw,
        leverageBps,
        assetDecimals: marketParams.assetDecimals,
        shortOpenFeeBps: BigInt(marketParams.shortOpenFeeBps),
        shortLiqMarginBps: BigInt(marketParams.shortLiqMarginBps),
        spotPrice18: execRefPrice18,
      }),
    [marginUsdcRaw, leverageBps, marketParams, execRefPrice18]
  );

  const quoteQuery = useAerodromeQuote({
    enabled:
      orderType === "Market" &&
      Boolean(marketParams.assetAddress) &&
      (!fundedLong || Boolean(marketParams.pool)) &&
      marketParams.active &&
      marginUsdcRaw > 0n,
    side,
    assetAddress: marketParams.assetAddress,
    tickSpacing: marketParams.poolTickSpacing,
    registeredPool: fundedLong ? marketParams.pool : undefined,
    usdcAmountRaw:
      side === "long" ? preLong.usdcToSwap : preShort.targetNotionalUsdc,
  });

  const embeddedPosition = fundedLong && funding.embeddedExecution;
  const longPreview = useMemo(
    () =>
      computeLongOpenPreview({
        marginUsdc: marginUsdcRaw,
        ...longParams,
        quotedSharesOut:
          orderType === "Market" ? quoteQuery.data?.quotedShares : null,
        existingShares: embeddedPosition ? embeddedLong?.rawShares ?? 0n : existingLongSharesRaw,
        existingDebtUsdc: embeddedPosition ? embeddedLong?.rawDebtUsdc ?? 0n : existingLongDebtUsdcRaw,
      }),
    [
      marginUsdcRaw,
      longParams,
      orderType,
      quoteQuery.data?.quotedShares,
      embeddedPosition, embeddedLong,
      existingLongSharesRaw,
      existingLongDebtUsdcRaw,
    ]
  );

  const shortPreview = useMemo(
    () =>
      computeShortOpenPreview({
        marginUsdc: marginUsdcRaw,
        leverageBps,
        assetDecimals: marketParams.assetDecimals,
        shortOpenFeeBps: BigInt(marketParams.shortOpenFeeBps),
        shortLiqMarginBps: BigInt(marketParams.shortLiqMarginBps),
        spotPrice18: execRefPrice18,
        quotedSharesIn:
          orderType === "Market" ? quoteQuery.data?.quotedShares : null,
      }),
    [
      marginUsdcRaw,
      leverageBps,
      marketParams,
      execRefPrice18,
      orderType,
      quoteQuery.data?.quotedShares,
    ]
  );

  // Protocol Liquidity Bounds
  const maxMarginFromVault = useMemo(
    () => computeMaxLongMarginFromVault(availableVaultLiquidityRaw, leverageBps),
    [availableVaultLiquidityRaw, leverageBps]
  );

  const maxLongNotionalRaw =
    maxMarginFromVault != null
      ? computeMaxLongNotionalFromVault(maxMarginFromVault, leverageBps)
      : null;

  const maxShortNotionalRaw = useMemo(() => {
    if (availableSharesForShortRaw === 0n || execRefPrice18 === 0n) return 0n;
    const scale = 10n ** BigInt(18 + marketParams.assetDecimals - 6);
    return (availableSharesForShortRaw * execRefPrice18) / scale;
  }, [availableSharesForShortRaw, execRefPrice18, marketParams.assetDecimals]);

  // Dynamic MAX button: min(walletUsdcBalance, maxProtocolMargin)
  const effectiveMaxMarginRaw = useMemo(() => {
    if (side === "long") {
      if (availableBalanceRaw == null) return maxMarginFromVault;
      if (maxMarginFromVault == null) return availableBalanceRaw;
      return availableBalanceRaw < maxMarginFromVault
        ? availableBalanceRaw
        : maxMarginFromVault;
    }
    const maxShortMargin =
      leverageBps > 0n ? (maxShortNotionalRaw * BPS) / leverageBps : 0n;
    if (availableBalanceRaw == null) return maxShortMargin;
    return availableBalanceRaw < maxShortMargin
      ? availableBalanceRaw
      : maxShortMargin;
  }, [side, availableBalanceRaw, maxMarginFromVault, maxShortNotionalRaw, leverageBps]);

  // Oracle deviation check (Chainlink vs Risk/Exec price)
  const oracleDeviationExceeded = useMemo(() => {
    if (
      chainlinkPrice18Raw == null ||
      chainlinkPrice18Raw === 0n ||
      execRefPrice18 === 0n ||
      marketParams.maxDeviationBps <= 0
    ) {
      return false;
    }
    const diff =
      execRefPrice18 > chainlinkPrice18Raw
        ? execRefPrice18 - chainlinkPrice18Raw
        : chainlinkPrice18Raw - execRefPrice18;
    const devBps = (diff * BPS) / chainlinkPrice18Raw;
    return devBps > BigInt(marketParams.maxDeviationBps);
  }, [chainlinkPrice18Raw, execRefPrice18, marketParams.maxDeviationBps]);

  // Validation & Error Messages
  const validationError = useMemo(() => {
    if (!marketParams.active || marketParams.opensPaused) {
      return "Market not available";
    }
    if (side === "long" && !marketParams.longEnabled) {
      return "Market not available";
    }
    if (side === "short" && !marketParams.shortEnabled) {
      return "Short trading disabled";
    }
    if (leverageBps > BigInt(side === "long" ? marketParams.maxLongLeverageBps : marketParams.maxShortLeverageBps)) {
      return "Maximum leverage exceeded";
    }
    if (marginUsdcRaw <= 0n) return null;

    if (
      !fundedLong && isConnected &&
      availableBalanceRaw != null &&
      marginUsdcRaw > availableBalanceRaw
    ) {
      return "Insufficient balance";
    }

    if (side === "long") {
      if (longPreview.marginTooSmallForFee) {
        return "Margin too small for fee";
      }
      if (longPreview.ltvExceedsMax) {
        return "Max LTV exceeded";
      }
      if (
        orderType === "Market" &&
        longPreview.borrowedUsdc > availableVaultLiquidityRaw
      ) {
        return "Insufficient Vault Liquidity";
      }
      if (orderType === "Market" && quoteQuery.data?.insufficientLiquidity) {
        return "Insufficient Pool Liquidity";
      }
      if (orderType === "Market" && longPreview.priceImpactBps > 500n) {
        return "Price impact too high";
      }
    } else {
      if (shortPreview.marginTooSmallForFee) {
        return "Margin too small for fee";
      }
      if (
        orderType === "Market" &&
        shortPreview.sharesBorrowed > availableSharesForShortRaw
      ) {
        return "Insufficient Borrow Liquidity";
      }
      if (orderType === "Market" && quoteQuery.data?.insufficientLiquidity) {
        return "Insufficient Pool Liquidity";
      }
    }

    if (orderType === "Market" && oracleDeviationExceeded) {
      return "Oracle validation failed";
    }

    return null;
  }, [
    marketParams,
    side,
    leverageBps,
    marginUsdcRaw,
    isConnected,
    fundedLong,
    availableBalanceRaw,
    longPreview,
    shortPreview,
    orderType,
    availableVaultLiquidityRaw,
    availableSharesForShortRaw,
    quoteQuery.data?.insufficientLiquidity,
    oracleDeviationExceeded,
  ]);

  const isTxBusy =
    txStage === "switching_chain" ||
    txStage === "approving" ||
    txStage === "awaiting_signature" ||
    txStage === "confirming";

  const marketAvailable = marketParams.active && marketParams.longEnabled && !marketParams.opensPaused;
  const previewReady = marginUsdcRaw > 0n && execRefPrice18 > 0n && validationError === null;
  const canSubmit = !isTxBusy && (fundedLong
    ? !funding.busy && funding.canExecute && (funding.canRetry ? marketAvailable : previewReady)
    : previewReady);

  // Slippage-adjusted bound (minSharesOut for LONG, maxSharesIn for SHORT)
  const slippageBoundRaw = useMemo(() => {
    if (side === "long") {
      return (
        (longPreview.sharesReceived * BigInt(10_000 - slippageBps)) / BPS
      );
    }
    return (
      (shortPreview.sharesBorrowed * BigInt(10_000 + slippageBps) + BPS - 1n) /
      BPS
    );
  }, [side, longPreview.sharesReceived, shortPreview.sharesBorrowed, slippageBps]);

  const leverageTicks = useMemo(() => {
    const list: number[] = [];
    const steps = Math.round((maxLev - minLev) / 0.1);
    for (let i = 0; i <= steps; i++) {
      list.push(Number((minLev + i * 0.1).toFixed(1)));
    }
    return list.length >= 2 ? list : [1.0, 2.0];
  }, [minLev, maxLev]);

  const leveragePct =
    maxLev > minLev ? ((leverage - minLev) / (maxLev - minLev)) * 100 : 0;

  const activePreview = side === "long" ? longPreview : shortPreview;
  const estSizeNum = Number(
    formatUnits(
      side === "long"
        ? longPreview.grossNotionalUsdc
        : shortPreview.targetNotionalUsdc,
      6
    )
  );
  const estSharesNum = Number(
    formatUnits(
      side === "long"
        ? longPreview.sharesReceived
        : shortPreview.sharesBorrowed,
      marketParams.assetDecimals
    )
  );
  const execPriceNum =
    activePreview.execPrice18 > 0n
      ? Number(formatUnits(activePreview.execPrice18, 18))
      : 0;
  const feeNum = Number(formatUnits(activePreview.openFeeUsdc, 6));
  const liqPriceNum =
    activePreview.liquidationPrice18 != null
      ? Number(formatUnits(activePreview.liquidationPrice18, 18))
      : null;

  const activeFeeBps =
    side === "long"
      ? marketParams.longOpenFeeBps
      : marketParams.shortOpenFeeBps;

  const summaryRows: Array<{
    label: string;
    value: string;
    highlight?: boolean;
    tone?: "danger" | "positive";
  }> = [
    {
      label: "Total Exposure",
      value: estSizeNum > 0 ? `$${estSizeNum.toFixed(2)}` : "-",
      highlight: true,
    },
    {
      label: "Est. Shares",
      value:
        estSharesNum > 0 ? `${estSharesNum.toFixed(4)} ${tokenSymbol}` : "-",
    },
    {
      label: "Est. Liquidation",
      value: liqPriceNum != null ? `$${liqPriceNum.toFixed(2)}` : "-",
      tone: "danger",
    },
    {
      label: `Trading Fee (${(activeFeeBps / 100).toFixed(2)}%)`,
      value: feeNum > 0 ? `$${feeNum.toFixed(2)}` : "-",
    },
  ];

  return (
    <div className="rounded-xl bg-[#1b1d21]">
      <div className="p-3.5 space-y-3.5">
        {/* MARKET / LIMIT + Discreet BUY / SELL */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-md bg-[#15171b] p-0.5">
            {(["MARKET", "LIMIT"] as const).map((t) => {
              const active =
                (t === "MARKET" && orderType === "Market") ||
                (t === "LIMIT" && orderType === "Limit");
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    setOrderType(t === "MARKET" ? "Market" : "Limit")
                  }
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#27292d] text-[#f1f3f5]"
                      : "text-[#e8e8e6]/50 hover:text-[#e8e8e6]"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center rounded-md bg-[#15171b] p-0.5">
            <button
              type="button"
              disabled={!marketParams.longEnabled}
              onClick={() => onSideChange("long")}
              title={
                !marketParams.longEnabled
                  ? "LONG not enabled on this market"
                  : "Open LONG"
              }
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                !marketParams.longEnabled
                  ? "text-[#e8e8e6]/25 cursor-not-allowed"
                  : side === "long"
                  ? "bg-[#27292d] text-[#549e55] cursor-pointer"
                  : "text-[#e8e8e6]/45 hover:text-[#e8e8e6] cursor-pointer"
              }`}
            >
              BUY
            </button>
            <button
              type="button"
              disabled={!marketParams.shortEnabled}
              onClick={() => onSideChange("short")}
              title={
                !marketParams.shortEnabled
                  ? "SHORT disabled at launch"
                  : "Open SHORT"
              }
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                !marketParams.shortEnabled
                  ? "text-[#e8e8e6]/25 cursor-not-allowed"
                  : side === "short"
                  ? "bg-[#27292d] text-[#db6973] cursor-pointer"
                  : "text-[#e8e8e6]/45 hover:text-[#e8e8e6] cursor-pointer"
              }`}
            >
              SELL
            </button>
          </div>
        </div>

        {/* LIMIT Price */}
        {orderType === "Limit" && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[#e8e8e6]/55">
              <span>Limit Price (USD)</span>
              <span className="font-mono-num">
                Risk {refPriceNum > 0 ? `$${refPriceNum.toFixed(2)}` : "-"}
              </span>
            </div>
            <StepperNumberInput
              value={limitPrice}
              onChange={setLimitPrice}
              step={0.01}
              buttonStep={0.5}
              decimals={2}
              min={0}
            />
          </div>
        )}

        {/* Margin (USDC) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#e8e8e6]/55">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              {fundedLong ? <>Margin {funding.selector}</> : "Margin (USDC)"}
            </span>
            <span className="font-mono-num shrink-0 text-right">
              {fundedLong && funding.netAmount != null && <span className="block">${formatUnits(funding.netAmount, 6)}</span>}
              Exposure {estSizeNum > 0 ? `$${estSizeNum.toFixed(2)}` : "-"}
            </span>
          </div>
          <StepperNumberInput
            value={marginInput}
            onChange={setMarginInput}
            step={{
              balance: (fundedLong ? funding.asset?.balance : availableBalanceRaw) ?? 0n,
              decimals: fundedLong ? funding.asset?.decimals ?? 6 : 6,
            }}
            min={0}
          />
        </div>

        {/* Leverage Slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#e8e8e6]/55">Leverage</span>
            <span className="font-mono-num font-medium text-[#f1f3f5]">
              {leverage.toFixed(1)}x
            </span>
          </div>
          <input
            type="range"
            min={minLev}
            max={maxLev}
            step={0.1}
            value={leverage}
            onChange={(e) => setLeverage(Number(e.target.value))}
            style={{
              background: `linear-gradient(to right, #4a505c 0%, #4a505c ${leveragePct}%, #272a30 ${leveragePct}%, #272a30 100%)`,
            }}
            className="w-full h-[4px] rounded-[3px] appearance-none cursor-pointer block focus:outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-[4px] [&::-webkit-slider-thumb]:bg-[#7b828f] hover:[&::-webkit-slider-thumb]:bg-[#9aa1ae] [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-[#15171b] [&::-webkit-slider-thumb]:transition-colors [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-[4px] [&::-moz-range-thumb]:bg-[#7b828f] [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-[#15171b]"
          />
          <div className="relative mx-[6px] h-7">
            {leverageTicks.map((v, i) => {
              const isSelected = Math.abs(leverage - v) < 0.05;
              const pct =
                leverageTicks.length > 1
                  ? (i / (leverageTicks.length - 1)) * 100
                  : 0;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setLeverage(v)}
                  style={{ left: `${pct}%` }}
                  className="absolute top-0 -translate-x-1/2 flex flex-col items-center gap-1 cursor-pointer group"
                  title={`${v.toFixed(1)}x`}
                >
                  <span
                    className={`w-[1.5px] transition-colors ${
                      isSelected
                        ? "h-2 bg-[#f1f3f5]"
                        : "h-1.5 bg-white/25 group-hover:bg-white/55"
                    }`}
                  />
                  <span
                    className={`text-[9.5px] font-mono-num leading-none transition-colors ${
                      isSelected
                        ? "text-[#f1f3f5] font-medium"
                        : "text-[#e8e8e6]/45 group-hover:text-[#e8e8e6]/80"
                    }`}
                  >
                    {v.toFixed(1)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hairline Pre-Trade Summary */}
        <div className="divide-y divide-white/[0.06] border-t border-white/[0.07] pt-1">
          {summaryRows.map((row, idx) => {
            const isFeeRow = idx === summaryRows.length - 1;
            return (
              <div
                key={row.label}
                className="flex items-center justify-between gap-2 py-[5px] text-[11.5px]"
              >
                {isFeeRow ? (
                  <div
                    className="flex items-center gap-1.5 text-[#e8e8e6]/55 relative"
                    ref={slippageRef}
                  >
                    <span>{row.label}</span>
                    <span className="text-[#e8e8e6]/25">·</span>
                    <button
                      type="button"
                      onClick={() => setSlippageOpen((v) => !v)}
                      aria-label="Slippage settings"
                      title={`Max slippage: ${(slippageBps / 100).toFixed(1)}%`}
                      className={`font-mono-num text-[10.5px] transition-colors cursor-pointer border-b border-dashed ${
                        slippageOpen
                          ? "text-[#f1f3f5] border-white/40"
                          : "text-[#e8e8e6]/45 hover:text-[#e8e8e6]/80 border-white/15"
                      }`}
                    >
                      Slip {(slippageBps / 100).toFixed(1)}%
                    </button>

                    {slippageOpen && (
                      <div className="absolute left-0 bottom-full mb-1.5 z-30 w-48 rounded-lg bg-[#15171b] border border-white/[0.1] p-2 shadow-xl space-y-1.5">
                        <div className="flex items-center justify-between text-[10.5px] px-0.5">
                          <span className="text-[#e8e8e6]/55">Max Slippage</span>
                          <span className="font-mono-num text-[#f1f3f5]">
                            {(slippageBps / 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {[50, 100, 200].map((bps) => (
                            <button
                              key={bps}
                              type="button"
                              onClick={() => {
                                updateSlippageBps(bps);
                                setSlippageOpen(false);
                              }}
                              className={`h-[24px] rounded text-[10px] font-mono-num transition-colors cursor-pointer ${
                                slippageBps === bps
                                  ? "bg-[#27292d] text-[#f1f3f5]"
                                  : "bg-[#1b1d21] text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
                              }`}
                            >
                              {(bps / 100).toFixed(1)}%
                            </button>
                          ))}
                          <div className="relative flex items-center">
                            <input
                              type="number"
                              min="0.1"
                              max="20"
                              step="0.1"
                              value={customSlippageInput}
                              onChange={(e) => {
                                setCustomSlippageInput(e.target.value);
                                const num = Number(e.target.value);
                                if (Number.isFinite(num) && num >= 0.1 && num <= 20) {
                                  const bps = Math.round(num * 100);
                                  setSlippageBps(bps);
                                  if (typeof window !== "undefined") {
                                    window.localStorage.setItem(
                                      "brokex_slippage_bps",
                                      String(bps)
                                    );
                                  }
                                }
                              }}
                              className="w-full h-[24px] px-1 pr-3 rounded bg-[#1b1d21] border border-white/[0.08] focus:border-white/[0.25] font-mono-num text-[10px] text-[#f1f3f5] text-right focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              aria-label="Custom slippage percent"
                            />
                            <span className="pointer-events-none absolute right-1 text-[9.5px] font-mono-num text-[#e8e8e6]/40">
                              %
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <span className="text-[#e8e8e6]/55">{row.label}</span>
                )}
                <span
                  className={`font-mono-num text-right ${
                    row.tone === "danger"
                      ? "text-[#db6973]"
                      : row.tone === "positive"
                      ? "text-[#549e55]"
                      : row.highlight
                      ? "text-[#f1f3f5] font-medium"
                      : "text-[#e8e8e6]"
                  }`}
                >
                  {row.value}
                </span>
              </div>
            );
          })}
        </div>

        {orderType === "Limit" && (
          <p className="text-[10.5px] text-[#e8e8e6]/45 leading-snug">
            Limit orders lock margin on-chain and execute only if trigger price and protocol liquidity are available at execution time.
          </p>
        )}

        {/* Primary Action Button */}
        {!isConnected ? (
          <ConnectButton.Custom>
            {({ openConnectModal }) => (
              <button
                type="button"
                onClick={openConnectModal}
                className="w-full h-[36px] rounded-lg text-[12.5px] font-medium bg-[#dbdee3] hover:bg-white text-[#101216] transition-colors cursor-pointer"
              >
                Connect Wallet
              </button>
            )}
          </ConnectButton.Custom>
        ) : (
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => fundedLong ? void funding.submit().catch(() => {}) :
              onSubmitOrder({
                side,
                orderType,
                marginUsdcRaw,
                leverageBps: Number(leverageBps),
                slippageBoundRaw,
                limitPrice18:
                  orderType === "Limit" ? safeParseUnits(limitPrice, 18) : undefined,
              })
            }
            className="w-full h-[36px] rounded-lg text-[12.5px] font-medium bg-[#dbdee3] hover:bg-white text-[#101216] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {fundedLong && funding.busy ? (funding.statusMessage || "Confirming...")
              : fundedLong && funding.canRetry && marketAvailable ? "Try again"
              : txStage === "switching_chain"
              ? "Switch to Base..."
              : txStage === "approving"
              ? "Approving USDC..."
              : txStage === "awaiting_signature"
              ? "Confirm in Wallet..."
              : txStage === "confirming"
              ? "Confirming..."
              : validationError
              ? validationError
              : side === "long"
              ? orderType === "Limit"
                ? "PLACE LIMIT LONG"
                : "BUY / OPEN LONG"
              : "SELL / OPEN SHORT"}
          </button>
        )}

        {fundedLong && funding.error && <p role="alert" className="text-[11px] text-[#db6973]">{funding.error}</p>}
        {visibleHash && (
          <div className="text-[11px] font-mono-num">
            <a
              href={`https://basescan.org/tx/${visibleHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#549e55] hover:underline"
            >
              Tx: {visibleHash.slice(0, 10)}…{visibleHash.slice(-6)} ↗
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
