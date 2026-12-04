"use client";

import { fmtUsd, type VaultSummary } from "../../data/vaultData";

const MAX_UTILIZATION_PCT = 85;

export function VaultHealthCard({ summary }: { summary: VaultSummary }) {
  const grossVaultAssets =
    summary.idleUsdc + summary.aaveVaultUsdc + summary.outstandingLoansUsdc;

  const aaveAllocationPct =
    grossVaultAssets > 0 ? (summary.aaveVaultUsdc / grossVaultAssets) * 100 : 0;

  const liquidityRatioPct =
    summary.tvlUsd > 0 ? (summary.idleUsdc / summary.tvlUsd) * 100 : 0;

  const utilizationPct = Math.max(0, Math.min(100, summary.utilizationPct));

  // Overall Vault Health State
  const isCritical = utilizationPct >= MAX_UTILIZATION_PCT || liquidityRatioPct < 5;
  const isAttention =
    !isCritical &&
    (utilizationPct >= 75 ||
      summary.idleUsdc < summary.queuedWithdrawalUsdc ||
      liquidityRatioPct < 12);

  const healthMeta = isCritical
    ? {
        label: "CRITICAL",
        dot: "bg-[#db6973]",
        text: "text-[#db6973]",
        bar: "bg-[#db6973]",
      }
    : isAttention
    ? {
        label: "ATTENTION",
        dot: "bg-amber-400",
        text: "text-amber-400",
        bar: "bg-amber-400",
      }
    : {
        label: "HEALTHY",
        dot: "bg-[#549e55]",
        text: "text-[#549e55]",
        bar: "bg-[#549e55]",
      };

  const rebalancingMeta =
    utilizationPct >= MAX_UTILIZATION_PCT
      ? { label: "Capped", dot: "bg-[#db6973]", text: "text-[#db6973]" }
      : summary.queuedWithdrawalUsdc > summary.idleUsdc
      ? { label: "Queue Active", dot: "bg-amber-400", text: "text-amber-400" }
      : { label: "Operational", dot: "bg-[#549e55]", text: "text-[#549e55]" };

  const liquidityHealthMeta =
    liquidityRatioPct >= 15
      ? { label: "Optimal", dot: "bg-[#549e55]", text: "text-[#549e55]" }
      : liquidityRatioPct >= 5
      ? { label: "Moderate", dot: "bg-amber-400", text: "text-amber-400" }
      : { label: "Tight", dot: "bg-[#db6973]", text: "text-[#db6973]" };

  return (
    <div className="rounded-xl bg-[#1b1d21] p-3.5 animate-reveal-5 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[#e8e8e6]">
          Vault Health &amp; Liquidity
        </span>
        <span
          className={`inline-flex items-center gap-1.5 text-[10.5px] font-mono-num font-semibold tracking-wide ${healthMeta.text}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${healthMeta.dot}`} />
          <span>{healthMeta.label}</span>
        </span>
      </div>

      {/* A. Risk & Utilization Bar */}
      <div className="space-y-1.5 pt-0.5">
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="text-[#e8e8e6]/60">Capital Utilization</span>
          <span className="font-mono-num font-medium text-[#e8e8e6]">
            {utilizationPct.toFixed(1)}%
          </span>
        </div>
        <div className="relative h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${healthMeta.bar}`}
            style={{ width: `${utilizationPct}%` }}
          />
          {/* 85% Max Utilization Marker */}
          <div
            className="absolute top-0 bottom-0 w-[1.5px] bg-[#e8e8e6]/55"
            style={{ left: `${MAX_UTILIZATION_PCT}%` }}
            title="Maximum Utilization: 85%"
          />
        </div>
        <div className="flex items-center justify-between text-[10px] font-mono-num text-[#e8e8e6]/40">
          <span>0%</span>
          <span>Max: {MAX_UTILIZATION_PCT}%</span>
        </div>
      </div>

      <div className="border-t border-white/[0.06]" />

      {/* B. Liquidity Metrics */}
      <div className="space-y-2 text-[11.5px]">
        <div className="text-[10px] uppercase tracking-wider font-medium text-[#e8e8e6]/40">
          Liquidity
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[#e8e8e6]/55">Available USDC</span>
          <span className="font-mono-num font-medium text-[#549e55]">
            {fmtUsd(summary.idleUsdc, true)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[#e8e8e6]/55">Pending FIFO</span>
          <span className="font-mono-num text-[#e8e8e6]">
            {fmtUsd(summary.queuedWithdrawalUsdc, true)}
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#e8e8e6]/55">Aave V4 Allocation</span>
            <span className="font-mono-num text-[#e8e8e6]">
              {aaveAllocationPct.toFixed(1)}%
            </span>
          </div>
          <div className="h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#549e55]/85 transition-all duration-300"
              style={{ width: `${Math.min(100, aaveAllocationPct)}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#e8e8e6]/55">Available Liq. Ratio</span>
            <span className="font-mono-num text-[#e8e8e6]">
              {liquidityRatioPct.toFixed(1)}%
            </span>
          </div>
          <div className="h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${liquidityHealthMeta.dot}`}
              style={{ width: `${Math.min(100, liquidityRatioPct)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="border-t border-white/[0.06]" />

      {/* C. Risk Indicators */}
      <div className="space-y-2 text-[11.5px]">
        <div className="text-[10px] uppercase tracking-wider font-medium text-[#e8e8e6]/40">
          Risk Indicators
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[#e8e8e6]/55">Credit Provisions</span>
          <span className="font-mono-num text-[#e8e8e6]">
            {fmtUsd(summary.creditProvisionsUsdc, true)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[#e8e8e6]/55">Rebalancing Status</span>
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${rebalancingMeta.text}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${rebalancingMeta.dot}`} />
            <span>{rebalancingMeta.label}</span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[#e8e8e6]/55">Liquidity Health</span>
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${liquidityHealthMeta.text}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${liquidityHealthMeta.dot}`} />
            <span>{liquidityHealthMeta.label}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
