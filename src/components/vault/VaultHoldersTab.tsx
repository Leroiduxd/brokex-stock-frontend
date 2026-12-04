"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { fmtShares, fmtUsd, type LpHolderItem } from "../../data/vaultData";

const PAGE_SIZE = 10;

export function VaultHoldersTab({
  holders,
  meta,
  totalLpSupply,
  lpSymbol,
}: {
  holders: LpHolderItem[];
  meta: {
    totalHolders: number;
    top1ConcentrationPct: number;
    top5ConcentrationPct: number;
    top10ConcentrationPct: number;
    treasuryHeldLp: number;
    lockedEscrowedLp: number;
  };
  totalLpSupply: number;
  lpSymbol: string;
}) {
  const [page, setPage] = useState(1);
  const [selectedWallet, setSelectedWallet] = useState<LpHolderItem | null>(
    holders[0] ?? null
  );

  const totalPages = Math.max(1, Math.ceil(holders.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = holders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#1b1d21] bg-white/[0.06] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px overflow-hidden">
        {[
          { label: "Total LP Holders", value: String(meta.totalHolders) },
          { label: "Top 1 Concentration", value: `${meta.top1ConcentrationPct.toFixed(2)}%` },
          { label: "Top 5 Concentration", value: `${meta.top5ConcentrationPct.toFixed(1)}%` },
          { label: "Top 10 Concentration", value: `${meta.top10ConcentrationPct.toFixed(1)}%` },
          { label: `Circulating ${lpSymbol}`, value: fmtShares(totalLpSupply, 0) },
          { label: "Escrowed LP", value: fmtShares(meta.lockedEscrowedLp, 0) },
        ].map((item) => (
          <div key={item.label} className="bg-[#1b1d21] px-3.5 py-3">
            <div className="text-[11px] text-[#e8e8e6]/55">{item.label}</div>
            <div className="text-[15px] font-medium font-mono-num text-[#e8e8e6] mt-0.5">
              {item.value}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-[#1b1d21] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
          <span className="text-[13px] font-medium text-[#e8e8e6]">
            Top {lpSymbol} Holders
          </span>
          <span className="text-[11px] text-[#e8e8e6]/45">
            Click any wallet to inspect deposit &amp; withdrawal history
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11.5px] text-[#e8e8e6]/50">
                <th className="py-2.5 px-4 font-medium">Rank</th>
                <th className="py-2.5 px-3 font-medium">Wallet Address</th>
                <th className="py-2.5 px-3 font-medium text-right">{lpSymbol} Balance</th>
                <th className="py-2.5 px-3 font-medium text-right">Est. USD Value</th>
                <th className="py-2.5 px-4 font-medium text-right">% of Supply</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono-num">
              {visible.map((h) => {
                const isSelected = selectedWallet?.wallet === h.wallet;
                return (
                  <tr
                    key={h.rank}
                    onClick={() => setSelectedWallet(h)}
                    className={`hover:bg-white/[0.03] cursor-pointer transition-colors ${
                      isSelected ? "bg-white/[0.05]" : ""
                    }`}
                  >
                    <td className="py-2.5 px-4 text-[#e8e8e6]/60">#{h.rank}</td>
                    <td className="py-2.5 px-3 text-[#e8e8e6]">{h.wallet}</td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                      {h.lpBalance.toLocaleString("en-US")}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                      {fmtUsd(h.estimatedUsd)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#e8e8e6]/75">
                      {h.supplyPct.toFixed(2)}%
                    </td>
                  </tr>
                );
              })}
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

      {selectedWallet && (
        <div className="rounded-xl bg-[#1b1d21] p-4 space-y-3 text-[12px]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.07]">
            <div>
              <span className="text-[13px] font-medium text-[#f1f3f5]">
                Wallet Detail ·{" "}
                <span className="font-mono-num">{selectedWallet.wallet}</span>
              </span>
              <span className="ml-2 text-[11px] text-[#e8e8e6]/45">
                Rank #{selectedWallet.rank} ({selectedWallet.supplyPct.toFixed(2)}% of supply)
              </span>
            </div>
            <a
              href={`https://basescan.org/tx/${selectedWallet.lastTxHash}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11.5px] font-mono-num text-[#e8e8e6]/70 hover:text-[#f1f3f5]"
            >
              <span>Latest Tx: {selectedWallet.lastTxHash}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
            <div>
              <div className="font-sans text-[11px] text-[#e8e8e6]/50">Current Balance</div>
              <div className="text-[#f1f3f5] font-medium mt-0.5">
                {selectedWallet.lpBalance.toLocaleString("en-US")} {lpSymbol}
              </div>
            </div>
            <div>
              <div className="font-sans text-[11px] text-[#e8e8e6]/50">Total Deposited</div>
              <div className="text-[#549e55] font-medium mt-0.5">
                {fmtUsd(selectedWallet.totalDepositedUsd)}
              </div>
            </div>
            <div>
              <div className="font-sans text-[11px] text-[#e8e8e6]/50">Total Withdrawn</div>
              <div className="text-[#db6973] font-medium mt-0.5">
                {fmtUsd(selectedWallet.totalWithdrawnUsd)}
              </div>
            </div>
            <div>
              <div className="font-sans text-[11px] text-[#e8e8e6]/50">Last Activity</div>
              <div className="text-[#e8e8e6] mt-0.5">{selectedWallet.lastTxDate}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
