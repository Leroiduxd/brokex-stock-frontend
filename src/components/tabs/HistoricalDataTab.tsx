"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import type { TokenizedAssetConfig } from "../../config/assets";
import {
  useGeckoOhlcv,
  useStockHistorical,
  type ChartTimeframe,
} from "../../hooks/useMarketData";

export function HistoricalDataTab({ asset }: { asset: TokenizedAssetConfig }) {
  const [source, setSource] = useState<"equity" | "onchain">("equity");
  const [equityRange, setEquityRange] = useState<"1M" | "6M" | "1Y" | "5Y">("1Y");
  const [tokenTf, setTokenTf] = useState<ChartTimeframe>("1D");

  const eqQuery = useStockHistorical(asset.ticker, equityRange, source === "equity");
  const gtQuery = useGeckoOhlcv(asset.ticker, tokenTf);

  const rows =
    source === "equity"
      ? (eqQuery.data?.candles ?? []).map((c) => ({
          date: c.date,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume,
        }))
      : [...(gtQuery.data ?? [])].reverse().map((c) => ({
          date: new Date(c.time * 1000).toISOString().slice(0, 16).replace("T", " "),
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume,
        }));

  const isLoading = source === "equity" ? eqQuery.isLoading : gtQuery.isLoading;

  const exportCsv = () => {
    if (rows.length === 0) return;
    const header = "Date,Open,High,Low,Close,Volume\n";
    const body = rows
      .map(
        (r) =>
          `${r.date},${r.open ?? ""},${r.high ?? ""},${r.low ?? ""},${r.close ?? ""},${
            r.volume ?? ""
          }`
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${asset.ticker}_${source}_historical.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl bg-[#1b1d21] border border-white/[0.08] overflow-hidden">
      {/* Controls Bar */}
      <div className="px-4 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Source Toggle */}
          <div className="inline-flex items-center rounded-lg bg-[#15171b] border border-white/[0.07] p-0.5">
            <button
              type="button"
              onClick={() => setSource("equity")}
              className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium cursor-pointer ${
                source === "equity"
                  ? "bg-[#27292d] text-[#e8e8e6]"
                  : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
              }`}
            >
              Real Equity ({asset.ticker})
            </button>
            <button
              type="button"
              onClick={() => setSource("onchain")}
              className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium cursor-pointer ${
                source === "onchain"
                  ? "bg-[#27292d] text-[#e8e8e6]"
                  : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
              }`}
            >
              On-Chain ({asset.tokenSymbol})
            </button>
          </div>

          {/* Period Selector */}
          <div className="inline-flex items-center rounded-lg bg-[#15171b] border border-white/[0.07] p-0.5">
            {source === "equity"
              ? (["1M", "6M", "1Y", "5Y"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setEquityRange(r)}
                    className={`px-2 py-1 rounded-md text-[11.5px] font-medium cursor-pointer ${
                      equityRange === r
                        ? "bg-[#27292d] text-[#e8e8e6]"
                        : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
                    }`}
                  >
                    {r}
                  </button>
                ))
              : (["5m", "15m", "1H", "4H", "1D"] as ChartTimeframe[]).map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTokenTf(tf)}
                    className={`px-2 py-1 rounded-md text-[11.5px] font-medium cursor-pointer ${
                      tokenTf === tf
                        ? "bg-[#27292d] text-[#e8e8e6]"
                        : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
                    }`}
                  >
                    {tf}
                  </button>
                ))}
          </div>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={rows.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#15171b] hover:bg-[#27292d] border border-white/[0.08] text-[12px] text-[#e8e8e6] transition-colors cursor-pointer disabled:opacity-40"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-[13px] text-[#e8e8e6]/50">
          Loading historical OHLCV...
        </div>
      ) : rows.length === 0 ? (
        <div className="p-8 text-center text-[13px] text-[#e8e8e6]/50">
          Historical data unavailable (N/A)
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[440px] overflow-y-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead className="sticky top-0 bg-[#1b1d21] border-b border-white/[0.07]">
              <tr className="text-[11.5px] text-[#e8e8e6]/55">
                <th className="py-2.5 px-4 font-medium">Date</th>
                <th className="py-2.5 px-3 font-medium text-right">Open</th>
                <th className="py-2.5 px-3 font-medium text-right">High</th>
                <th className="py-2.5 px-3 font-medium text-right">Low</th>
                <th className="py-2.5 px-3 font-medium text-right">Close</th>
                <th className="py-2.5 px-4 font-medium text-right">Volume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono-num">
              {rows.slice(0, 60).map((r, i) => (
                <tr key={`${r.date}-${i}`} className="hover:bg-white/[0.02]">
                  <td className="py-2 px-4 text-[#e8e8e6]">{r.date}</td>
                  <td className="py-2 px-3 text-right text-[#e8e8e6]/80">
                    {r.open != null ? `$${r.open.toFixed(2)}` : "-"}
                  </td>
                  <td className="py-2 px-3 text-right text-[#e8e8e6]/80">
                    {r.high != null ? `$${r.high.toFixed(2)}` : "-"}
                  </td>
                  <td className="py-2 px-3 text-right text-[#e8e8e6]/80">
                    {r.low != null ? `$${r.low.toFixed(2)}` : "-"}
                  </td>
                  <td className="py-2 px-3 text-right font-medium text-[#e8e8e6]">
                    {r.close != null ? `$${r.close.toFixed(2)}` : "-"}
                  </td>
                  <td className="py-2 px-4 text-right text-[#e8e8e6]/65">
                    {r.volume != null
                      ? r.volume >= 1e6
                        ? `${(r.volume / 1e6).toFixed(1)}M`
                        : r.volume.toLocaleString("en-US", { maximumFractionDigits: 2 })
                      : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
