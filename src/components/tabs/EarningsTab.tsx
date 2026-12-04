"use client";

import { ExternalLink, Calendar } from "lucide-react";
import type { SupportedTicker } from "../../config/assets";
import {
  useStockEarnings,
  useStockSecFilings,
} from "../../hooks/useMarketData";

export function EarningsTab({ ticker }: { ticker: SupportedTicker }) {
  const earningsQuery = useStockEarnings(ticker);
  const secQuery = useStockSecFilings(ticker);

  const history = earningsQuery.data?.history ?? [];
  const nextDate = earningsQuery.data?.nextEarningsDate;
  const filings = (secQuery.data?.filings ?? []).filter((f) =>
    ["10-K", "10-Q", "8-K"].includes(f.form)
  );

  return (
    <div className="space-y-4">
      {/* Next Earnings Banner + Historical EPS Visual */}
      <div className="rounded-xl bg-[#1b1d21] border border-white/[0.08] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
          <h2 className="text-[14px] font-medium text-[#e8e8e6]">
            Quarterly EPS History ({ticker})
          </h2>
          <div className="inline-flex items-center gap-1.5 text-[12px] text-[#e8e8e6]/65 font-mono-num">
            <Calendar className="w-3.5 h-3.5 text-[#e8e8e6]/45" />
            <span>
              Next Earnings:{" "}
              {nextDate ? new Date(nextDate).toLocaleDateString("en-US") : "-"}
            </span>
          </div>
        </div>

        {earningsQuery.isLoading ? (
          <div className="py-8 text-center text-[13px] text-[#e8e8e6]/50">
            Loading earnings history...
          </div>
        ) : history.length === 0 ? (
          <div className="py-8 text-center text-[13px] text-[#e8e8e6]/50">
            Earnings history unavailable (N/A)
          </div>
        ) : (
          <div className="overflow-x-auto mt-2">
              <table className="w-full text-left text-[12.5px]">
                <thead>
                  <tr className="text-[11.5px] text-[#e8e8e6]/50 border-b border-white/[0.06]">
                    <th className="py-2 font-medium">Quarter</th>
                    <th className="py-2 font-medium text-right">EPS Estimate</th>
                    <th className="py-2 font-medium text-right">EPS Actual</th>
                    <th className="py-2 font-medium text-right">Surprise</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] font-mono-num">
                  {history.map((h, i) => (
                    <tr key={h.quarter ?? i}>
                      <td className="py-2.5 text-[#e8e8e6]">{h.quarter ?? "-"}</td>
                      <td className="py-2.5 text-right text-[#e8e8e6]/65">
                        {h.epsEstimate != null ? `$${h.epsEstimate.toFixed(2)}` : "-"}
                      </td>
                      <td className="py-2.5 text-right text-[#e8e8e6]">
                        {h.epsActual != null ? `$${h.epsActual.toFixed(2)}` : "-"}
                      </td>
                      <td
                        className={`py-2.5 text-right font-medium ${
                          (h.surprisePercent ?? 0) >= 0
                            ? "text-[#549e55]"
                            : "text-[#db6973]"
                        }`}
                      >
                        {h.surprisePercent != null
                          ? `${h.surprisePercent >= 0 ? "+" : ""}${(
                              h.surprisePercent * 100
                            ).toFixed(2)}%`
                          : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
        )}
      </div>

      {/* Official SEC EDGAR Filings */}
      <div className="rounded-xl bg-[#1b1d21] border border-white/[0.08] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
          <span className="text-[13.5px] font-medium text-[#e8e8e6]">
            Official SEC EDGAR Filings
          </span>
          <span className="text-[11px] text-[#e8e8e6]/45 font-mono-num">
            {secQuery.data?.cik ? `CIK ${secQuery.data.cik}` : "SEC.gov"}
          </span>
        </div>

        {secQuery.isLoading ? (
          <div className="p-6 text-center text-[12.5px] text-[#e8e8e6]/50">
            Loading SEC EDGAR filings...
          </div>
        ) : filings.length === 0 ? (
          <div className="p-6 text-center text-[12.5px] text-[#e8e8e6]/50">
            No recent 10-K / 10-Q / 8-K filings found.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] text-[12.5px]">
            {filings.slice(0, 10).map((f) => (
              <div
                key={f.accessionNumber}
                className="px-4 py-2.5 flex items-center justify-between gap-4 hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="px-2 py-0.5 rounded bg-[#27292d] text-[11px] font-mono-num font-medium text-[#e8e8e6] shrink-0">
                    {f.form}
                  </span>
                  <span className="text-[#e8e8e6]/80 truncate">
                    {f.primaryDocDescription || f.primaryDocument || f.accessionNumber}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono-num">
                  <span className="text-[11.5px] text-[#e8e8e6]/50">
                    {f.filingDate}
                  </span>
                  {f.documentUrl && (
                    <a
                      href={f.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#e8e8e6]/70 hover:text-[#f1f3f5] hover:underline inline-flex items-center gap-1 text-[11.5px] font-sans transition-colors"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
