"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import {
  fmtUsd,
  type ActivityFilterType,
  type ProtocolActivityItem,
  type VolumeBreakdown,
} from "../../data/vaultData";

const FILTERS: ActivityFilterType[] = [
  "All",
  "LONG",
  "SHORT",
  "Deposits",
  "Withdrawals",
  "Liquidations",
  "Borrowing",
  "Repayments",
  "Interest",
  "Share Lending",
  "Share Returns",
  "Treasury Revenue",
];

const PAGE_SIZE = 15;

export function VaultActivityTab({
  activity,
  volumeStats,
}: {
  activity: ProtocolActivityItem[];
  volumeStats: VolumeBreakdown[];
}) {
  const [filter, setFilter] = useState<ActivityFilterType>("All");
  const [page, setPage] = useState(1);

  const filtered =
    filter === "All" ? activity : activity.filter((a) => a.type === filter);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <div className="space-y-4">
      {/* 24H / 7D / 30D Volume Breakdown */}
      <div className="rounded-xl bg-[#1b1d21] bg-white/[0.06] grid grid-cols-1 md:grid-cols-3 gap-px overflow-hidden">
        {volumeStats.map((v) => (
          <div key={v.period} className="bg-[#1b1d21] p-4 space-y-2 text-[12px]">
            <div className="text-[11.5px] font-medium text-[#e8e8e6]">
              {v.period} Protocol Flows
            </div>
            <div className="flex justify-between">
              <span className="text-[#e8e8e6]/55">Notional position volume</span>
              <span className="font-mono-num text-[#e8e8e6]">
                {fmtUsd(v.notionalPositionVolumeUsd, true)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#e8e8e6]/55">Actual swap volume</span>
              <span className="font-mono-num text-[#e8e8e6]">
                {fmtUsd(v.actualSwapVolumeUsd, true)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#e8e8e6]/55">LP deposits / withdrawals</span>
              <span className="font-mono-num text-[#549e55]">
                {fmtUsd(v.depositWithdrawFlowsUsd, true)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Event Table with Single-Line Horizontally Scrollable Filters (hidden scrollbar) */}
      <div className="rounded-xl bg-[#1b1d21] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.07] flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFilter(f);
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filter === f
                  ? "bg-[#27292d] text-[#f1f3f5]"
                  : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-[#e8e8e6]/50 whitespace-nowrap">
                <th className="py-2.5 px-4 font-medium">Timestamp</th>
                <th className="py-2.5 px-3 font-medium">Wallet</th>
                <th className="py-2.5 px-3 font-medium">Event</th>
                <th className="py-2.5 px-3 font-medium">Asset</th>
                <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                <th className="py-2.5 px-3 font-medium text-right">Leverage</th>
                <th className="py-2.5 px-3 font-medium">Details</th>
                <th className="py-2.5 px-4 font-medium text-right">Status / Tx</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono-num">
              {visible.map((item) => (
                <tr key={item.id} className="hover:bg-white/[0.02] whitespace-nowrap">
                  <td className="py-2.5 px-4 font-sans text-[#e8e8e6]/60">{item.date}</td>
                  <td className="py-2.5 px-3 text-[#e8e8e6]/80">{item.wallet}</td>
                  <td className="py-2.5 px-3 font-sans">
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-white/[0.06] text-[#e8e8e6]">
                      {item.type}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-[#e8e8e6]">{item.asset}</td>
                  <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                    {fmtUsd(item.amountUsd)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#e8e8e6]/70">
                    {item.leverage ?? "—"}
                  </td>
                  <td className="py-2.5 px-3 font-sans text-[#e8e8e6]/65 max-w-[260px] truncate">
                    {item.details}
                  </td>
                  <td className="py-2.5 px-4 text-right font-sans">
                    <div className="inline-flex items-center gap-2">
                      <span
                        className={`text-[11px] font-medium ${
                          item.status === "Confirmed"
                            ? "text-[#549e55]"
                            : "text-amber-300"
                        }`}
                      >
                        {item.status}
                      </span>
                      <a
                        href={`https://basescan.org/tx/${item.txHash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#e8e8e6]/45 hover:text-[#e8e8e6]"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="py-8 px-4 text-center text-[12px] text-[#e8e8e6]/45 font-sans"
                  >
                    No {filter} events in recent window.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination 1 2 3 4 */}
        <div className="px-4 py-2.5 border-t border-white/[0.07] flex items-center justify-between text-[11.5px]">
          <span className="text-[#e8e8e6]/45 font-mono-num">
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`w-7 h-7 rounded-md font-mono-num text-[11.5px] font-medium transition-colors cursor-pointer ${
                  currentPage === p
                    ? "bg-[#27292d] text-[#f1f3f5] border border-white/[0.12]"
                    : "text-[#e8e8e6]/55 hover:text-[#e8e8e6] hover:bg-white/[0.04]"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
