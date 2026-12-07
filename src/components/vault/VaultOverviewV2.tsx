"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { fmtPct, fmtShares, fmtUsd, type VaultSummary } from "../../data/vaultData";
import { VaultChart } from "./VaultChart";
import { MetricTooltip } from "./VaultMetricPrimitives";

export function VaultOverviewV2({
  summary,
  onOpenAssets,
  mobileActionSlot,
}: {
  summary: VaultSummary;
  onOpenAssets: () => void;
  mobileActionSlot?: ReactNode;
}) {
  const [showFormula, setShowFormula] = useState(false);

  const grossVaultAssets =
    summary.idleUsdc + summary.aaveVaultUsdc + summary.outstandingLoansUsdc;
  const idlePct = grossVaultAssets > 0 ? (summary.idleUsdc / grossVaultAssets) * 100 : 0;
  const aavePct = grossVaultAssets > 0 ? (summary.aaveVaultUsdc / grossVaultAssets) * 100 : 0;
  const longPct = grossVaultAssets > 0 ? (summary.outstandingLoansUsdc / grossVaultAssets) * 100 : 0;
  const liquidityToNavPct = summary.tvlUsd > 0 ? (summary.idleUsdc / summary.tvlUsd) * 100 : 0;
  const pendingToNavPct = summary.tvlUsd > 0 ? (summary.queuedWithdrawalUsdc / summary.tvlUsd) * 100 : 0;

  return (
    <div className="space-y-5">
      {/* Main Interactive Chart */}
      <VaultChart summary={summary} />

      {/* Mobile Deposit / Withdraw right below the chart */}
      {mobileActionSlot && (
        <div className="xl:hidden">{mobileActionSlot}</div>
      )}

      {/* A. Main KPI Strip */}
      <section className="rounded-xl bg-[#1b1d21] overflow-hidden">
        <div className="px-4 py-2.5 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12.5px] font-medium text-[#e8e8e6]">
            Key Vault Metrics
          </span>
          <span className="text-[11px] text-[#e8e8e6]/45 font-mono-num">
            BrokexVault · Base Mainnet
          </span>
        </div>

        <div className="bg-white/[0.06] grid grid-cols-2 lg:grid-cols-3 gap-px">
          <div className="bg-[#1b1d21] p-4 space-y-1">
            <div className="text-[11.5px] text-[#e8e8e6]/55">
              <MetricTooltip
                label="LP NAV"
                definition="Net Asset Value attributable to brkUSDC holders: (Idle USDC - Unclaimed) + Vault Aave V4 Supply + LongManager Debt - Credit Provisions."
                source="BrokexVault.totalAssets()"
                unit="USDC (6 dec)"
              />
            </div>
            <div className="text-[18px] font-medium font-mono-num text-[#f1f3f5]">
              {fmtUsd(summary.tvlUsd, true)}
            </div>
          </div>

          <div className="bg-[#1b1d21] p-4 space-y-1">
            <div className="text-[11.5px] text-[#e8e8e6]/55">
              <MetricTooltip
                label="LP Token Price (brkUSDC)"
                definition="Current redemption value per 1 brkUSDC share (9 decimals, decimalsOffset = 3): totalAssets() / totalSupply()."
                source="ERC-4626 convertToAssets(1e9)"
                unit="USDC / brkUSDC"
              />
            </div>
            <div className="text-[18px] font-medium font-mono-num text-[#f1f3f5]">
              ${summary.lpPrice.toFixed(4)}
            </div>
          </div>

          <div className="bg-[#1b1d21] p-4 space-y-1">
            <div className="text-[11.5px] text-[#e8e8e6]/55">
              <MetricTooltip
                label="Total LP Supply"
                definition="Total circulating ERC-4626 brkUSDC shares including shares queued in the FIFO withdrawal queue."
                source="BrokexVault.totalSupply()"
                unit="brkUSDC (9 dec)"
              />
            </div>
            <div className="text-[18px] font-medium font-mono-num text-[#f1f3f5]">
              {fmtShares(summary.totalLpSupply, 0)} brkUSDC
            </div>
          </div>

          <div className="bg-[#1b1d21] p-4 space-y-1">
            <div className="text-[11.5px] text-[#e8e8e6]/55">
              <MetricTooltip
                label="Realized LP APY (30D ann.)"
                definition="Historical 30-day realized share-price growth annualized. Historical performance is not a guarantee of future returns."
                source="30D NAV Snapshots"
                unit="% APY"
              />
            </div>
            <div className="text-[18px] font-medium font-mono-num text-[#549e55]">
              {summary.apyPct.toFixed(2)}%
            </div>
            <div className="text-[10.5px] text-[#e8e8e6]/40">
              30D annualized · Historical, not guaranteed
            </div>
          </div>

          <div className="bg-[#1b1d21] p-4 space-y-1">
            <div className="text-[11.5px] text-[#e8e8e6]/55">
              <MetricTooltip
                label="Vault Utilization"
                definition="Share of LP NAV actively lent to LongManager positions: totalLongDebtUsdc / totalAssets."
                source="LongManager + BrokexVault"
                unit="%"
              />
            </div>
            <div className="text-[18px] font-medium font-mono-num text-[#f1f3f5]">
              {fmtPct(summary.utilizationPct, 2)}
            </div>
          </div>

          <div className="bg-[#1b1d21] p-4 space-y-1">
            <div className="text-[11.5px] text-[#e8e8e6]/55">
              <MetricTooltip
                label="Immediately Available Liquidity"
                definition="Idle USDC held directly in BrokexVault excluding unclaimed fallback pull balances."
                source="USDC.balanceOf(vault) - totalUnclaimedUsdc"
                unit="USDC (6 dec)"
              />
            </div>
            <div className="text-[18px] font-medium font-mono-num text-[#549e55]">
              {fmtUsd(summary.idleUsdc, true)}
            </div>
          </div>
        </div>
      </section>

      {/* B. Vault Balance Sheet */}
      <section className="rounded-xl bg-[#1b1d21] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-medium text-[#e8e8e6]">
              Vault Balance Sheet
            </h2>
            <p className="text-[11px] text-[#e8e8e6]/45 mt-0.5">
              Exact reconciliation of BrokexVault.totalAssets() — strictly excludes ShortManager collateral &amp; BROKEX Treasury
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFormula((v) => !v)}
            className="inline-flex items-center gap-1 text-[11.5px] text-[#e8e8e6]/60 hover:text-[#e8e8e6] cursor-pointer"
          >
            <span>Inspect accounting formula</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                showFormula ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        {showFormula && (
          <div className="px-4 py-3 bg-[#15171b] border-b border-white/[0.07] font-mono-num text-[11.5px] text-[#e8e8e6]/75 space-y-1">
            <div>
              LP_NAV = {fmtUsd(summary.idleUsdc)} (Idle) + {fmtUsd(summary.aaveVaultUsdc)} (Aave V4) + {fmtUsd(summary.outstandingLoansUsdc)} (LONG Debt) − {fmtUsd(summary.creditProvisionsUsdc)} (Provisions) = {fmtUsd(summary.tvlUsd)}
            </div>
            <div className="text-[#e8e8e6]/45 text-[11px]">
              Note: cumulativeRealizedLongBadDebt ({fmtUsd(summary.realizedBadDebtUsdc)}) is informational only (already reflected in asset balances).
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.07] text-[12px]">
          <div className="p-4 space-y-2.5">
            <div className="text-[10.5px] uppercase tracking-wider font-medium text-[#549e55]">
              Assets (Included in LP NAV)
            </div>
            <div className="divide-y divide-white/[0.06]">
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-[#e8e8e6]/60">Idle USDC (ex-unclaimed)</span>
                <span className="font-mono-num text-[#e8e8e6]">{fmtUsd(summary.idleUsdc)}</span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-[#e8e8e6]/60">USDC supplied to Aave V4</span>
                <span className="font-mono-num text-[#e8e8e6]">{fmtUsd(summary.aaveVaultUsdc)}</span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-[#e8e8e6]/60">Outstanding LONG receivables</span>
                <span className="font-mono-num text-[#e8e8e6]">{fmtUsd(summary.outstandingLoansUsdc)}</span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-[#e8e8e6]/60">Accrued LONG interest (incl.)</span>
                <span className="font-mono-num text-[#e8e8e6]/75">-</span>
              </div>
            </div>
          </div>

          <div className="p-4 space-y-2.5">
            <div className="text-[10.5px] uppercase tracking-wider font-medium text-[#db6973]">
              Deductions &amp; Obligations
            </div>
            <div className="divide-y divide-white/[0.06]">
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-[#e8e8e6]/60">Credit provisions</span>
                <span className="font-mono-num text-[#db6973]">
                  -{fmtUsd(summary.creditProvisionsUsdc)}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <MetricTooltip
                  label="Realized bad debt (info)"
                  definition="Cumulative realized long bad debt already reflected in vault balances; never double-deducted."
                  source="cumulativeRealizedLongBadDebt"
                />
                <span className="font-mono-num text-[#e8e8e6]/60">
                  {fmtUsd(summary.realizedBadDebtUsdc)}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-[#e8e8e6]/60">Unclaimed fallback USDC</span>
                <span className="font-mono-num text-[#e8e8e6]/70">
                  {fmtUsd(summary.totalUnclaimedUsdc)}
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 space-y-2.5 bg-white/[0.015]">
            <div className="text-[10.5px] uppercase tracking-wider font-medium text-[#e8e8e6]/60">
              Net Assets (LP Equity)
            </div>
            <div className="divide-y divide-white/[0.06]">
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-[#e8e8e6]/75 font-medium">Net LP NAV</span>
                <span className="font-mono-num font-semibold text-[#f1f3f5]">
                  {fmtUsd(summary.tvlUsd)}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-[#e8e8e6]/60">Total brkUSDC supply</span>
                <span className="font-mono-num text-[#e8e8e6]">
                  {fmtShares(summary.totalLpSupply, 2)}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-[#e8e8e6]/60">Current share price</span>
                <span className="font-mono-num text-[#549e55] font-medium">
                  ${summary.lpPrice.toFixed(4)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. Capital Allocation + E. Liquidity Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-xl bg-[#1b1d21] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#e8e8e6]">
              Capital Allocation
            </span>
            <span className="text-[11px] text-[#e8e8e6]/45 font-mono-num">
              Gross Assets: {fmtUsd(grossVaultAssets, true)}
            </span>
          </div>
          <div className="p-4 space-y-4">
            <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden flex gap-0.5">
              <div className="bg-[#e8e8e6]/80" style={{ width: `${idlePct}%` }} />
              <div className="bg-[#549e55]" style={{ width: `${aavePct}%` }} />
              <div className="bg-[#3b82f6]" style={{ width: `${longPct}%` }} />
            </div>

            <div className="divide-y divide-white/[0.06] text-[12px]">
              <div className="py-2 flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#e8e8e6]/70">
                  <span className="w-2 h-2 rounded-full bg-[#e8e8e6]/80" />
                  Idle USDC (Instant)
                </span>
                <span className="font-mono-num text-[#e8e8e6]">
                  {fmtUsd(summary.idleUsdc, true)} ({idlePct.toFixed(1)}%)
                </span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#e8e8e6]/70">
                  <span className="w-2 h-2 rounded-full bg-[#549e55]" />
                  Aave V4 USDC Supply
                </span>
                <span className="font-mono-num text-[#e8e8e6]">
                  {fmtUsd(summary.aaveVaultUsdc, true)} ({aavePct.toFixed(1)}%)
                </span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#e8e8e6]/70">
                  <span className="w-2 h-2 rounded-full bg-[#3b82f6]" />
                  Outstanding LONG Loans
                </span>
                <span className="font-mono-num text-[#e8e8e6]">
                  {fmtUsd(summary.outstandingLoansUsdc, true)} ({longPct.toFixed(1)}%)
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-[#1b1d21] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#e8e8e6]">
              Liquidity &amp; Obligations
            </span>
            <span className="text-[11px] font-mono-num text-[#549e55]">
              Healthy Buffer
            </span>
          </div>
          <div className="p-4 divide-y divide-white/[0.06] text-[12px]">
            <div className="py-1.5 flex items-center justify-between">
              <span className="text-[#e8e8e6]/60">Immediately available USDC</span>
              <span className="font-mono-num text-[#549e55]">
                {fmtUsd(summary.idleUsdc)}
              </span>
            </div>
            <div className="py-1.5 flex items-center justify-between">
              <span className="text-[#e8e8e6]/60">Aave withdrawable USDC</span>
              <span className="font-mono-num text-[#e8e8e6]">
                {fmtUsd(summary.aaveVaultUsdc)}
              </span>
            </div>
            <div className="py-1.5 flex items-center justify-between">
              <span className="text-[#e8e8e6]/60">FIFO withdrawal reserve</span>
              <span className="font-mono-num text-[#e8e8e6]">
                {fmtUsd(summary.queuedWithdrawalUsdc)}
              </span>
            </div>
            <div className="py-1.5 flex items-center justify-between">
              <span className="text-[#e8e8e6]/60">Available for new LONGs</span>
              <span className="font-mono-num text-[#e8e8e6]">
                {fmtUsd(summary.availableLiquidityUsd)}
              </span>
            </div>
            <div className="py-1.5 flex items-center justify-between">
              <span className="text-[#e8e8e6]/60">Liquidity / NAV · Pending / NAV</span>
              <span className="font-mono-num text-[#e8e8e6]">
                {liquidityToNavPct.toFixed(1)}% · {pendingToNavPct.toFixed(2)}%
              </span>
            </div>
            <div className="py-1.5 flex items-center justify-between">
              <span className="text-[#e8e8e6]/60">Pending requests · Oldest age</span>
              <span className="font-mono-num text-[#e8e8e6]">
                {summary.pendingRequestCount} · {summary.oldestPendingAge}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* D. Yield Attribution */}
      <section className="rounded-xl bg-[#1b1d21] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-medium text-[#e8e8e6]">
              Yield Attribution (LP-Only)
            </h2>
            <p className="text-[11px] text-[#e8e8e6]/45 mt-0.5">
              Strictly excludes SHORT fees &amp; SHORT Aave yield (which belong to BROKEX Treasury). Historical returns are not guaranteed.
            </p>
          </div>
          <span className="text-[11px] font-mono-num text-[#549e55]">
            +{ (summary.apyPct - summary.aaveSupplyApyPct).toFixed(2) } pp vs Aave V4
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-white/[0.06] text-[12px]">
          {[
            { label: "Current LONG Borrow APR", value: `${summary.currentLongBorrowAprPct.toFixed(2)}%`, note: "Projected rate" },
            { label: "Weighted Avg LONG APR", value: `${summary.weightedAvgLongAprPct.toFixed(2)}%`, note: "Accrued" },
            { label: "Aave V4 Supply APY", value: `${summary.aaveSupplyApyPct.toFixed(2)}%`, note: "LP compartment" },
            { label: "Realized LP APY (30D)", value: `${summary.apyPct.toFixed(2)}%`, note: "Realized 30D ann." },
            { label: "Realized LP APY (90D)", value: `${summary.apy90dPct.toFixed(2)}%`, note: "Realized 90D ann." },
            { label: "Cumulative LP Return", value: `+${summary.cumulativeReturnPct.toFixed(2)}%`, note: "Since inception" },
          ].map((item) => (
            <div key={item.label} className="bg-[#1b1d21] p-3.5 space-y-1">
              <div className="text-[11px] text-[#e8e8e6]/55">{item.label}</div>
              <div className="text-[15px] font-mono-num font-medium text-[#e8e8e6]">
                {item.value}
              </div>
              <div className="text-[10px] text-[#e8e8e6]/40">{item.note}</div>
            </div>
          ))}
        </div>

        <div className="px-4 py-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <div className="flex flex-wrap items-center gap-4 font-mono-num text-[11.5px] text-[#e8e8e6]/65">
            <span>LONG Interest (30D): <strong className="text-[#e8e8e6]">-</strong></span>
            <span>LONG Trading Fees: <strong className="text-[#e8e8e6]">-</strong></span>
            <span>Vault Aave Yield: <strong className="text-[#e8e8e6]/55">DISABLED</strong></span>
            <span>Provisions: <strong className="text-[#e8e8e6]">-</strong></span>
          </div>
          <button
            type="button"
            onClick={onOpenAssets}
            className="inline-flex items-center gap-1 text-[#e8e8e6]/75 hover:text-[#f1f3f5] font-medium cursor-pointer shrink-0"
          >
            <span>Inspect Assets</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
