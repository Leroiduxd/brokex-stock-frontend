"use client";

import { useEffect, useState } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import type { TradeSide } from "./TradingDrawer";
import type { TxStage } from "../hooks/useBrokexTransactions";

interface OrderPanelProps {
  ticker: string;
  tokenSymbol: string;
  side: TradeSide;
  onSideChange: (side: TradeSide) => void;
  poolPrice: number | null;
  oraclePrice: number | null;
  availableBalance: number | null;
  isConnected: boolean;
  longEnabled: boolean;
  shortEnabled: boolean;
  feeBps?: number;
  txStage?: TxStage;
  txHash?: `0x${string}` | null;
  txError?: string | null;
  forcedLeverage?: number;
  onSubmitOrder: (params: {
    side: TradeSide;
    orderType: "Market" | "Limit";
    collateralUsd: number;
    leverage: number;
    limitPrice?: number;
  }) => void;
}

interface StepperNumberInputProps {
  value: string;
  onChange: (value: string) => void;
  step: number;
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
  const delta = buttonStep ?? step;
  const adjust = (dir: 1 | -1) => {
    const current = Number(value) || 0;
    const next = Math.max(min, current + dir * delta);
    onChange(decimals > 0 ? next.toFixed(decimals) : String(Math.round(next * 10000) / 10000));
  };

  return (
    <div className="flex items-center h-[40px] rounded-lg bg-[#15171b] border border-white/[0.08] focus-within:border-white/[0.22] overflow-hidden transition-colors">
      <input
        type="number"
        min={min}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-full bg-transparent pl-3.5 pr-2 font-mono-num text-[13.5px] text-[#f1f3f5] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <div className="flex flex-col justify-center gap-px py-1.5 pr-1.5 shrink-0">
        <button
          type="button"
          onClick={() => adjust(1)}
          aria-label="Increase value"
          className="w-5 h-[13.5px] rounded-t-[4px] bg-[#1e2127] hover:bg-[#2a2e36] border border-white/[0.06] flex items-center justify-center text-[#e8e8e6]/55 hover:text-[#f1f3f5] transition-colors cursor-pointer"
        >
          <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 7.5L6 4.5L9 7.5" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => adjust(-1)}
          aria-label="Decrease value"
          className="w-5 h-[13.5px] rounded-b-[4px] bg-[#1e2127] hover:bg-[#2a2e36] border border-white/[0.06] flex items-center justify-center text-[#e8e8e6]/55 hover:text-[#f1f3f5] transition-colors cursor-pointer"
        >
          <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 4.5L6 7.5L9 4.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function OrderPanel({
  ticker,
  tokenSymbol,
  side,
  onSideChange,
  poolPrice,
  oraclePrice,
  availableBalance,
  isConnected,
  longEnabled,
  shortEnabled,
  feeBps = 10,
  txStage = "idle",
  txHash,
  txError,
  forcedLeverage,
  onSubmitOrder,
}: OrderPanelProps) {
  const [orderType, setOrderType] = useState<"Market" | "Limit">("Market");
  const [longMarginInput, setLongMarginInput] = useState("100");
  const [shortSharesInput, setShortSharesInput] = useState("5");
  const [internalLeverage, setLeverage] = useState(1.5);
  const leverage = forcedLeverage ?? internalLeverage;
  const [limitPrice, setLimitPrice] = useState("");

  const refPrice = poolPrice ?? oraclePrice ?? 0;

  useEffect(() => {
    if (refPrice > 0) {
      setLimitPrice(refPrice.toFixed(2));
    }
  }, [ticker, refPrice]);

  const execPrice =
    orderType === "Limit" ? Math.max(0, Number(limitPrice) || refPrice) : refPrice;

  const longMarginUsd = Math.max(0, Number(longMarginInput) || 0);
  const longTotalExposure = longMarginUsd * leverage;
  const longEstShares = execPrice > 0 ? longTotalExposure / execPrice : 0;

  const shortShares = Math.max(0, Number(shortSharesInput) || 0);
  const shortTotalExposure = shortShares * execPrice;
  const shortRequiredCollateral = leverage > 0 ? shortTotalExposure / leverage : 0;

  const collateralUsd =
    side === "long" ? longMarginUsd : shortRequiredCollateral;
  const totalExposure =
    side === "long" ? longTotalExposure : shortTotalExposure;
  const estShares = side === "long" ? longEstShares : shortShares;

  const feePctLabel = `${(feeBps / 100).toFixed(2)}%`;
  const tradingFee = totalExposure * (feeBps / 10_000);
  const liqDistance = 0.9 / leverage;
  const liqPrice =
    execPrice > 0
      ? side === "long"
        ? execPrice * (1 - liqDistance)
        : execPrice * (1 + liqDistance)
      : 0;

  const isSideEnabled = side === "long" ? longEnabled : shortEnabled;
  const isTxBusy =
    txStage === "switching_chain" ||
    txStage === "approving" ||
    txStage === "awaiting_signature" ||
    txStage === "confirming";

  const canSubmit =
    isSideEnabled &&
    !isTxBusy &&
    execPrice > 0 &&
    collateralUsd > 0 &&
    totalExposure > 0 &&
    (!isConnected || availableBalance == null || collateralUsd <= availableBalance);

  const summaryRows: Array<{
    label: string;
    value: string;
    highlight?: boolean;
    tone?: "danger" | "positive";
  }> =
    side === "long"
      ? [
          {
            label: "Total Exposure",
            value: totalExposure > 0 ? `$${totalExposure.toFixed(2)}` : "-",
            highlight: true,
          },
          {
            label: "Est. Shares",
            value: estShares > 0 ? `${estShares.toFixed(4)} ${tokenSymbol}` : "-",
          },
          {
            label: "Est. Liquidation",
            value: liqPrice > 0 ? `$${liqPrice.toFixed(2)}` : "-",
            tone: "danger",
          },
          {
            label: `Trading Fee (${feePctLabel})`,
            value: tradingFee > 0 ? `$${tradingFee.toFixed(2)}` : "-",
          },
        ]
      : [
          {
            label: "Required Collateral",
            value: collateralUsd > 0 ? `$${collateralUsd.toFixed(2)}` : "-",
            highlight: true,
          },
          {
            label: "Total Exposure",
            value: totalExposure > 0 ? `$${totalExposure.toFixed(2)}` : "-",
          },
          {
            label: "Est. Liquidation",
            value: liqPrice > 0 ? `$${liqPrice.toFixed(2)}` : "-",
            tone: "danger",
          },
          {
            label: `Trading Fee (${feePctLabel})`,
            value: tradingFee > 0 ? `$${tradingFee.toFixed(2)}` : "-",
          },
        ];

  const leveragePct = ((leverage - 1.1) / (2.0 - 1.1)) * 100;

  return (
    <div className="rounded-xl bg-[#1b1d21] overflow-hidden">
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
                  onClick={() => setOrderType(t === "MARKET" ? "Market" : "Limit")}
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
              disabled={!longEnabled}
              onClick={() => onSideChange("long")}
              title={!longEnabled ? "LONG not enabled on this market" : "Open LONG"}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                !longEnabled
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
              disabled={!shortEnabled}
              onClick={() => onSideChange("short")}
              title={!shortEnabled ? "SHORT disabled at launch" : "Open SHORT"}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                !shortEnabled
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
                Mark {refPrice > 0 ? `$${refPrice.toFixed(2)}` : "-"}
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

        {/* LONG (USDC Margin) or SHORT (Shares) */}
        {side === "long" ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[#e8e8e6]/55">
              <span>Margin (USDC)</span>
              <span className="font-mono-num text-[#e8e8e6]/70">
                Exposure ${longTotalExposure.toFixed(2)}
              </span>
            </div>
            <StepperNumberInput
              value={longMarginInput}
              onChange={setLongMarginInput}
              step={10}
              min={0}
            />
          </div>
        ) : (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[#e8e8e6]/55">
              <span>Quantity ({tokenSymbol})</span>
              <span className="font-mono-num text-[#e8e8e6]/70">
                ≈ ${shortTotalExposure.toFixed(2)}
              </span>
            </div>
            <StepperNumberInput
              value={shortSharesInput}
              onChange={setShortSharesInput}
              step={1}
              min={0}
            />
          </div>
        )}

        {/* Leverage (1.1x - 2.0x with 0.1x ticks) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#e8e8e6]/55">Leverage</span>
            <span className="font-mono-num font-medium text-[#f1f3f5]">
              {leverage.toFixed(1)}x
            </span>
          </div>
          <input
            type="range"
            min={1.1}
            max={2.0}
            step={0.1}
            value={leverage}
            onChange={(e) => setLeverage(Number(e.target.value))}
            style={{
              background: `linear-gradient(to right, #4a505c 0%, #4a505c ${leveragePct}%, #272a30 ${leveragePct}%, #272a30 100%)`,
            }}
            className="w-full h-[4px] rounded-[3px] appearance-none cursor-pointer block focus:outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-[4px] [&::-webkit-slider-thumb]:bg-[#7b828f] hover:[&::-webkit-slider-thumb]:bg-[#9aa1ae] [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-[#15171b] [&::-webkit-slider-thumb]:transition-colors [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-[4px] [&::-moz-range-thumb]:bg-[#7b828f] [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-[#15171b]"
          />
          <div className="relative mx-[6px] h-7">
            {[1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0].map((v, i) => {
              const isSelected = Math.abs(leverage - v) < 0.01;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setLeverage(v)}
                  style={{ left: `${(i / 9) * 100}%` }}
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

        {/* Hairline Pre-Trade Summary (same style as Vault Summary) */}
        <div className="divide-y divide-white/[0.06] border-t border-white/[0.07] pt-1">
          {summaryRows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-2 py-[6px] text-[11.5px]"
            >
              <span className="text-[#e8e8e6]/55">{row.label}</span>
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
          ))}
        </div>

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
            onClick={() =>
              onSubmitOrder({
                side,
                orderType,
                collateralUsd,
                leverage,
                limitPrice: orderType === "Limit" ? Number(limitPrice) : undefined,
              })
            }
            className="w-full h-[36px] rounded-lg text-[12.5px] font-medium bg-[#dbdee3] hover:bg-white text-[#101216] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {txStage === "switching_chain"
              ? "Switch to Base..."
              : txStage === "approving"
              ? "Approving USDC..."
              : txStage === "awaiting_signature"
              ? "Confirm in Wallet..."
              : txStage === "confirming"
              ? "Confirming..."
              : !isSideEnabled
              ? side === "short"
                ? "SHORT Disabled"
                : `${tokenSymbol} Analytics Only`
              : side === "long"
              ? orderType === "Limit"
                ? "PLACE LIMIT LONG"
                : "BUY / OPEN LONG"
              : "SELL / OPEN SHORT"}
          </button>
        )}

        {(txHash || txError) && (
          <div className="text-[11px] font-mono-num">
            {txError && <p className="text-[#db6973] break-words">{txError}</p>}
            {txHash && (
              <a
                href={`https://basescan.org/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#549e55] hover:underline"
              >
                Tx: {txHash.slice(0, 10)}…{txHash.slice(-6)} ↗
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
