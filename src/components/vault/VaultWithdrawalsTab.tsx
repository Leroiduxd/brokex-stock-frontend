"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import {
  fmtUsd,
  type FifoWithdrawalRequest,
  type VaultSummary,
  type WithdrawalStatus,
} from "../../data/vaultData";

const STATUS_STYLE: Record<WithdrawalStatus, string> = {
  Pending: "bg-white/[0.06] text-[#e8e8e6]/70",
  "Partially Filled": "bg-amber-500/15 text-amber-300",
  Completed: "bg-[#549e55]/15 text-[#549e55]",
  Claimable: "bg-[#549e55]/25 text-[#6fd370]",
};

const PAGE_SIZE = 10;

export function VaultWithdrawalsTab({
  requests,
  summary,
}: {
  requests: FifoWithdrawalRequest[];
  summary: VaultSummary;
}) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(requests.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = requests.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const totalRequestedUsdc = requests.reduce((s, r) => s + r.estimatedUsdc, 0);
  const totalProcessedUsdc = requests.reduce((s, r) => s + r.usdcPaid, 0);
  const remainingDemandUsdc = Math.max(0, totalRequestedUsdc - totalProcessedUsdc);
  const pendingCount = requests.filter(
    (r) => r.status === "Pending" || r.status === "Partially Filled"
  ).length;

  return (
    <div className="space-y-4">
      {/* Top Metrics */}
      <div className="rounded-xl bg-[#1b1d21] bg-white/[0.06] grid grid-cols-2 sm:grid-cols-5 gap-px overflow-hidden">
        <div className="bg-[#1b1d21] px-4 py-3">
          <div className="text-[11px] text-[#e8e8e6]/55">Total Requested</div>
          <div className="text-[15px] font-medium font-mono-num text-[#e8e8e6] mt-0.5">
            {fmtUsd(totalRequestedUsdc)}
          </div>
        </div>
        <div className="bg-[#1b1d21] px-4 py-3">
          <div className="text-[11px] text-[#e8e8e6]/55">Total Processed</div>
          <div className="text-[15px] font-medium font-mono-num text-[#549e55] mt-0.5">
            {fmtUsd(totalProcessedUsdc)}
          </div>
        </div>
        <div className="bg-[#1b1d21] px-4 py-3">
          <div className="text-[11px] text-[#e8e8e6]/55">Remaining Demand</div>
          <div className="text-[15px] font-medium font-mono-num text-[#e8e8e6] mt-0.5">
            {fmtUsd(remainingDemandUsdc)}
          </div>
        </div>
        <div className="bg-[#1b1d21] px-4 py-3">
          <div className="text-[11px] text-[#e8e8e6]/55">Immediately Avail.</div>
          <div className="text-[15px] font-medium font-mono-num text-[#549e55] mt-0.5">
            {fmtUsd(summary.idleUsdc, true)}
          </div>
        </div>
        <div className="bg-[#1b1d21] px-4 py-3">
          <div className="text-[11px] text-[#e8e8e6]/55">Pending Requests</div>
          <div className="text-[15px] font-medium font-mono-num text-[#e8e8e6] mt-0.5">
            {pendingCount}
          </div>
        </div>
      </div>

      {/* FIFO Queue Table */}
      <div className="rounded-xl bg-[#1b1d21] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#e8e8e6]">
            FIFO Withdrawal Queue ({requests.length})
          </span>
          <span className="text-[11px] text-[#e8e8e6]/45">
            Strict on-chain FIFO order · Non-cancelable
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-[#e8e8e6]/50 whitespace-nowrap">
                <th className="py-2.5 px-4 font-medium">Pos / ID</th>
                <th className="py-2.5 px-3 font-medium">Wallet</th>
                <th className="py-2.5 px-3 font-medium">Created</th>
                <th className="py-2.5 px-3 font-medium text-right">Requested LP</th>
                <th className="py-2.5 px-3 font-medium text-right">Est. USDC</th>
                <th className="py-2.5 px-3 font-medium text-right">Processed</th>
                <th className="py-2.5 px-3 font-medium text-right">Remaining LP</th>
                <th className="py-2.5 px-3 font-medium text-right">Completion</th>
                <th className="py-2.5 px-3 font-medium text-right">Claimable</th>
                <th className="py-2.5 px-4 font-medium text-right">Status / Tx</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono-num">
              {visible.map((r) => (
                <tr key={r.requestId} className="hover:bg-white/[0.02] whitespace-nowrap">
                  <td className="py-2.5 px-4 text-[#e8e8e6]">
                    #{r.requestId}
                    {r.queuePosition != null && (
                      <span className="ml-1.5 text-[10px] text-[#e8e8e6]/45">
                        (Q{r.queuePosition})
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-[#e8e8e6]/80">{r.wallet}</td>
                  <td className="py-2.5 px-3 font-sans text-[#e8e8e6]/55">{r.date}</td>
                  <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                    {r.requestedShares.toLocaleString("en-US")}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                    {fmtUsd(r.estimatedUsdc)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#549e55]">
                    {fmtUsd(r.usdcPaid)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#e8e8e6]/70">
                    {r.remainingShares.toLocaleString("en-US")}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-12 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full bg-[#549e55]"
                          style={{ width: `${r.completionPct}%` }}
                        />
                      </div>
                      <span className="text-[#e8e8e6]/80">{r.completionPct}%</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#6fd370]">
                    {r.claimableUsdc > 0 ? fmtUsd(r.claimableUsdc) : "—"}
                  </td>
                  <td className="py-2.5 px-4 text-right font-sans">
                    <div className="inline-flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-medium ${STATUS_STYLE[r.status]}`}
                      >
                        {r.status}
                      </span>
                      <a
                        href={`https://basescan.org/tx/${r.txHash}`}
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
