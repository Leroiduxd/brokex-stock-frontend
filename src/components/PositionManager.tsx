"use client";

import { useCallback, useState } from "react";
import { encodeFunctionData, formatUnits, parseUnits } from "viem";
import { useBrokexFundingSession } from "./BrokexFundingProvider";
import { PositionAction } from "./funding/PositionAction";
import { BROKEX_CONTRACTS, BROKEX_ROUTER_ABI, ORDER_TYPE } from "../config/brokexContracts";
import { addLongMarginCall, marginPresetInput } from "../lib/longFunding";
import { useBrokexFunding } from "./funding/BrokexFunding";
import type { BrokexOrderType, Position } from "../data/brokexData";

interface PositionManagerProps {
  positions: Position[];
  onClosePosition: (id: string, closePct: number, customUsd?: number) => void;
  onMarginConfirmed: (txHash: string) => Promise<void>;
  onAddMargin?: (id: string, amountUsdc: number) => void;
  onCreateCloseOrder?: (params: {
    positionId: string;
    orderType: Extract<BrokexOrderType, "Limit Close" | "Stop Loss" | "Take Profit">;
    closePct: number;
    triggerPrice: number;
  }) => void;
  embedded?: boolean;
}

type ActiveActionMode =
  | { id: string; mode: "margin" | "close" | "order" }
  | null;

export function PositionManager({
  positions,
  onClosePosition,
  onAddMargin,
  onMarginConfirmed,
  onCreateCloseOrder,
  embedded = false,
}: PositionManagerProps) {
  const { embeddedAddress } = useBrokexFundingSession();
  const [activeAction, setActiveAction] = useState<ActiveActionMode>(null);
  const [marginInput, setMarginInput] = useState("250");
  const [closePct, setClosePct] = useState<number>(50);
  const [customCloseUsd, setCustomCloseUsd] = useState("");
  const [closeOrderType, setCloseOrderType] = useState<
    "Take Profit" | "Stop Loss" | "Limit Close"
  >("Take Profit");
  const [triggerPriceInput, setTriggerPriceInput] = useState("");

  const marginPosition = activeAction?.mode === "margin"
    ? positions.find((p) => p.id === activeAction.id && p.side === "long")
    : undefined;
  const stock = marginPosition?.assetAddress;
  const buildMarginCalls = useCallback(async (amount: bigint) => {
    if (!stock) throw new Error("Market not available");
    return [addLongMarginCall(stock, amount)];
  }, [stock]);
  const funding = useBrokexFunding({
    enabled: Boolean(stock),
    actionKey: `add-long-margin-${stock}`,
    quoteScope: stock,
    positionOwner: marginPosition?.owner,
    amount: marginInput,
    spender: BROKEX_CONTRACTS.router,
    buildCalls: buildMarginCalls,
    onConfirmed: async (hash: string) => {
      await onMarginConfirmed(hash);
      setActiveAction(null);
    },
  });

  if (positions.length === 0) {
    return (
      <div
        className={
          embedded
            ? "p-10 text-center"
            : "rounded-xl bg-[#1b1d21] border border-[#dbdee3]/[0.08] p-10 text-center"
        }
      >
        <p className="text-[13.5px] text-[#dbdee3]/70">No open positions</p>
        <p className="text-[12px] text-[#dbdee3]/45 mt-1">
          Click Long or Short above to open a tokenized equity position (max 1 LONG + 1 SHORT per asset).
        </p>
      </div>
    );
  }

  const openAction = (pos: Position, mode: "margin" | "close" | "order") => {
    if (activeAction?.id === pos.id && activeAction.mode === mode) {
      setActiveAction(null);
      return;
    }
    setActiveAction({ id: pos.id, mode });
    if (mode === "margin") setMarginInput("250");
    if (mode === "close") {
      setClosePct(50);
      setCustomCloseUsd("");
    }
    if (mode === "order") {
      setClosePct(100);
      setCloseOrderType("Take Profit");
      const defaultTp =
        pos.side === "long" ? pos.markPrice * 1.05 : pos.markPrice * 0.95;
      setTriggerPriceInput(defaultTp.toFixed(2));
    }
  };

  return (
    <div
      className={
        embedded
          ? "overflow-hidden"
          : "rounded-xl bg-[#1b1d21] border border-[#dbdee3]/[0.08] overflow-hidden"
      }
    >
      <div className="divide-y divide-[#dbdee3]/[0.06]">
        {positions.map((pos) => {
          const managed = embeddedAddress && pos.owner === embeddedAddress && pos.side === "long";
          const isPositive = pos.pnlUsd >= 0;
          const isEditing = activeAction?.id === pos.id;

          // Partial close preview math
          const customUsdNum = Number(customCloseUsd) || 0;
          const effectiveCloseRatio =
            customCloseUsd.trim() !== "" && customUsdNum > 0
              ? Math.min(1, customUsdNum / pos.sizeUsd)
              : closePct / 100;
          const closingSizeUsd = pos.sizeUsd * effectiveCloseRatio;
          const closingFeeUsd = closingSizeUsd * 0.0006;
          const closingRealizedPnl = pos.pnlUsd * effectiveCloseRatio;
          const remainingSizeUsd = Math.max(0, pos.sizeUsd - closingSizeUsd);
          const remainingCollat = Math.max(
            0,
            pos.remainingCollateralUsd * (1 - effectiveCloseRatio)
          );
          const estProceedsUsd = Math.max(
            0,
            pos.collateralUsd * effectiveCloseRatio +
              closingRealizedPnl -
              closingFeeUsd
          );

          // Add margin preview math
          const fundedMargin = funding.configured && pos.id === marginPosition?.id;
          const addMarginNum = fundedMargin
            ? Number(formatUnits(funding.netAmount ?? 0n, 6))
            : Math.max(0, Number(marginInput) || 0);
          const appliedMargin = fundedMargin && pos.rawDebtUsdc != null
            ? Math.min(addMarginNum, Number(formatUnits(pos.rawDebtUsdc, 6)))
            : addMarginNum;
          const newCollateral = pos.collateralUsd + appliedMargin;
          const newLeverage =
            newCollateral > 0 ? pos.sizeUsd / newCollateral : pos.leverage;

          const reservedShares = pos.reservedCloseShares ?? 0;
          const freeShares = Math.max(0, pos.shares - reservedShares);
          const requestedOrderShares = freeShares * (closePct / 100);
          const hasFreeShares = freeShares > 1e-8;

          return (
            <div key={pos.id} className="p-4 space-y-3 hover:bg-white/[0.015] transition-colors">
              {/* Top Row: Asset + Direction + Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[13.5px] font-semibold text-[#f1f3f5]">
                    {pos.tokenSymbol}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10.5px] font-mono-num font-medium uppercase ${
                      pos.side === "long"
                        ? "bg-[#549e55]/15 text-[#549e55]"
                        : "bg-[#db6973]/15 text-[#db6973]"
                    }`}
                  >
                    {pos.side} {pos.leverage.toFixed(1)}x
                  </span>
                  {pos.owner && positions.some(other => other.owner !== pos.owner && other.symbol === pos.symbol && other.side === pos.side) && (
                    <span className="text-[11px] text-[#dbdee3]/70">{pos.owner.slice(0, 6)}…{pos.owner.slice(-4)}</span>
                  )}
                  {pos.liquidatable && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-num font-semibold uppercase bg-[#db6973]/25 text-[#db6973] border border-[#db6973]/40">
                      Liquidatable
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openAction(pos, "margin")}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                      isEditing && activeAction.mode === "margin"
                        ? "bg-[#27292d] text-[#f1f3f5] border-white/[0.16]"
                        : "bg-[#15171b] text-[#e8e8e6]/75 hover:text-[#f1f3f5] border-white/[0.08]"
                    }`}
                  >
                    + Margin
                  </button>
                  <button
                    type="button"
                    onClick={() => openAction(pos, "order")}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                      isEditing && activeAction.mode === "order"
                        ? "bg-[#27292d] text-[#f1f3f5] border-white/[0.16]"
                        : "bg-[#15171b] text-[#e8e8e6]/75 hover:text-[#f1f3f5] border-white/[0.08]"
                    }`}
                  >
                    Close Order
                  </button>
                  <button
                    type="button"
                    onClick={() => openAction(pos, "close")}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                      isEditing && activeAction.mode === "close"
                        ? "bg-[#db6973]/25 text-[#db6973] border-[#db6973]/40"
                        : "bg-[#15171b] text-[#db6973] hover:bg-[#db6973]/10 border-white/[0.08]"
                    }`}
                  >
                    Close
                  </button>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-2 text-[11.5px] font-mono-num">
                <div>
                  <div className="font-sans text-[10.5px] text-[#e8e8e6]/45">Size / Shares</div>
                  <div className="text-[#e8e8e6] font-medium">
                    ${pos.sizeUsd.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[10.5px] text-[#e8e8e6]/45">
                    {pos.shares.toFixed(2)} {pos.tokenSymbol}
                  </div>
                </div>

                <div>
                  <div className="font-sans text-[10.5px] text-[#e8e8e6]/45">Collateral (Dep. / Rem.)</div>
                  <div className="text-[#e8e8e6]">
                    ${pos.collateralUsd.toFixed(0)} /{" "}
                    <span className="text-[#e8e8e6]/80">${pos.remainingCollateralUsd.toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <div className="font-sans text-[10.5px] text-[#e8e8e6]/45">Entry / Mark</div>
                  <div className="text-[#e8e8e6]">
                    ${pos.entryPrice.toFixed(2)} → ${pos.markPrice.toFixed(2)}
                  </div>
                </div>

                <div>
                  <div className="font-sans text-[10.5px] text-[#e8e8e6]/45">Unrealized PnL</div>
                  <div
                    className={`font-medium ${
                      isPositive ? "text-[#549e55]" : "text-[#db6973]"
                    }`}
                  >
                    {isPositive ? "+" : "-"}${Math.abs(pos.pnlUsd).toFixed(2)} (
                    {isPositive ? "+" : ""}
                    {pos.pnlPct.toFixed(2)}%)
                  </div>
                </div>

                <div>
                  <div className="font-sans text-[10.5px] text-[#e8e8e6]/45">
                    On-chain Liq.
                  </div>
                  <div className="text-[#e8e8e6]">
                    {pos.liqPrice > 0 ? (
                      <>
                        ${pos.liqPrice.toFixed(2)}{" "}
                        <span className="text-[#e8e8e6]/55">
                          ({pos.liqDistancePct.toFixed(1)}%)
                        </span>
                      </>
                    ) : (
                      <span className="text-[#e8e8e6]/65">No liquidation</span>
                    )}
                  </div>
                  <div className="text-[10px] text-[#e8e8e6]/40 mt-0.5">
                    Int: ${pos.accruedInterestUsd.toFixed(2)} · Fee: ${pos.tradingFeesUsd.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Action Panel: Add Margin (Full-Width Flush) */}
              {isEditing && activeAction.mode === "margin" && (
                <div className="-mx-4 -mb-4 mt-3 px-4 py-3.5 bg-[#15171b] border-t border-white/[0.07] space-y-2.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#f1f3f5]">
                      Add Collateral ({pos.side === "long" ? "addLongMargin" : "addShortMargin"})
                    </span>
                    <span className="font-mono-num text-[11px] text-[#e8e8e6]/55">
                      {fundedMargin && funding.netAmount != null && <>${formatUnits(funding.netAmount, 6)} · </>}
                      New Leverage: {newLeverage.toFixed(2)}x
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={fundedMargin ? "0" : "1"}
                      step={fundedMargin ? "any" : "10"}
                      value={marginInput}
                      onChange={(e) => setMarginInput(e.target.value)}
                      placeholder={fundedMargin ? `${funding.symbol} amount` : "USDC amount"}
                      className="w-36 px-2.5 h-[32px] rounded-lg bg-[#1b1d21] border border-white/[0.1] focus:border-white/[0.25] font-mono-num text-[12px] text-[#f1f3f5] placeholder:text-[#e8e8e6]/35 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    {fundedMargin && funding.selector}
                    {[100, 250, 500, 1000].map((v) => {
                      const input = fundedMargin ? marginPresetInput(v, funding.asset) : String(v);
                      return <button
                        key={v}
                        type="button"
                        disabled={input == null}
                        onClick={() => input != null && setMarginInput(input)}
                        className={`px-2.5 h-[32px] rounded-lg border font-mono-num text-[11px] transition-colors cursor-pointer disabled:opacity-40 ${
                          marginInput === input
                            ? "bg-[#27292d] text-[#f1f3f5] border-white/[0.18]"
                            : "bg-[#1b1d21] hover:bg-[#24272c] text-[#e8e8e6]/70 border-white/[0.08]"
                        }`}
                      >
                        +${v}
                      </button>;
                    })}
                    <button
                      type="button"
                      disabled={fundedMargin ? !funding.canExecute || funding.busy : addMarginNum <= 0}
                      onClick={() => {
                        if (fundedMargin) {
                          void funding.submit().catch(() => {});
                          return;
                        }
                        onAddMargin?.(pos.id, addMarginNum);
                        setActiveAction(null);
                      }}
                      className="ml-auto px-3.5 h-[32px] rounded-lg bg-[#549e55] hover:bg-[#4b8e4c] text-[#f3f5f4] border border-white/[0.08] text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-40"
                    >
                      {fundedMargin && funding.busy ? (funding.statusMessage || "Confirming...")
                        : fundedMargin && funding.canRetry ? "Try again" : "Confirm Margin"}
                    </button>
                  </div>
                  {fundedMargin && funding.error && <p role="alert" className="text-[#db6973]">{funding.error}</p>}
                </div>
              )}

              {/* Action Panel: Partial / Full Close (Full-Width Flush) */}
              {isEditing && activeAction.mode === "close" && (
                <div className="-mx-4 -mb-4 mt-3 px-4 py-3.5 bg-[#15171b] border-t border-white/[0.07] space-y-3 text-[12px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[#f1f3f5]">
                      Close Position ({pos.side === "long" ? "closeLong" : "closeShort"})
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[25, 50, 75, 100].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => {
                            setClosePct(pct);
                            setCustomCloseUsd("");
                          }}
                          className={`px-2.5 h-[28px] rounded-lg font-mono-num text-[11px] border transition-colors cursor-pointer ${
                            customCloseUsd === "" && closePct === pct
                              ? "bg-[#27292d] text-[#f1f3f5] border-white/[0.18]"
                              : "bg-[#1b1d21] hover:bg-[#24272c] text-[#e8e8e6]/65 border-white/[0.08]"
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                      <input
                        type="number"
                        min="0"
                        max={pos.sizeUsd}
                        value={customCloseUsd}
                        onChange={(e) => setCustomCloseUsd(e.target.value)}
                        placeholder="Custom $"
                        className="w-24 px-2.5 h-[28px] rounded-lg bg-[#1b1d21] border border-white/[0.1] focus:border-white/[0.25] font-mono-num text-[11px] text-[#f1f3f5] placeholder:text-[#e8e8e6]/35 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono-num bg-[#1b1d21] rounded-lg p-2.5 border border-white/[0.06]">
                    <div>
                      <div className="font-sans text-[#e8e8e6]/45">Est. Proceeds</div>
                      <div className="text-[#f1f3f5] font-medium">${estProceedsUsd.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="font-sans text-[#e8e8e6]/45">Realized PnL</div>
                      <div className={closingRealizedPnl >= 0 ? "text-[#549e55]" : "text-[#db6973]"}>
                        {closingRealizedPnl >= 0 ? "+" : "-"}${Math.abs(closingRealizedPnl).toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="font-sans text-[#e8e8e6]/45">Remaining Size</div>
                      <div className="text-[#e8e8e6]">${remainingSizeUsd.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="font-sans text-[#e8e8e6]/45">Remaining Collat.</div>
                      <div className="text-[#e8e8e6]">${remainingCollat.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="font-sans text-[#e8e8e6]/45">Closing Fee</div>
                      <div className="text-[#e8e8e6]/75">${closingFeeUsd.toFixed(2)}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#e8e8e6]/45">
                      Closes {(effectiveCloseRatio * 100).toFixed(0)}% of position shares (not collateral withdrawal).
                    </span>
                    {managed && pos.assetAddress ? (
                      <PositionAction owner={embeddedAddress} label="Confirm Close" close
                        onConfirmed={onMarginConfirmed}
                        asset={pos.assetAddress} shares={effectiveCloseRatio === 1 && pos.rawShares != null
                          ? pos.rawShares
                          : parseUnits((pos.shares * effectiveCloseRatio).toFixed(8), 8)} />
                    ) : <button
                      type="button"
                      disabled={closingSizeUsd <= 0}
                      onClick={() => {
                        onClosePosition(
                          pos.id,
                          effectiveCloseRatio * 100,
                          customCloseUsd.trim() !== "" ? customUsdNum : undefined
                        );
                        setActiveAction(null);
                      }}
                      className="px-3.5 h-[32px] rounded-lg bg-[#db6973] hover:bg-[#c75d66] text-white border border-white/[0.08] text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-40"
                    >
                      Confirm Close
                    </button>}
                  </div>
                </div>
              )}

              {/* Action Panel: On-Chain CLOSE Order (Full-Width Flush) */}
              {isEditing && activeAction.mode === "order" && (
                <div className="-mx-4 -mb-4 mt-3 px-4 py-3.5 bg-[#15171b] border-t border-white/[0.07] space-y-2.5 text-[12px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[#f1f3f5]">
                      Place CLOSE Order (createCloseOrder)
                    </span>
                    <div className="flex items-center gap-1">
                      {(["Take Profit", "Stop Loss", "Limit Close"] as const).map(
                        (t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setCloseOrderType(t)}
                            className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                              closeOrderType === t
                                ? "bg-[#27292d] text-[#f1f3f5]"
                                : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
                            }`}
                          >
                            {t}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="text-[11px] text-[#e8e8e6]/55 flex items-center gap-1.5">
                      Trigger ($)
                      <input
                        type="number"
                        step="0.01"
                        value={triggerPriceInput}
                        onChange={(e) => setTriggerPriceInput(e.target.value)}
                        className="w-28 px-2.5 h-[30px] rounded-lg bg-[#1b1d21] border border-white/[0.1] focus:border-white/[0.25] font-mono-num text-[12px] text-[#f1f3f5] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </label>
                    {[25, 50, 75, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setClosePct(pct)}
                        className={`px-2.5 h-[30px] rounded-lg font-mono-num text-[11px] border transition-colors cursor-pointer ${
                          closePct === pct
                            ? "bg-[#27292d] text-[#f1f3f5] border-white/[0.18]"
                            : "bg-[#1b1d21] hover:bg-[#24272c] text-[#e8e8e6]/65 border-white/[0.08]"
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                    {managed && pos.assetAddress ? (
                      <PositionAction owner={embeddedAddress} label={`Place ${closeOrderType}`} onConfirmed={onMarginConfirmed}
                        data={Number(triggerPriceInput) > 0 && hasFreeShares ? encodeFunctionData({
                          abi: BROKEX_ROUTER_ABI, functionName: "createCloseOrder",
                          args: [pos.assetAddress, closeOrderType === "Limit Close" ? ORDER_TYPE.LIMIT_CLOSE_LONG
                            : closeOrderType === "Stop Loss" ? ORDER_TYPE.STOP_LOSS_LONG : ORDER_TYPE.TAKE_PROFIT_LONG,
                            parseUnits(requestedOrderShares.toFixed(8), 8), parseUnits(Number(triggerPriceInput).toFixed(18), 18), 200, 0],
                        }) : undefined} />
                    ) : <button
                      type="button"
                      disabled={!(Number(triggerPriceInput) > 0) || !hasFreeShares}
                      onClick={() => {
                        onCreateCloseOrder?.({
                          positionId: pos.id,
                          orderType: closeOrderType,
                          closePct,
                          triggerPrice: Number(triggerPriceInput),
                        });
                        setActiveAction(null);
                      }}
                      className="ml-auto px-3.5 h-[30px] rounded-lg bg-[#27292d] hover:bg-[#32353b] border border-white/[0.14] text-[#f1f3f5] text-[11.5px] font-medium transition-colors cursor-pointer disabled:opacity-40"
                    >
                      Place {closeOrderType}
                    </button>}
                  </div>
                  <div className="flex items-center justify-between text-[10.5px] font-mono-num text-[#e8e8e6]/45">
                    <span>
                      Free shares: {freeShares.toFixed(4)} / {pos.shares.toFixed(4)} {pos.tokenSymbol}
                      {reservedShares > 0 ? ` (${reservedShares.toFixed(4)} reserved)` : ""}
                    </span>
                    <span>
                      Order size: {requestedOrderShares.toFixed(4)} {pos.tokenSymbol}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
