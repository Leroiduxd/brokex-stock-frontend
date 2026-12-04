"use client";

import { ChevronRight } from "lucide-react";
import type { AssetExposureItem, VaultSummary } from "../../data/vaultData";

function fmtUsd(v: number) {
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}k`;
  return `$${v.toFixed(0)}`;
}

export function VaultOverviewExtras({
  summary,
  assets,
  onSelectAssetTab,
}: {
  summary: VaultSummary;
  assets: AssetExposureItem[];
  onSelectAssetTab: (ticker: string) => void;
}) {
  const grossAssets =
    summary.idleUsdc + summary.aaveVaultUsdc + summary.outstandingLoansUsdc;
  const idlePct = grossAssets > 0 ? (summary.idleUsdc / grossAssets) * 100 : 0;
  const aavePct = grossAssets > 0 ? (summary.aaveVaultUsdc / grossAssets) * 100 : 0;
  const loansPct = grossAssets > 0 ? (summary.outstandingLoansUsdc / grossAssets) * 100 : 0;
  const yieldDiffPts = summary.apyPct - summary.aaveSupplyApyPct;

  return (
    <div className="space-y-5 mt-5">
      {/* Capital Allocation + Yield Comparison */}
      <section className="rounded-xl bg-[#1b1d21] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
          <span className="text-[13px] font-medium text-[#e8e8e6]">
            Capital Allocation
          </span>
          <span className="text-[11px] text-[#e8e8e6]/45 font-mono-num">
            BrokexVault NAV: {fmtUsd(summary.tvlUsd)}
          </span>
        </div>

        <div className="p-4 space-y-4">
          {/* Sober Horizontal Allocation Bar */}
          <div>
            <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden flex gap-0.5">
              <div
                style={{ width: `${idlePct}%` }}
                className="bg-[#e8e8e6]/75"
                title={`Idle USDC: ${idlePct.toFixed(1)}%`}
              />
              <div
                style={{ width: `${aavePct}%` }}
                className="bg-[#20b8cd]"
                title={`Aave V4 Vault: ${aavePct.toFixed(1)}%`}
              />
              <div
                style={{ width: `${loansPct}%` }}
                className="bg-[#549e55]"
                title={`Outstanding Long Loans: ${loansPct.toFixed(1)}%`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-2.5 text-[11.5px] text-[#e8e8e6]/65">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#e8e8e6]/75" />
                Idle USDC ({idlePct.toFixed(1)}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#20b8cd]" />
                Aave V4 Vault ({aavePct.toFixed(1)}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#549e55]" />
                Outstanding Loans ({loansPct.toFixed(1)}%)
              </span>
            </div>
          </div>

          {/* Exact Accounting Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 pt-3 border-t border-white/[0.06] text-[12px]">
            <div className="flex items-center justify-between">
              <span className="text-[#e8e8e6]/55">Total USDC Assets (NAV)</span>
              <span className="font-mono-num font-medium text-[#e8e8e6]">
                {fmtUsd(summary.tvlUsd)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#e8e8e6]/55">Idle USDC (ex-FIFO)</span>
              <span className="font-mono-num text-[#e8e8e6]">
                {fmtUsd(summary.idleUsdc)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#e8e8e6]/55">Supplied to Aave V4</span>
              <span className="font-mono-num text-[#e8e8e6]">
                {fmtUsd(summary.aaveVaultUsdc)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#e8e8e6]/55">Outstanding USDC Loans</span>
              <span className="font-mono-num text-[#e8e8e6]">
                {fmtUsd(summary.outstandingLoansUsdc)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#e8e8e6]/55">Available Liquidity</span>
              <span className="font-mono-num text-[#e8e8e6]">
                {fmtUsd(summary.availableLiquidityUsd)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#e8e8e6]/55">Credit Provisions</span>
              <span className="font-mono-num text-[#db6973]">
                -{fmtUsd(summary.creditProvisionsUsdc)}
              </span>
            </div>
          </div>

          {/* Comparable Yield Comparison */}
          <div className="pt-3 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
            <div className="rounded-lg bg-[#15171b] border border-white/[0.06] px-3 py-2.5 flex items-center justify-between">
              <span className="text-[#e8e8e6]/55">Brokex Vault APY (30D ann.)</span>
              <span className="font-mono-num font-medium text-[#e8e8e6]">
                {summary.apyPct.toFixed(2)}%
              </span>
            </div>
            <div className="rounded-lg bg-[#15171b] border border-white/[0.06] px-3 py-2.5 flex items-center justify-between">
              <span className="text-[#e8e8e6]/55">Aave V4 USDC APY (30D ann.)</span>
              <span className="font-mono-num font-medium text-[#e8e8e6]">
                {summary.aaveSupplyApyPct.toFixed(2)}%
              </span>
            </div>
            <div className="rounded-lg bg-[#15171b] border border-white/[0.06] px-3 py-2.5 flex items-center justify-between">
              <span className="text-[#e8e8e6]/55">Spread vs Aave</span>
              <span className="font-mono-num font-medium text-[#549e55]">
                +{yieldDiffPts.toFixed(2)} pp
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Asset Exposure Table */}
      <section className="rounded-xl bg-[#1b1d21] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
          <span className="text-[13px] font-medium text-[#e8e8e6]">
            Asset Exposure
          </span>
          <button
            type="button"
            onClick={() => onSelectAssetTab(assets[0]?.ticker ?? "NVDA")}
            className="inline-flex items-center gap-1 text-[11.5px] text-[#e8e8e6]/55 hover:text-[#e8e8e6] cursor-pointer"
          >
            <span>Detailed breakdown</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11.5px] text-[#e8e8e6]/50">
                <th className="py-2.5 px-4 font-medium">Asset</th>
                <th className="py-2.5 px-3 font-medium text-right">Held (LongManager)</th>
                <th className="py-2.5 px-3 font-medium text-right">Long OI</th>
                <th className="py-2.5 px-3 font-medium text-right">Short OI</th>
                <th className="py-2.5 px-3 font-medium text-right">Lending Util.</th>
                <th className="py-2.5 px-4 font-medium text-right">Provisions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono-num">
              {assets.map((a) => (
                <tr
                  key={a.ticker}
                  onClick={() => onSelectAssetTab(a.ticker)}
                  className="hover:bg-white/[0.025] transition-colors cursor-pointer"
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
                        <span className="font-medium text-[#e8e8e6]">
                          {a.tokenSymbol}
                        </span>
                        <span className="text-[#e8e8e6]/45 text-[11px] ml-1.5">
                          {a.ticker}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                    {a.totalSharesHeld.toLocaleString("en-US", {
                      maximumFractionDigits: 1,
                    })}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#549e55]">
                    {fmtUsd(a.longOpenInterestUsd)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#db6973]">
                    {fmtUsd(a.shortOpenInterestUsd)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#e8e8e6]">
                    {a.lendingUtilizationPct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-4 text-right text-[#e8e8e6]/70">
                    {fmtUsd(a.longProvisionUsd + a.shortProvisionUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
