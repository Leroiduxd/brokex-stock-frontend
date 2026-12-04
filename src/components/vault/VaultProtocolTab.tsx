"use client";

import { ExternalLink } from "lucide-react";
import { BROKEX_CONTRACTS } from "../../config/brokexContracts";
import {
  fmtUsd,
  shortAddress,
  type AssetExposureItem,
  type VaultSummary,
} from "../../data/vaultData";

function CompartmentTag({
  variant,
  label,
}: {
  variant: "lp" | "excluded" | "treasury" | "trader";
  label: string;
}) {
  const map = {
    lp: "bg-white/[0.07] text-[#f1f3f5] border-white/[0.14]",
    excluded: "bg-white/[0.03] text-[#e8e8e6]/55 border-white/[0.08]",
    treasury: "bg-white/[0.04] text-[#e8e8e6]/70 border-white/[0.1]",
    trader: "bg-white/[0.04] text-[#e8e8e6]/70 border-white/[0.1]",
  } as const;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-medium border ${map[variant]}`}
    >
      {label}
    </span>
  );
}

export function VaultProtocolTab({
  summary,
  assets,
}: {
  summary: VaultSummary;
  assets: AssetExposureItem[];
}) {
  const totalEquitiesHeldUsd = assets.reduce((s, a) => s + a.usdValue, 0);
  const totalLentSharesUsd = assets.reduce(
    (s, a) => s + a.sharesLentToShorts * a.markPriceUsd,
    0
  );
  const totalAvailSharesUsd = totalEquitiesHeldUsd - totalLentSharesUsd;
  const totalLongFees = assets.reduce((s, a) => s + a.feesGeneratedUsd, 0);
  const totalAccruedInterest = assets.reduce((s, a) => s + a.accruedInterestUsd, 0);
  const totalShortOi = assets.reduce((s, a) => s + a.shortOpenInterestUsd, 0);

  const compartments = [
    {
      name: "1. BrokexVault",
      tag: { variant: "lp" as const, label: "Included in LP NAV" },
      address: summary.vaultAddress,
      note: "ERC-4626 LP capital vault (brkUSDC, 9 decimals). Owns idle USDC, Vault Aave V4 supply, and LongManager receivables net of credit provisions.",
      rows: [
        ["LP NAV (totalAssets)", fmtUsd(summary.tvlUsd, true)],
        ["Idle USDC (ex-unclaimed)", fmtUsd(summary.idleUsdc, true)],
        ["Aave V4 Supply (LP compartment)", fmtUsd(summary.aaveVaultUsdc, true)],
        ["LONG Receivables", fmtUsd(summary.outstandingLoansUsdc, true)],
        ["Credit Provisions", `-${fmtUsd(summary.creditProvisionsUsdc, true)}`],
        ["FIFO Withdrawal Liabilities", fmtUsd(summary.queuedWithdrawalUsdc, true)],
      ],
    },
    {
      name: "2. LongManager",
      tag: { variant: "trader" as const, label: "Physical Equity Custody" },
      address: summary.longManagerAddress,
      note: "Holds physical tokenized equities for LONG traders. Shares lent to SHORTs are part of this inventory — never double-counted as additional equity.",
      rows: [
        ["Total Equities Held", fmtUsd(totalEquitiesHeldUsd, true)],
        ["Shares Lent to SHORTs (subset)", fmtUsd(totalLentSharesUsd, true)],
        ["Available Shares for Lending", fmtUsd(totalAvailSharesUsd, true)],
        ["Outstanding LONG Debt (owed to Vault)", fmtUsd(summary.outstandingLoansUsdc, true)],
        ["Accrued LONG Interest (30D)", fmtUsd(totalAccruedInterest, true)],
        ["LONG Trading Fees (100% to LPs)", fmtUsd(totalLongFees, true)],
      ],
    },
    {
      name: "3. ShortManager",
      tag: { variant: "excluded" as const, label: "Excluded from LP NAV · Trader Collateral" },
      address: summary.shortManagerAddress,
      note: "Isolated SHORT collateral compartment. ShortManager Aave V4 balance is part of SHORT collateral — never added on top of total collateral or LP NAV.",
      rows: [
        ["Total SHORT Collateral", fmtUsd(summary.shortManagerCollateralUsdc, true)],
        ["Local USDC Collateral", fmtUsd(summary.shortManagerLocalUsdc, true)],
        ["Aave V4 Supplied Collateral (subset)", fmtUsd(summary.shortManagerAaveUsdc, true)],
        ["Shares Borrowed from LongManager", fmtUsd(totalLentSharesUsd, true)],
        ["Outstanding SHORT Obligations", fmtUsd(totalShortOi, true)],
        ["SHORT Interest & Fees", "Routed to Treasury"],
      ],
    },
    {
      name: "4. BROKEX Treasury",
      tag: { variant: "treasury" as const, label: "Excluded from LP NAV · Treasury-Owned" },
      address: summary.treasuryAddress,
      note: "Accumulates 100% of SHORT borrowing fees, SHORT closing fees, and SHORT Aave V4 yield. Strictly isolated from brkUSDC NAV.",
      rows: [
        ["Accumulated SHORT Revenue", fmtUsd(summary.brokexTreasuryRevenueUsdc, true)],
        ["SHORT Borrowing Fees", fmtUsd(summary.shortBorrowFeesUsdc, true)],
        ["SHORT Closing Fees", fmtUsd(summary.shortClosingFeesUsdc, true)],
        ["SHORT Aave V4 Yield", fmtUsd(summary.shortAaveYieldUsdc, true)],
        ["Claimable Revenue", fmtUsd(summary.brokexTreasuryClaimableUsdc, true)],
        ["Claimed Revenue", fmtUsd(summary.brokexTreasuryClaimedUsdc, true)],
      ],
    },
  ];

  return (
    <div className="space-y-5">
      {/* Visual Financial Architecture Diagram */}
      <section className="rounded-xl bg-[#1b1d21] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[13.5px] font-medium text-[#f1f3f5]">
              BROKEX Financial Compartment Architecture
            </h2>
            <p className="text-[11.5px] text-[#e8e8e6]/50 mt-0.5">
              Strict accounting separation — no cross-compartment balance duplication
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <CompartmentTag variant="lp" label="Included in LP NAV" />
            <CompartmentTag variant="trader" label="Trader Collateral" />
            <CompartmentTag variant="treasury" label="Treasury-Owned" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11.5px]">
          <div className="rounded-lg bg-[#15171b] border border-white/[0.08] p-3.5 space-y-1.5">
            <div className="font-medium text-[#f1f3f5]">LP Capital Book ({fmtUsd(summary.tvlUsd, true)})</div>
            <div className="text-[#e8e8e6]/65">
              Idle USDC + Vault Aave V4 (Reserve #7) + LongManager USDC Loans − Credit Provisions
            </div>
            <div className="text-[10.5px] text-[#e8e8e6]/40 font-mono-num">
              Aave V4: DISABLED
            </div>
          </div>

          <div className="rounded-lg bg-[#15171b] border border-white/[0.08] p-3.5 space-y-1.5">
            <div className="font-medium text-[#f1f3f5]">LongManager &amp; ShortManager</div>
            <div className="text-[#e8e8e6]/65">
              LongManager holds {fmtUsd(totalEquitiesHeldUsd, true)} in physical shares and lends {fmtUsd(totalLentSharesUsd, true)} to ShortManager. ShortManager holds {fmtUsd(summary.shortManagerCollateralUsdc, true)} trader collateral.
            </div>
            <div className="text-[10.5px] text-[#e8e8e6]/40 font-mono-num">
              Router: {shortAddress(BROKEX_CONTRACTS.router)}
            </div>
          </div>

          <div className="rounded-lg bg-[#15171b] border border-white/[0.08] p-3.5 space-y-1.5">
            <div className="font-medium text-[#f1f3f5]">BROKEX Treasury ({fmtUsd(summary.brokexTreasuryRevenueUsdc, true)})</div>
            <div className="text-[#e8e8e6]/65">
              Receives SHORT borrowing fees, SHORT closing fees, and SHORT Aave V4 yield. Strictly excluded from LP NAV.
            </div>
            <div className="text-[10.5px] text-[#e8e8e6]/40 font-mono-num">
              USDC: {shortAddress(BROKEX_CONTRACTS.usdc)}
            </div>
          </div>
        </div>
      </section>

      {/* 4 Compartments Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {compartments.map((c) => (
          <section
            key={c.name}
            className="rounded-xl bg-[#1b1d21] overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#f1f3f5]">
                {c.name}
              </span>
              <a
                href={`https://basescan.org/address/${c.address}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11.5px] font-mono-num text-[#e8e8e6]/65 hover:text-[#f1f3f5] transition-colors"
              >
                <span>{shortAddress(c.address)}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <p className="px-4 pt-3 pb-2 text-[11.5px] text-[#e8e8e6]/55 leading-relaxed">
              {c.note}
            </p>

            <div className="px-4 pb-3 divide-y divide-white/[0.06] text-[12px]">
              {c.rows.map(([label, val]) => (
                <div
                  key={label}
                  className="py-2 flex items-center justify-between gap-2"
                >
                  <span className="text-[#e8e8e6]/60">{label}</span>
                  <span className="font-mono-num text-[#e8e8e6]">{val}</span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
