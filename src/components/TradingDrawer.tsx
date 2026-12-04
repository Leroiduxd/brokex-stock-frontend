"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";

export type TradeSide = "long" | "short";

interface TradingDrawerProps {
  open: boolean;
  initialSide: TradeSide;
  ticker: string;
  companyName: string;
  tokenSymbol: string;
  livePrice: number | null;
  availableBalance: number | null;
  onClose: () => void;
  onSubmitOrder: (params: {
    side: TradeSide;
    orderType: "Market" | "Limit";
    collateralUsd: number;
    leverage: number;
    limitPrice?: number;
  }) => void;
}

export function TradingDrawer({
  open,
  initialSide,
  ticker,
  companyName,
  tokenSymbol,
  livePrice,
  availableBalance,
  onClose,
  onSubmitOrder,
}: TradingDrawerProps) {
  const [side, setSide] = useState<TradeSide>(initialSide);
  const [orderType, setOrderType] = useState<"Market" | "Limit">("Market");
  const [collateral, setCollateral] = useState("1000");
  const [leverage, setLeverage] = useState(5);
  const [limitPrice, setLimitPrice] = useState(
    livePrice != null ? livePrice.toFixed(2) : ""
  );

  useEffect(() => {
    setSide(initialSide);
  }, [initialSide]);

  useEffect(() => {
    if (livePrice != null) {
      setLimitPrice(livePrice.toFixed(2));
    }
  }, [livePrice, ticker]);

  if (!open) return null;

  const refPrice = livePrice ?? 0;
  const collateralNum = Math.max(0, Number(collateral) || 0);
  const positionSize = collateralNum * leverage;
  const entryPrice =
    orderType === "Limit" ? Number(limitPrice) || refPrice : refPrice;
  const liqDistance = 0.9 / leverage;
  const liqPrice =
    side === "long"
      ? entryPrice * (1 - liqDistance)
      : entryPrice * (1 + liqDistance);
  const estFee = positionSize * 0.0006;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[360px] bg-[#15171b] border-l border-[#dbdee3]/[0.1] h-full flex flex-col justify-between p-5 overflow-y-auto shadow-2xl">
        <div>
          <div className="flex items-center justify-between pb-3.5 border-b border-[#dbdee3]/[0.08]">
            <div>
              <div className="text-[14.5px] font-semibold text-[#dbdee3]">
                Trade {tokenSymbol} ({ticker})
              </div>
              <div className="text-[12px] text-[#dbdee3]/50 font-mono-num">
                {companyName} ·{" "}
                {livePrice != null ? `$${livePrice.toFixed(2)}` : "-"}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close trading panel"
              className="p-1.5 rounded-lg text-[#dbdee3]/50 hover:text-[#dbdee3] hover:bg-[#dbdee3]/[0.06] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Long / Buy & Short / Sell */}
          <div className="grid grid-cols-2 gap-1.5 mt-4 p-1 rounded-xl bg-[#101216] border border-[#dbdee3]/[0.07]">
            <button
              type="button"
              onClick={() => setSide("long")}
              className={`py-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                side === "long"
                  ? "bg-[#549e55] text-[#0b130e]"
                  : "text-[#dbdee3]/55 hover:text-[#dbdee3]"
              }`}
            >
              Long / Buy
            </button>
            <button
              type="button"
              onClick={() => setSide("short")}
              className={`py-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                side === "short"
                  ? "bg-[#db6973] text-white"
                  : "text-[#dbdee3]/55 hover:text-[#dbdee3]"
              }`}
            >
              Short / Sell
            </button>
          </div>

          {/* Market / Limit */}
          <div className="flex items-center gap-5 mt-4 border-b border-[#dbdee3]/[0.07]">
            {(["Market", "Limit"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setOrderType(t)}
                className={`pb-2 text-[12.5px] font-medium border-b-2 transition-colors cursor-pointer ${
                  orderType === t
                    ? "border-[#dbdee3] text-[#dbdee3]"
                    : "border-transparent text-[#dbdee3]/50 hover:text-[#dbdee3]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-4">
            {orderType === "Limit" && (
              <div>
                <label className="block text-[11.5px] text-[#dbdee3]/55 mb-1.5">
                  Limit Price (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={limitPrice}
                  onChange={(e) => setLimitPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1b1d21] border border-[#dbdee3]/[0.1] text-[13.5px] font-mono-num text-[#dbdee3] focus:outline-none focus:border-[#dbdee3]/30"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between text-[11.5px] text-[#dbdee3]/55 mb-1.5">
                <span>Collateral (USDC)</span>
                <span className="font-mono-num text-[#dbdee3]/70">
                  Wallet:{" "}
                  {availableBalance != null
                    ? `$${availableBalance.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`
                    : "Not connected"}
                </span>
              </div>
              <input
                type="number"
                min="10"
                value={collateral}
                onChange={(e) => setCollateral(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#1b1d21] border border-[#dbdee3]/[0.1] text-[13.5px] font-mono-num text-[#dbdee3] focus:outline-none focus:border-[#dbdee3]/30"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11.5px] mb-1.5">
                <span className="text-[#dbdee3]/55">Leverage</span>
                <span className="font-mono-num font-medium text-[#dbdee3]">
                  {leverage}x
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                value={leverage}
                onChange={(e) => setLeverage(Number(e.target.value))}
                className="w-full accent-[#dbdee3] cursor-pointer"
              />
              <div className="flex justify-between text-[10.5px] text-[#dbdee3]/40 font-mono-num mt-1">
                <span>1x</span>
                <span>5x</span>
                <span>10x</span>
                <span>20x</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#1b1d21] border border-[#dbdee3]/[0.07] p-3.5 space-y-2 text-[12px]">
              <div className="flex justify-between">
                <span className="text-[#dbdee3]/55">Position Size</span>
                <span className="font-mono-num font-medium text-[#dbdee3]">
                  ${positionSize.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#dbdee3]/55">Est. Entry Price</span>
                <span className="font-mono-num text-[#dbdee3]">
                  {entryPrice > 0 ? `$${entryPrice.toFixed(2)}` : "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#dbdee3]/55">Est. Liq. Price</span>
                <span className="font-mono-num text-[#db6973]">
                  {entryPrice > 0 ? `$${Math.max(0, liqPrice).toFixed(2)}` : "-"}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#dbdee3]/[0.06]">
                <span className="text-[#dbdee3]/55">Execution Fee (0.06%)</span>
                <span className="font-mono-num text-[#dbdee3]/65">
                  ${estFee.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={collateralNum <= 0 || entryPrice <= 0}
          onClick={() => {
            onSubmitOrder({
              side,
              orderType,
              collateralUsd: collateralNum,
              leverage,
              limitPrice: orderType === "Limit" ? entryPrice : undefined,
            });
            onClose();
          }}
          className={`mt-6 w-full py-2.5 rounded-xl text-[13.5px] font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
            side === "long"
              ? "bg-[#549e55] hover:bg-[#4b8e4c] text-[#0c1410]"
              : "bg-[#db6973] hover:bg-[#c75d66] text-white"
          }`}
        >
          {orderType === "Market" ? "Open" : "Place Limit"}{" "}
          {side === "long" ? "Long" : "Short"} {ticker}
        </button>
      </div>
    </div>
  );
}
