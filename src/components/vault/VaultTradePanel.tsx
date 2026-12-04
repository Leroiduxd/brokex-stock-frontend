"use client";

import { useState } from "react";
import type { ProtocolActivityItem, VaultSummary } from "../../data/vaultData";

interface VaultTradePanelProps {
  summary: VaultSummary;
  usdcBalance: number;
  lpBalance: number;
  activity: ProtocolActivityItem[];
  onDeposit: (usdcAmount: number) => void;
  onWithdraw: (lpAmount: number) => void;
}

export function VaultTradePanel({
  summary,
  usdcBalance,
  lpBalance,
  activity,
  onDeposit,
  onWithdraw,
}: VaultTradePanelProps) {
  const [tab, setTab] = useState<"Buy" | "Sell">("Buy");
  const [amount, setAmount] = useState("1000");

  const numericAmount = Math.max(0, Number(amount) || 0);
  const estLpReceived = numericAmount / summary.lpPrice;
  const estUsdcReceived = numericAmount * summary.lpPrice;

  const canDeposit = numericAmount > 0 && numericAmount <= usdcBalance;
  const canWithdraw = numericAmount > 0 && numericAmount <= lpBalance;

  return (
    <aside className="space-y-4">
      {/* Buy / Sell LP Token Card */}
      <div className="rounded-xl bg-[#1b1d21] border border-white/[0.08] p-4">
        {/* Buy / Sell Segmented Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#15171b] border border-white/[0.07] mb-4">
          {(["Buy", "Sell"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setAmount(t === "Buy" ? "1000" : lpBalance > 0 ? lpBalance.toFixed(2) : "0");
              }}
              className={`py-1.5 rounded-md text-[12.5px] font-medium transition-colors cursor-pointer ${
                tab === t
                  ? "bg-[#27292d] text-[#e8e8e6]"
                  : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "Buy" ? (
          <div className="space-y-3.5">
            <div>
              <div className="flex items-center justify-between text-[11.5px] text-[#e8e8e6]/55 mb-1.5">
                <span>Amount (USDC)</span>
                <button
                  type="button"
                  onClick={() => setAmount(usdcBalance.toFixed(2))}
                  className="font-mono-num text-[#e8e8e6]/75 hover:text-[#e8e8e6] cursor-pointer"
                >
                  Balance: ${usdcBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </button>
              </div>
              <div className="flex items-center gap-2 px-3 h-[38px] rounded-lg bg-[#15171b] border border-white/[0.08] focus-within:border-white/[0.22]">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-transparent text-[14px] font-mono-num text-[#e8e8e6] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setAmount(usdcBalance.toFixed(2))}
                  className="px-2 py-0.5 rounded bg-[#27292d] hover:bg-[#31343a] text-[10.5px] font-medium text-[#e8e8e6] cursor-pointer shrink-0"
                >
                  MAX
                </button>
              </div>
            </div>

            <div className="rounded-lg bg-[#15171b] border border-white/[0.06] p-3 space-y-2 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[#e8e8e6]/55">Estimated LP Received</span>
                <span className="font-mono-num font-medium text-[#e8e8e6]">
                  {estLpReceived.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  blpUSDC
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#e8e8e6]/55">Current LP Price</span>
                <span className="font-mono-num text-[#e8e8e6]">
                  ${summary.lpPrice.toFixed(4)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!canDeposit}
              onClick={() => {
                onDeposit(numericAmount);
                setAmount("1000");
              }}
              className="w-full h-[38px] rounded-lg text-[13px] font-medium bg-[#549e55] hover:bg-[#4b8e4c] text-[#f3f5f4] border border-white/[0.08] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Deposit
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div>
              <div className="flex items-center justify-between text-[11.5px] text-[#e8e8e6]/55 mb-1.5">
                <span>Amount (blpUSDC)</span>
                <span className="font-mono-num text-[#e8e8e6]/75">
                  LP: {lpBalance.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex items-center px-3 h-[38px] rounded-lg bg-[#15171b] border border-white/[0.08] focus-within:border-white/[0.22]">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-transparent text-[14px] font-mono-num text-[#e8e8e6] focus:outline-none"
                />
              </div>

              {/* 25 / 50 / 75 / 100% Quick Select */}
              <div className="grid grid-cols-4 gap-1.5 mt-2">
                {[25, 50, 75, 100].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() =>
                      setAmount(((lpBalance * pct) / 100).toFixed(2))
                    }
                    className="py-1 rounded-md bg-[#15171b] hover:bg-[#27292d] border border-white/[0.07] text-[11px] font-mono-num text-[#e8e8e6]/75 hover:text-[#e8e8e6] transition-colors cursor-pointer"
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-[#15171b] border border-white/[0.06] p-3 space-y-2 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[#e8e8e6]/55">Estimated USDC Received</span>
                <span className="font-mono-num font-medium text-[#e8e8e6]">
                  ${estUsdcReceived.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#e8e8e6]/55">Current LP Price</span>
                <span className="font-mono-num text-[#e8e8e6]">
                  ${summary.lpPrice.toFixed(4)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!canWithdraw}
              onClick={() => {
                onWithdraw(numericAmount);
                setAmount("0");
              }}
              className="w-full h-[38px] rounded-lg text-[13px] font-medium bg-[#db6973] hover:bg-[#c75d66] text-[#f5f3f3] border border-white/[0.08] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Withdraw
            </button>
          </div>
        )}
      </div>

      {/* Light Recent Vault Activity Card */}
      <div className="rounded-xl bg-[#1b1d21] border border-white/[0.08] p-4">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[12px] font-medium text-[#e8e8e6]">
            Recent Vault Activity
          </span>
          <span className="text-[10.5px] text-[#e8e8e6]/40">Base</span>
        </div>

        <div className="divide-y divide-white/[0.06] text-[12px]">
          {activity.slice(0, 4).map((item) => (
            <div
              key={item.id}
              className="py-2 last:pb-0 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`text-[11px] font-medium ${
                    item.type === "Deposits"
                      ? "text-[#549e55]"
                      : "text-[#db6973]"
                  }`}
                >
                  {item.type}
                </span>
                <span className="text-[#e8e8e6]/45 text-[11px]">
                  {item.date}
                </span>
              </div>
              <span className="font-mono-num text-[#e8e8e6]">
                ${item.amountUsd.toLocaleString("en-US", { maximumFractionDigits: 0 })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
