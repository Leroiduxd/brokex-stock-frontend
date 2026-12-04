"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import type { SupportedTicker } from "../../config/assets";
import {
  useStockHolders,
  useStockInsiders,
} from "../../hooks/useMarketData";

function fmtShares(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "-";
  if (v >= 1e9) return `${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  return v.toLocaleString("en-US");
}

function fmtVal(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "-";
  if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  return `$${v.toLocaleString("en-US")}`;
}

export function HoldersTab({ ticker }: { ticker: SupportedTicker }) {
  const [sub, setSub] = useState<"Institutional" | "Insiders">("Institutional");
  const [filter, setFilter] = useState("");

  const holdersQuery = useStockHolders(ticker);
  const insidersQuery = useStockInsiders(ticker);

  const holders = holdersQuery.data;
  const insiders = insidersQuery.data;

  const filteredInst = (holders?.topInstitutions ?? []).filter((h) =>
    (h.organization ?? "").toLowerCase().includes(filter.toLowerCase())
  );

  const filteredInsiders = (insiders?.transactions ?? []).filter((t) =>
    (t.filerName ?? "").toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="rounded-xl bg-[#1b1d21] border border-white/[0.08] overflow-hidden">
      {/* Sub-tabs + Breakdown badges */}
      <div className="px-4 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-lg bg-[#15171b] border border-white/[0.07] p-0.5">
          {(["Institutional", "Insiders"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSub(t)}
              className={`px-2.5 py-1 rounded-md text-[12px] font-medium cursor-pointer ${
                sub === t
                  ? "bg-[#27292d] text-[#e8e8e6]"
                  : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-[11.5px] font-mono-num text-[#e8e8e6]/65">
          <span>
            Institutions:{" "}
            {holders?.institutionsPercentHeld != null
              ? `${(holders.institutionsPercentHeld * 100).toFixed(1)}%`
              : "-"}
          </span>
          <span>
            Insiders:{" "}
            {holders?.insidersPercentHeld != null
              ? `${(holders.insidersPercentHeld * 100).toFixed(2)}%`
              : "-"}
          </span>
        </div>
      </div>

      {/* Filter input + 13F Disclosure Note */}
      <div className="px-4 py-2.5 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[#e8e8e6]/45 shrink-0" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={
              sub === "Institutional"
                ? "Search 13F institutional holders..."
                : "Search insider transactions..."
            }
            className="w-full bg-transparent text-[12.5px] text-[#e8e8e6] placeholder:text-[#e8e8e6]/40 focus:outline-none"
          />
        </div>
        <span className="text-[10.5px] text-[#e8e8e6]/40">
          Delayed SEC 13F / Form 4 equity filings (distinct from Base token holders)
        </span>
      </div>

      {sub === "Institutional" ? (
        holdersQuery.isLoading ? (
          <div className="p-8 text-center text-[13px] text-[#e8e8e6]/50">
            Loading institutional holders...
          </div>
        ) : filteredInst.length === 0 ? (
          <div className="p-8 text-center text-[13px] text-[#e8e8e6]/50">
            No institutional holder records available (N/A)
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11.5px] text-[#e8e8e6]/50">
                  <th className="py-2.5 px-4 font-medium">Holder</th>
                  <th className="py-2.5 px-3 font-medium text-right">Date</th>
                  <th className="py-2.5 px-3 font-medium text-right">Shares</th>
                  <th className="py-2.5 px-3 font-medium text-right">Value</th>
                  <th className="py-2.5 px-4 font-medium text-right">% Held</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono-num">
                {filteredInst.map((h, i) => (
                  <tr key={`${h.organization}-${i}`} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-4 font-sans text-[#e8e8e6]">
                      {h.organization ?? "-"}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]/55">
                      {h.reportDate ?? "-"}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                      {fmtShares(h.shares)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                      {fmtVal(h.value)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#549e55]">
                      {h.pctHeld != null ? `${(h.pctHeld * 100).toFixed(2)}%` : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : insidersQuery.isLoading ? (
        <div className="p-8 text-center text-[13px] text-[#e8e8e6]/50">
          Loading insider transactions...
        </div>
      ) : filteredInsiders.length === 0 ? (
        <div className="p-8 text-center text-[13px] text-[#e8e8e6]/50">
          No insider transactions available (N/A)
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11.5px] text-[#e8e8e6]/50">
                <th className="py-2.5 px-4 font-medium">Insider</th>
                <th className="py-2.5 px-3 font-medium">Role</th>
                <th className="py-2.5 px-3 font-medium text-right">Shares</th>
                <th className="py-2.5 px-3 font-medium text-right">Value</th>
                <th className="py-2.5 px-4 font-medium text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono-num">
              {filteredInsiders.map((t, i) => (
                <tr key={`${t.filerName}-${i}`} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 px-4 font-sans text-[#e8e8e6]">
                    {t.filerName ?? "-"}
                  </td>
                  <td className="py-2.5 px-3 font-sans text-[#e8e8e6]/60">
                    {t.filerRelation ?? "-"}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                    {fmtShares(t.shares)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                    {fmtVal(t.value)}
                  </td>
                  <td className="py-2.5 px-4 text-right text-[#e8e8e6]/55">
                    {t.startDate ?? "-"}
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
