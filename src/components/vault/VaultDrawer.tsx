"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import type { VaultSummary } from "../../data/vaultData";
import type { VaultDepositFunding } from "./VaultActionPanel";

export type VaultActionSide = "deposit" | "withdraw";

interface VaultDrawerProps {
  depositFunding?: VaultDepositFunding;
  open: boolean;
  initialSide: VaultActionSide;
  summary: VaultSummary;
  usdcBalance: number;
  lpBalance: number;
  onClose: () => void;
  onDeposit: (usdcAmount: number) => void;
  onWithdraw: (lpAmount: number) => void;
}

export function VaultDrawer({
  depositFunding,
  open,
  initialSide,
  summary,
  usdcBalance,
  lpBalance,
  onClose,
  onDeposit,
  onWithdraw,
}: VaultDrawerProps) {
  const [side, setSide] = useState<VaultActionSide>(initialSide);
  const [nativeAmount, setNativeAmount] = useState("1000");

  useEffect(() => {
    setSide(initialSide);
    setNativeAmount(
      initialSide === "deposit"
        ? "1000"
        : lpBalance > 0
        ? lpBalance.toFixed(2)
        : "0"
    );
  }, [initialSide, open, lpBalance]);

  if (!open) return null;

  const funding = side === "deposit" ? depositFunding : undefined;
  const amount = funding ? funding.amount : nativeAmount;
  const setAmount = funding ? funding.setAmount : setNativeAmount;
  const setMaxDeposit = async () => {
    const max = funding ? await funding.max() : usdcBalance.toFixed(2);
    if (max != null) setAmount(max);
  };
  const numericAmount = Math.max(0, Number(amount) || 0);
  const estLpReceived = (funding ? Number(funding.netUsdc) : numericAmount) / summary.lpPrice;
  const estUsdcReceived = numericAmount * summary.lpPrice;

  const canDeposit = funding ? !funding.busy && (funding.canRetry || funding.canExecute) : numericAmount > 0 && numericAmount <= usdcBalance;
  const canWithdraw = numericAmount > 0 && numericAmount <= lpBalance;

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
                Brokex Vault ({summary.lpSymbol})
              </div>
              <div className="text-[12px] text-[#dbdee3]/50 font-mono-num">
                LP Price: ${summary.lpPrice.toFixed(4)} · {summary.apyPct.toFixed(2)}% APY
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close vault panel"
              className="p-1.5 rounded-lg text-[#dbdee3]/50 hover:text-[#dbdee3] hover:bg-[#dbdee3]/[0.06] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 mt-4 p-1 rounded-xl bg-[#101216] border border-[#dbdee3]/[0.07]">
            <button
              type="button"
              onClick={() => {
                setSide("deposit");
                setNativeAmount("1000");
              }}
              className={`py-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                side === "deposit"
                  ? "bg-[#549e55] text-[#f3f5f4]"
                  : "text-[#dbdee3]/55 hover:text-[#dbdee3]"
              }`}
            >
              Deposit
            </button>
            <button
              type="button"
              onClick={() => {
                setSide("withdraw");
                setNativeAmount(lpBalance > 0 ? lpBalance.toFixed(2) : "0");
              }}
              className={`py-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                side === "withdraw"
                  ? "bg-[#db6973] text-white"
                  : "text-[#dbdee3]/55 hover:text-[#dbdee3]"
              }`}
            >
              Withdraw
            </button>
          </div>

          {side === "deposit" ? (
            <div className="mt-4 space-y-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11.5px] text-[#dbdee3]/55 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">{funding ? <>Amount {funding.selector}</> : "Amount (USDC)"}</span>
                  <button
                    type="button"
                    onClick={setMaxDeposit}
                    className="font-mono-num text-[#dbdee3]/75 hover:text-[#dbdee3] cursor-pointer"
                  >
                    Wallet: {funding
                      ? (funding.maxAmount ? `${funding.maxAmount} ${funding.symbol}` : "-")
                      : `$${usdcBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
                  </button>
                </div>
                <div className="flex items-center gap-2 px-3 h-[38px] rounded-lg bg-[#1b1d21] border border-[#dbdee3]/[0.1] focus-within:border-[#dbdee3]/30">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-transparent text-[13.5px] font-mono-num text-[#dbdee3] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={setMaxDeposit}
                    className="px-2 py-0.5 rounded bg-[#27292d] hover:bg-[#31343a] text-[10.5px] font-medium text-[#dbdee3] cursor-pointer shrink-0"
                  >
                    MAX
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[#1b1d21] border border-[#dbdee3]/[0.07] p-3.5 space-y-2 text-[12px]">
                <div className="flex justify-between">
                  <span className="text-[#dbdee3]/55">Estimated LP Received</span>
                  <span className="font-mono-num font-medium text-[#dbdee3]">
                    {funding && funding.netUsdc == null ? "-" : (
                      <>{estLpReceived.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })} {summary.lpSymbol}{funding && ` ($${funding.netUsdc})`}</>
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#dbdee3]/55">Current LP Price</span>
                  <span className="font-mono-num text-[#dbdee3]">
                    ${summary.lpPrice.toFixed(4)}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between text-[11.5px] text-[#dbdee3]/55 mb-1.5">
                  <span>Amount ({summary.lpSymbol})</span>
                  <span className="font-mono-num text-[#dbdee3]/75">
                    LP: {lpBalance.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                  </span>
                </div>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 h-[38px] rounded-lg bg-[#1b1d21] border border-[#dbdee3]/[0.1] text-[13.5px] font-mono-num text-[#dbdee3] focus:outline-none focus:border-[#dbdee3]/30"
                />

                <div className="grid grid-cols-4 gap-1.5 mt-2">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        setAmount(((lpBalance * pct) / 100).toFixed(2))
                      }
                      className="py-1 rounded-md bg-[#1b1d21] hover:bg-[#27292d] border border-white/[0.07] text-[11px] font-mono-num text-[#dbdee3]/75 hover:text-[#dbdee3] transition-colors cursor-pointer"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[#1b1d21] border border-[#dbdee3]/[0.07] p-3.5 space-y-2 text-[12px]">
                <div className="flex justify-between">
                  <span className="text-[#dbdee3]/55">Estimated USDC Received</span>
                  <span className="font-mono-num font-medium text-[#dbdee3]">
                    ${estUsdcReceived.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#dbdee3]/55">Withdrawal Mode</span>
                  <span className="text-[#dbdee3]/80">Instant or FIFO Queue</span>
                </div>
              </div>
              <p className="text-[11px] text-[#dbdee3]/45 leading-relaxed">
                Queued FIFO withdrawal requests cannot be canceled once submitted.
              </p>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-[#dbdee3]/[0.08]">
          {side === "deposit" ? (
            <button
              type="button"
              disabled={!canDeposit}
              onClick={() => {
                if (funding) {
                  void funding.submit().catch(() => { /* Error is displayed below. */ });
                  return;
                }
                onDeposit(numericAmount);
                onClose();
              }}
              className="w-full h-[40px] rounded-lg text-[13px] font-semibold bg-[#549e55] hover:bg-[#4b8e4c] text-[#f3f5f4] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {funding?.busy ? (funding.statusMessage || "Confirming...") : "Confirm Deposit"}
            </button>
          ) : (
            <button
              type="button"
              disabled={!canWithdraw}
              onClick={() => {
                onWithdraw(numericAmount);
                onClose();
              }}
              className="w-full h-[40px] rounded-lg text-[13px] font-semibold bg-[#db6973] hover:bg-[#c75d66] text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Confirm Withdrawal
            </button>
          )}
          {funding?.error && <p role="alert" className="mt-2 text-[11px] text-[#db6973]">{funding.error}</p>}
        </div>
      </div>
    </div>
  );
}
