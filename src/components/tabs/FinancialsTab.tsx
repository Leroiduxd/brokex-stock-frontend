"use client";

import { useState } from "react";
import type { SupportedTicker } from "../../config/assets";
import {
  useStockFinancials,
  useStockStatistics,
} from "../../hooks/useMarketData";

type SubTab =
  | "Key Statistics"
  | "Income Statement"
  | "Balance Sheet"
  | "Cash Flow"
  | "Ratios";

type PeriodMode = "Annual" | "Quarterly" | "TTM";

const SUB_TABS: SubTab[] = [
  "Key Statistics",
  "Income Statement",
  "Balance Sheet",
  "Cash Flow",
  "Ratios",
];

function fmtMoney(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "-";
  const sign = v < 0 ? "-" : "";
  const abs = Math.abs(v);
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  return `${sign}$${abs.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

function fmtPct(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "-";
  return `${(v * 100).toFixed(2)}%`;
}

function fmtNum(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "-";
  return v.toFixed(2);
}

export function FinancialsTab({ ticker }: { ticker: SupportedTicker }) {
  const [subTab, setSubTab] = useState<SubTab>("Key Statistics");
  const [period, setPeriod] = useState<PeriodMode>("Annual");

  const finQuery = useStockFinancials(ticker);
  const statsQuery = useStockStatistics(ticker);

  const stats = statsQuery.data;
  const fin = finQuery.data;

  const periods =
    period === "Annual"
      ? fin?.annual ?? []
      : period === "Quarterly"
      ? fin?.quarterly ?? []
      : [];

  const isLoading = finQuery.isLoading || statsQuery.isLoading;

  return (
    <div className="rounded-xl bg-[#1b1d21] border border-white/[0.08] overflow-hidden">
      {/* Sub-tabs & Period Switcher (matches Perplexity Financials screenshot) */}
      <div className="px-4 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 flex-wrap">
          {SUB_TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSubTab(t)}
              className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                subTab === t
                  ? "bg-[#27292d] text-[#e8e8e6] border border-white/[0.08]"
                  : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center rounded-lg bg-[#15171b] border border-white/[0.07] p-0.5">
          {(["Annual", "Quarterly", "TTM"] as PeriodMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setPeriod(m)}
              className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                period === m
                  ? "bg-[#27292d] text-[#e8e8e6]"
                  : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-[13px] text-[#e8e8e6]/50">
          Loading financial data for {ticker}...
        </div>
      ) : subTab === "Key Statistics" || subTab === "Ratios" ? (
        <div className="divide-y divide-white/[0.06] text-[12.5px]">
          {(subTab === "Key Statistics"
            ? [
                { label: "Market Cap", value: fmtMoney(stats?.marketCap) },
                { label: "Enterprise Value", value: fmtMoney(stats?.enterpriseValue) },
                { label: "Trailing P/E", value: fmtNum(stats?.trailingPE) },
                { label: "Forward P/E", value: fmtNum(stats?.forwardPE) },
                { label: "EPS (TTM)", value: fmtMoney(stats?.epsTrailingTwelveMonths) },
                { label: "Forward EPS", value: fmtMoney(stats?.epsForward) },
                {
                  label: "Shares Outstanding",
                  value:
                    stats?.sharesOutstanding != null
                      ? `${(stats.sharesOutstanding / 1e9).toFixed(2)}B`
                      : "-",
                },
                { label: "Dividend Yield", value: fmtPct(stats?.dividendYield) },
                { label: "Beta", value: fmtNum(stats?.beta) },
              ]
            : [
                { label: "Trailing P/E", value: fmtNum(stats?.trailingPE) },
                { label: "Forward P/E", value: fmtNum(stats?.forwardPE) },
                { label: "PEG Ratio", value: fmtNum(stats?.pegRatio) },
                { label: "Price / Book", value: fmtNum(stats?.priceToBook) },
                { label: "Price / Sales", value: fmtNum(stats?.priceToSales) },
                { label: "Profit Margin", value: fmtPct(stats?.profitMargins) },
                { label: "Operating Margin", value: fmtPct(stats?.operatingMargins) },
                { label: "Return on Equity", value: fmtPct(stats?.returnOnEquity) },
              ]
          ).map((r) => (
            <div
              key={r.label}
              className="px-4 py-2.5 flex items-center justify-between hover:bg-white/[0.02]"
            >
              <span className="text-[#e8e8e6]/65">{r.label}</span>
              <span className="font-mono-num font-medium text-[#e8e8e6]">
                {r.value}
              </span>
            </div>
          ))}
        </div>
      ) : period === "TTM" || periods.length === 0 ? (
        <div className="p-8 text-center text-[13px] text-[#e8e8e6]/50">
          {period === "TTM"
            ? "TTM breakdown is not available from free Yahoo Finance statement history (use Annual or Quarterly)."
            : "Statement data unavailable (N/A)."}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-white/[0.07] bg-[#15171b]/60 text-[11.5px] text-[#e8e8e6]/55">
                <th className="py-2.5 px-4 font-medium">Metric</th>
                {periods.map((p, idx) => (
                  <th
                    key={p.endDate ?? idx}
                    className="py-2.5 px-3 font-medium text-right font-mono-num"
                  >
                    {p.endDate ?? "-"}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono-num">
              {(subTab === "Income Statement"
                ? [
                    {
                      label: "Total Revenue",
                      get: (p: (typeof periods)[number]) => fmtMoney(p.totalRevenue),
                    },
                    {
                      label: "Gross Profit",
                      get: (p: (typeof periods)[number]) => fmtMoney(p.grossProfit),
                    },
                    {
                      label: "Gross Margin",
                      get: (p: (typeof periods)[number]) =>
                        p.grossProfit != null && p.totalRevenue
                          ? fmtPct(p.grossProfit / p.totalRevenue)
                          : "-",
                    },
                    {
                      label: "Operating Income",
                      get: (p: (typeof periods)[number]) => fmtMoney(p.operatingIncome),
                    },
                    {
                      label: "EBITDA / EBIT",
                      get: (p: (typeof periods)[number]) => fmtMoney(p.ebitda),
                    },
                    {
                      label: "Net Income",
                      get: (p: (typeof periods)[number]) => fmtMoney(p.netIncome),
                    },
                  ]
                : subTab === "Balance Sheet"
                ? [
                    {
                      label: "Total Cash",
                      get: (p: (typeof periods)[number]) => fmtMoney(p.totalCash),
                    },
                    {
                      label: "Total Debt",
                      get: (p: (typeof periods)[number]) => fmtMoney(p.totalDebt),
                    },
                    {
                      label: "Net Cash",
                      get: (p: (typeof periods)[number]) =>
                        p.totalCash != null && p.totalDebt != null
                          ? fmtMoney(p.totalCash - p.totalDebt)
                          : "-",
                    },
                  ]
                : [
                    {
                      label: "Operating Cash Flow",
                      get: (p: (typeof periods)[number]) =>
                        fmtMoney(p.operatingCashflow),
                    },
                    {
                      label: "Free Cash Flow",
                      get: (p: (typeof periods)[number]) => fmtMoney(p.freeCashflow),
                    },
                  ]
              ).map((row) => (
                <tr key={row.label} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 px-4 font-sans text-[#e8e8e6]/75">
                    {row.label}
                  </td>
                  {periods.map((p, idx) => (
                    <td
                      key={p.endDate ?? idx}
                      className="py-2.5 px-3 text-right text-[#e8e8e6]"
                    >
                      {row.get(p)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
