"use client";

import { useState } from "react";
import { fmtUsd, type AssetExposureItem } from "../../data/vaultData";

export function VaultAssetsTab({
  assets,
}: {
  assets: AssetExposureItem[];
}) {
  const [selectedTicker, setSelectedTicker] = useState<string>(
    assets[0]?.ticker ?? "NVDA"
  );
  const selected =
    assets.find((a) => a.ticker === selectedTicker) ?? assets[0];

  return (
    <div className="space-y-4">
      {/* A. Asset Overview Table */}
      <div className="rounded-xl bg-[#1b1d21] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#e8e8e6]">
            Tokenized Equity Exposure Terminal
          </span>
          <span className="text-[11px] text-[#e8e8e6]/45">
            8 supported equities · Click any row for Exposure, Borrowing, Risk &amp; Performance
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-[#e8e8e6]/50 whitespace-nowrap">
                <th className="py-2.5 px-4 font-medium">Token</th>
                <th className="py-2.5 px-3 font-medium text-right">Mark Price</th>
                <th className="py-2.5 px-3 font-medium text-right">Shares Held</th>
                <th className="py-2.5 px-3 font-medium text-right">Lent (SHORT)</th>
                <th className="py-2.5 px-3 font-medium text-right">Avail. Lend</th>
                <th className="py-2.5 px-3 font-medium text-right">USD Value</th>
                <th className="py-2.5 px-3 font-medium text-right">LONG / SHORT OI</th>
                <th className="py-2.5 px-3 font-medium text-right">Avg Lev.</th>
                <th className="py-2.5 px-3 font-medium text-right">LONG / SHORT APR</th>
                <th className="py-2.5 px-3 font-medium text-right">Lend Util.</th>
                <th className="py-2.5 px-4 font-medium text-right">Provisions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono-num">
              {assets.map((a) => {
                const isSelected = a.ticker === selected?.ticker;
                return (
                  <tr
                    key={a.ticker}
                    onClick={() => setSelectedTicker(a.ticker)}
                    className={`hover:bg-white/[0.03] transition-colors cursor-pointer ${
                      isSelected ? "bg-white/[0.05]" : ""
                    }`}
                  >
                    <td className="py-2.5 px-4 font-sans">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={a.logoUrl}
                          alt={a.companyName}
                          className={`w-6 h-6 rounded-md shrink-0 ${
                            a.logoBgWhite
                              ? "bg-white object-contain p-0.5"
                              : "bg-[#15171b] object-cover"
                          }`}
                        />
                        <div>
                          <div className="font-medium text-[#e8e8e6]">{a.tokenSymbol}</div>
                          <div className="text-[10.5px] text-[#e8e8e6]/45">{a.ticker}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                      ${a.markPriceUsd.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                      {a.totalSharesHeld.toLocaleString("en-US", { maximumFractionDigits: 1 })}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]/80">
                      {a.sharesLentToShorts.toLocaleString("en-US", { maximumFractionDigits: 1 })}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]/80">
                      {a.availableSharesForLending.toLocaleString("en-US", { maximumFractionDigits: 1 })}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                      {fmtUsd(a.usdValue, true)}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <span className="text-[#549e55]">{fmtUsd(a.longOpenInterestUsd, true)}</span>
                      <span className="text-[#e8e8e6]/35"> / </span>
                      <span className="text-[#db6973]">{fmtUsd(a.shortOpenInterestUsd, true)}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                      {a.averageLeverage.toFixed(1)}x
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6] whitespace-nowrap">
                      {a.longBorrowAprPct.toFixed(1)}% / {a.shortBorrowAprPct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                      {a.lendingUtilizationPct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#e8e8e6]/75">
                      {fmtUsd(a.longProvisionUsd + a.shortProvisionUsd, true)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* B. Individual Asset Detail Panel */}
      {selected && (
        <div className="rounded-xl bg-[#1b1d21] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <img
                src={selected.logoUrl}
                alt={selected.companyName}
                className={`w-7 h-7 rounded-md shrink-0 ${
                  selected.logoBgWhite
                    ? "bg-white object-contain p-0.5"
                    : "bg-[#15171b] object-cover"
                }`}
              />
              <div>
                <div className="text-[13.5px] font-medium text-[#f1f3f5]">
                  {selected.companyName} ({selected.tokenSymbol})
                </div>
                <div className="text-[11px] text-[#e8e8e6]/45 font-mono-num">
                  Mark: ${selected.markPriceUsd.toFixed(2)} · Source: {selected.valuationSource}
                </div>
              </div>
            </div>
            <span className="text-[11px] text-[#e8e8e6]/45">
              Shares lent to SHORTs are a subset of LongManager inventory, not additional equity.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/[0.07] text-[12px]">
            <div className="p-4 space-y-2">
              <div className="text-[10.5px] uppercase tracking-wider font-medium text-[#e8e8e6]/50">
                Exposure
              </div>
              {[
                ["Total LONG exposure", fmtUsd(selected.longOpenInterestUsd, true)],
                ["Total SHORT exposure", fmtUsd(selected.shortOpenInterestUsd, true)],
                ["Net exposure", fmtUsd(selected.netExposureUsd, true)],
                ["Total shares held", selected.totalSharesHeld.toLocaleString("en-US")],
                ["Shares currently lent", selected.sharesLentToShorts.toLocaleString("en-US")],
                ["Available shares", selected.availableSharesForLending.toLocaleString("en-US")],
                ["Shares awaiting return", selected.sharesAwaitingReturn.toLocaleString("en-US")],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <span className="text-[#e8e8e6]/55">{k}</span>
                  <span className="font-mono-num text-[#e8e8e6]">{v}</span>
                </div>
              ))}
            </div>

            <div className="p-4 space-y-2">
              <div className="text-[10.5px] uppercase tracking-wider font-medium text-[#e8e8e6]/50">
                Borrowing
              </div>
              {[
                ["Current LONG APR", `${selected.longBorrowAprPct.toFixed(2)}%`],
                ["Current SHORT APR", `${selected.shortBorrowAprPct.toFixed(2)}%`],
                ["Weighted avg LONG APR", `${selected.weightedLongAprPct.toFixed(2)}%`],
                ["Weighted avg SHORT APR", `${selected.weightedShortAprPct.toFixed(2)}%`],
                ["Outstanding LONG debt", fmtUsd(selected.outstandingLongDebtUsd, true)],
                ["Shares borrowed (SHORT)", selected.sharesLentToShorts.toLocaleString("en-US")],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <span className="text-[#e8e8e6]/55">{k}</span>
                  <span className="font-mono-num text-[#e8e8e6]">{v}</span>
                </div>
              ))}
            </div>

            <div className="p-4 space-y-2">
              <div className="text-[10.5px] uppercase tracking-wider font-medium text-[#e8e8e6]/50">
                Risk &amp; Oracle
              </div>
              {[
                ["Credit provisions", fmtUsd(selected.longProvisionUsd + selected.shortProvisionUsd, true)],
                ["Open LONG positions", String(selected.openLongPositions)],
                ["Open SHORT positions", String(selected.openShortPositions)],
                ["Average leverage", `${selected.averageLeverage.toFixed(1)}x`],
                ["Last oracle update", selected.lastUpdate],
                ["Valuation source", selected.valuationSource],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <span className="text-[#e8e8e6]/55">{k}</span>
                  <span className="font-mono-num text-[#e8e8e6] text-right truncate max-w-[140px]">
                    {v}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-4 space-y-2">
              <div className="text-[10.5px] uppercase tracking-wider font-medium text-[#e8e8e6]/50">
                Performance (30D)
              </div>
              {[
                ["Fees generated", fmtUsd(selected.feesGeneratedUsd, true)],
                ["Accrued interest", fmtUsd(selected.accruedInterestUsd, true)],
                ["Lending utilization", `${selected.lendingUtilizationPct.toFixed(1)}%`],
                ["30D APR range", `${(selected.longBorrowAprPct - 1.4).toFixed(1)}% – ${selected.longBorrowAprPct.toFixed(1)}%`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <span className="text-[#e8e8e6]/55">{k}</span>
                  <span className="font-mono-num text-[#549e55]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
