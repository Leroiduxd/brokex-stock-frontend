"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { useReadContracts } from "wagmi";
import { useQueryClient } from "@tanstack/react-query";
import { formatUnits } from "viem";
import { Sidebar } from "../../components/Sidebar";
import { TerminalHeader } from "../../components/TerminalHeader";
import { useBrokexFunding } from "../../components/funding/BrokexFunding";
import { emitTxNotification } from "../../lib/txNotifications";
import { VaultDrawer, type VaultActionSide } from "../../components/vault/VaultDrawer";
import { VaultOverviewV2 } from "../../components/vault/VaultOverviewV2";
import { VaultAssetsTab } from "../../components/vault/VaultAssetsTab";
import { VaultWithdrawalsTab } from "../../components/vault/VaultWithdrawalsTab";
import { VaultHoldersTab } from "../../components/vault/VaultHoldersTab";
import { VaultActivityTab } from "../../components/vault/VaultActivityTab";
import { VaultProtocolTab } from "../../components/vault/VaultProtocolTab";
import { VaultHealthCard } from "../../components/vault/VaultHealthCard";
import { vaultDepositCall } from "../../components/vault/vaultDeposit";
import { VaultActionPanel } from "../../components/vault/VaultActionPanel";
import {
  STOCK_REGISTRY,
  tickerFromSymbol,
} from "../../config/assets";
import {
  BROKEX_CHAIN_ID,
  BROKEX_CONTRACTS,
  BROKEX_VAULT_ABI,
} from "../../config/brokexContracts";
import { useOnChainBalances } from "../../hooks/useMarketData";
import {
  useBrokexConfig,
  useBrokexWebSocketSync,
  useFifoOverviewApi,
  useFifoQueueApi,
  useProtocolActivityApi,
  useTradingOverview,
  useVaultAssetsApi,
  useVaultOverviewApi,
  useVaultPerformanceApi,
  useVaultHoldersApi,
  useVaultOperationsApi,
} from "../../hooks/useBrokexLiveData";
import { useBrokexTransactions } from "../../hooks/useBrokexTransactions";
import { fromUnits } from "../../lib/brokexApi";
import {
  fmtUsd,
  shortAddress,
  type AssetExposureItem,
  type FifoWithdrawalRequest,
  type LpHolderItem,
  type ProtocolActivityItem,
  type VaultSummary,
  type VaultTab,
  type VolumeBreakdown,
} from "../../data/vaultData";

const VAULT_TABS: VaultTab[] = [
  "Overview",
  "Assets",
  "Withdrawals",
  "LP Holders",
  "Activity",
  "Protocol",
];

function fmtTime(ts?: number): string {
  if (!ts) return "-";
  return new Date(ts * 1000).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function VaultPage() {
  useBrokexWebSocketSync();
  const router = useRouter();
  const asset = STOCK_REGISTRY.NVDA;
  const onChain = useOnChainBalances(asset.tokenAddress);
  const tx = useBrokexTransactions();

  const [activeTab, setActiveTab] = useState<VaultTab>("Overview");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSide, setDrawerSide] = useState<VaultActionSide>("deposit");

  const [depositAmount, setDepositAmount] = useState("100");
  const queryClient = useQueryClient();
  const owner = onChain.address;
  const buildDepositCalls = useCallback(async (amount: bigint) => {
    if (!owner) throw new Error("Connect wallet first");
    return [vaultDepositCall(amount, owner)];
  }, [owner]);
  const onDepositConfirmed = useCallback(async (txHash: string) => {
    await Promise.all([
      "readContracts", "brokex-vault-overview", "brokex-vault-performance",
      "brokex-vault-liquidity", "brokex-vault-balance-sheet", "brokex-vault-holders",
      "brokex-vault-operations", "brokex-fifo-overview", "brokex-protocol-activity",
    ].map(key => queryClient.invalidateQueries({ queryKey: [key] }, { throwOnError: true })));
    emitTxNotification({ type: "success", title: "Transaction confirmed", txHash });
    setDrawerOpen(false);
  }, [queryClient]);
  const funding = useBrokexFunding({
    actionKey: "vault-deposit",
    spender: BROKEX_CONTRACTS.vault,
    amount: depositAmount,
    buildCalls: buildDepositCalls,
    onConfirmed: onDepositConfirmed,
  });
  const depositFunding = funding.configured ? {
    ...funding,
    amount: depositAmount,
    setAmount: setDepositAmount,
    netUsdc: funding.netAmount == null ? null : formatUnits(funding.netAmount, 6),
  } : undefined;

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number }>({
    left: 0,
    width: 58,
  });

  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLElement>(null);
  const [stickyState, setStickyState] = useState<{
    target: "left" | "right" | "none";
    top: number;
  }>({ target: "none", top: 68 });

  // Live API Queries
  const configQuery = useBrokexConfig();
  const vaultOvQuery = useVaultOverviewApi();
  const vaultPerfQuery = useVaultPerformanceApi();
  const vaultAssetsQuery = useVaultAssetsApi();
  const tradingOvQuery = useTradingOverview();
  const fifoOvQuery = useFifoOverviewApi();
  const fifoQueueQuery = useFifoQueueApi(activeTab === "Withdrawals");
  const holdersQuery = useVaultHoldersApi(activeTab === "LP Holders");
  const opsQuery = useVaultOperationsApi(activeTab === "Activity");
  const activityQuery = useProtocolActivityApi(activeTab === "Activity");

  // Wallet-specific on-chain Vault reads (maxWithdraw, claimableUsdc)
  const walletVaultReads = useReadContracts({
    contracts: [
      {
        address: BROKEX_CONTRACTS.vault,
        abi: BROKEX_VAULT_ABI,
        functionName: "maxWithdraw",
        args: [onChain.address ?? BROKEX_CONTRACTS.vault],
        chainId: BROKEX_CHAIN_ID,
      },
      {
        address: BROKEX_CONTRACTS.vault,
        abi: BROKEX_VAULT_ABI,
        functionName: "claimableUsdc",
        args: [onChain.address ?? BROKEX_CONTRACTS.vault],
        chainId: BROKEX_CHAIN_ID,
      },
    ],
    query: {
      enabled: Boolean(onChain.isConnected && onChain.address),
      refetchInterval: 12_000,
    },
  });

  const maxInstantWithdrawUsdc =
    onChain.isConnected && walletVaultReads.data?.[0]?.result != null
      ? Number(formatUnits(walletVaultReads.data[0].result, 6))
      : 0;
  const claimableUsdc =
    onChain.isConnected && walletVaultReads.data?.[1]?.result != null
      ? Number(formatUnits(walletVaultReads.data[1].result, 6))
      : 0;

  useEffect(() => {
    const updateSticky = () => {
      const lEl = leftColRef.current;
      const rEl = rightColRef.current;
      if (!lEl || !rEl) return;
      const lH = lEl.offsetHeight;
      const rH = rEl.offsetHeight;
      const vh = window.innerHeight;

      if (Math.abs(lH - rH) < 20) {
        setStickyState({ target: "none", top: 68 });
      } else if (rH < lH) {
        setStickyState({
          target: "right",
          top: rH <= vh - 88 ? 68 : vh - rH - 24,
        });
      } else {
        setStickyState({
          target: "left",
          top: lH <= vh - 88 ? 68 : vh - lH - 24,
        });
      }
    };

    updateSticky();
    const ro = new ResizeObserver(updateSticky);
    if (leftColRef.current) ro.observe(leftColRef.current);
    if (rightColRef.current) ro.observe(rightColRef.current);
    window.addEventListener("resize", updateSticky);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateSticky);
    };
  }, [activeTab]);

  useEffect(() => {
    const updateIndicator = () => {
      const el = tabRefs.current[activeTab];
      if (el) {
        setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
      }
    };
    updateIndicator();
    const raf = requestAnimationFrame(updateIndicator);
    window.addEventListener("resize", updateIndicator);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updateIndicator);
    };
  }, [activeTab]);

  // Map live Brokex API VaultOverview -> VaultSummary
  const summary: VaultSummary = useMemo(() => {
    const vo = vaultOvQuery.data;
    const perf = vaultPerfQuery.data;
    const fo = fifoOvQuery.data;

    const lpPrice = fromUnits(vo?.lpPrice18, 18) ?? 1.0;
    const tvlUsd = fromUnits(vo?.totalNavUsdc, 6) ?? 0;
    const totalLpSupply = fromUnits(vo?.lpSupplyShares, 9) ?? 0;
    const idleUsdc = fromUnits(vo?.idleUsdc, 6) ?? 0;
    const aaveVaultUsdc = fromUnits(vo?.aaveSuppliedUsdc, 6) ?? 0;
    const outstandingLoansUsdc =
      fromUnits(vo?.outstandingLongDebtUsdc, 6) ?? 0;
    const availableLiquidityUsd =
      fromUnits(vo?.availableLiquidityUsdc, 6) ?? 0;
    const queuedWithdrawalUsdc =
      fromUnits(vo?.fifoReservedUsdc ?? fo?.queuedWithdrawalAssetsUsdc, 6) ?? 0;
    const totalUnclaimedUsdc = fromUnits(vo?.totalUnclaimedUsdc, 6) ?? 0;
    const utilizationPct = (vo?.utilizationBps ?? 0) / 100;
    const apyPct = (vo?.longAprBps ?? 200) / 100;
    const brokexRevenue =
      fromUnits(vo?.brokexAccruedRevenueUsdc, 6) ?? 0;

    return {
      lpSymbol: "brkUSDC",
      lpDecimals: 9,
      lpPrice,
      lpPriceChange30dPct: perf?.returnSinceInceptionPct ?? 0,
      apyPct,
      apy90dPct: apyPct,
      aaveSupplyApyPct: 0,
      currentLongBorrowAprPct: apyPct,
      weightedAvgLongAprPct: apyPct,
      cumulativeReturnPct: perf?.returnSinceInceptionPct ?? 0,
      idleUsdc,
      aaveVaultUsdc,
      outstandingLoansUsdc,
      creditProvisionsUsdc: 0,
      totalUnclaimedUsdc,
      realizedBadDebtUsdc: 0,
      tvlUsd,
      availableLiquidityUsd,
      utilizationPct,
      totalLpSupply,
      netDeposits30dUsd: 0,
      queuedWithdrawalUsdc,
      pendingRequestCount: fo?.stats?.pending_count ?? 0,
      oldestPendingAge: "-",
      shortManagerLocalUsdc: 0,
      shortManagerAaveUsdc: 0,
      shortManagerCollateralUsdc: 0,
      brokexTreasuryClaimableUsdc: brokexRevenue,
      brokexTreasuryClaimedUsdc: 0,
      brokexTreasuryRevenueUsdc: brokexRevenue,
      shortBorrowFeesUsdc: 0,
      shortClosingFeesUsdc: 0,
      shortAaveYieldUsdc: 0,
      vaultAddress: BROKEX_CONTRACTS.vault,
      longManagerAddress: BROKEX_CONTRACTS.longManager,
      shortManagerAddress: BROKEX_CONTRACTS.shortManager,
      treasuryAddress: BROKEX_CONTRACTS.treasury,
    };
  }, [vaultOvQuery.data, vaultPerfQuery.data, fifoOvQuery.data]);

  // Map registered Vault assets + live trading overview
  const symbolByAddress = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of vaultAssetsQuery.data?.registeredAssets ?? []) {
      if (a.address && a.symbol) {
        map.set(a.address.toLowerCase(), a.symbol);
      }
    }
    for (const m of tradingOvQuery.data?.markets ?? []) {
      if (m.assetAddress && m.symbol) {
        map.set(m.assetAddress.toLowerCase(), m.symbol);
      }
    }
    return map;
  }, [vaultAssetsQuery.data?.registeredAssets, tradingOvQuery.data?.markets]);

  const assets: AssetExposureItem[] = useMemo(() => {
    const reg = vaultAssetsQuery.data?.registeredAssets ?? [];
    const markets = tradingOvQuery.data?.markets ?? [];
    const totalMarketSharesValue = reg.reduce((acc, a) => {
      const mkt = markets.find(
        (x) =>
          x.assetAddress?.toLowerCase() === a.address.toLowerCase() ||
          x.symbol === a.symbol
      );
      const dec = a.assetDecimals ?? 8;
      const markPriceUsd = fromUnits(mkt?.riskPrice18, 18) ?? 0;
      const shares = fromUnits(mkt?.totalLongShares, dec) ?? 0;
      return acc + shares * markPriceUsd;
    }, 0);

    return reg.map((a) => {
      const mkt = markets.find(
        (x) =>
          x.assetAddress?.toLowerCase() === a.address.toLowerCase() ||
          x.symbol === a.symbol
      );
      const t = tickerFromSymbol(a.symbol) ?? "NVDA";
      const stockCfg = STOCK_REGISTRY[t];
      const dec = a.assetDecimals ?? 8;
      const markPriceUsd = fromUnits(mkt?.riskPrice18, 18) ?? 0;
      const totalSharesHeld = fromUnits(mkt?.totalLongShares, dec) ?? 0;
      const sharesLentToShorts = fromUnits(mkt?.totalBorrowedShares, dec) ?? 0;
      const availableSharesForLending =
        fromUnits(mkt?.freePhysicalShares, dec) ?? 0;
      const usdValue = totalSharesHeld * markPriceUsd;
      const shortOi = sharesLentToShorts * markPriceUsd;
      const debtShare =
        totalMarketSharesValue > 0 && usdValue > 0
          ? summary.outstandingLoansUsdc * (usdValue / totalMarketSharesValue)
          : 0;

      return {
        ticker: stockCfg.ticker,
        tokenSymbol: a.symbol,
        companyName: a.name,
        logoUrl: stockCfg.logoUrl,
        logoBgWhite: stockCfg.logoBgWhite,
        valuationSource: "Aerodrome TWAP / Chainlink",
        lastUpdate: "Live",
        markPriceUsd,
        totalSharesHeld,
        sharesLentToShorts,
        availableSharesForLending,
        sharesAwaitingReturn: 0,
        usdValue,
        longOpenInterestUsd: usdValue,
        shortOpenInterestUsd: shortOi,
        netExposureUsd: usdValue - shortOi,
        openLongPositions:
          totalSharesHeld > 0 ? tradingOvQuery.data?.openLongPositionsCount ?? 0 : 0,
        openShortPositions: 0,
        averageLeverage: 0,
        longBorrowAprPct: summary.apyPct,
        shortBorrowAprPct: a.shortAprBps / 100,
        weightedLongAprPct: summary.apyPct,
        weightedShortAprPct: a.shortAprBps / 100,
        outstandingLongDebtUsd: debtShare,
        feesGeneratedUsd: 0,
        accruedInterestUsd: 0,
        lendingUtilizationPct:
          totalSharesHeld > 0
            ? (sharesLentToShorts / totalSharesHeld) * 100
            : 0,
        longProvisionUsd: 0,
        shortProvisionUsd: 0,
      };
    });
  }, [
    vaultAssetsQuery.data,
    tradingOvQuery.data,
    summary.apyPct,
    summary.outstandingLoansUsdc,
  ]);

  // Map live FIFO withdrawal queue
  const withdrawals: FifoWithdrawalRequest[] = useMemo(() => {
    return (fifoQueueQuery.data ?? []).map((item) => {
      const reqShares = fromUnits(item.requested_shares, 9) ?? 0;
      const remShares = fromUnits(item.shares_remaining, 9) ?? 0;
      const usdcPaid = fromUnits(item.assets_paid_usdc, 6) ?? 0;
      const remUsdc =
        fromUnits(item.remaining_amount_usdc, 6) ??
        remShares * summary.lpPrice;
      const completionPct =
        reqShares > 0
          ? Math.min(100, ((reqShares - remShares) / reqShares) * 100)
          : 0;
      const status =
        item.status === "COMPLETED"
          ? "Completed"
          : item.status === "PARTIALLY_FILLED"
          ? "Partially Filled"
          : "Pending";

      return {
        requestId: Number(item.request_id),
        queuePosition: item.queue_position ?? null,
        wallet: shortAddress(item.owner),
        date: fmtTime(item.requested_at),
        requestedShares: reqShares,
        estimatedUsdc: remUsdc + usdcPaid,
        usdcPaid,
        remainingShares: remShares,
        claimableUsdc: 0,
        completionPct,
        status,
        txHash: item.tx_hash ?? "-",
      };
    });
  }, [fifoQueueQuery.data, summary.lpPrice]);

  // Map live LP holders
  const holders: LpHolderItem[] = useMemo(() => {
    const raw = holdersQuery.data ?? [];
    const total = summary.totalLpSupply > 0 ? summary.totalLpSupply : 1;
    return raw.map((h, i) => {
      const lpBalance = fromUnits(h.balance_shares, 9) ?? 0;
      const estimatedUsd = lpBalance * summary.lpPrice;
      return {
        rank: i + 1,
        wallet: h.address,
        lpBalance,
        estimatedUsd,
        supplyPct: summary.totalLpSupply > 0 ? (lpBalance / total) * 100 : 0,
        totalDepositedUsd: estimatedUsd,
        totalWithdrawnUsd: 0,
        lastTxDate: fmtTime(h.updated_at),
        lastTxHash: "-",
      };
    });
  }, [holdersQuery.data, summary.lpPrice, summary.totalLpSupply]);

  const holdersMeta = useMemo(() => {
    const sorted = [...holders].sort((a, b) => b.supplyPct - a.supplyPct);
    const sumTop = (n: number) =>
      sorted.slice(0, n).reduce((s, x) => s + x.supplyPct, 0);
    const queuedShares =
      fromUnits(fifoOvQuery.data?.totalQueuedShares, 9) ?? 0;
    return {
      totalHolders: holders.length,
      top1ConcentrationPct: sumTop(1),
      top5ConcentrationPct: sumTop(5),
      top10ConcentrationPct: sumTop(10),
      treasuryHeldLp:
        holders.find(
          (h) =>
            h.wallet.toLowerCase() === BROKEX_CONTRACTS.treasury.toLowerCase()
        )?.lpBalance ?? 0,
      lockedEscrowedLp: queuedShares,
    };
  }, [holders, fifoOvQuery.data?.totalQueuedShares]);

  // Map live Protocol Activity from /api/v1/activity + /api/v1/vault/operations
  const activity: ProtocolActivityItem[] = useMemo(() => {
    const act = activityQuery.data;
    const ops = opsQuery.data ?? act?.vaultOperations ?? [];
    const items: ProtocolActivityItem[] = [];

    for (const op of ops) {
      const isDep = op.operation_type?.toUpperCase().includes("DEPOSIT");
      items.push({
        id: `op-${op.tx_hash}-${op.log_index ?? 0}`,
        date: fmtTime(op.block_timestamp),
        wallet: shortAddress(op.actor ?? op.owner ?? "-"),
        type: isDep ? "Deposits" : "Withdrawals",
        asset: "brkUSDC",
        amountUsd: fromUnits(op.assets_usdc, 6) ?? 0,
        leverage: null,
        details: op.operation_type ?? "Vault Op",
        status: "Confirmed",
        txHash: shortAddress(op.tx_hash),
      });
    }

    for (const t of act?.trades ?? []) {
      const dir = t.direction === "SHORT" ? "SHORT" : "LONG";
      const resolvedAsset =
        t.symbol ??
        symbolByAddress.get((t.asset ?? "").toLowerCase()) ??
        t.asset ??
        "-";
      items.push({
        id: `tr-${t.tx_hash}`,
        date: fmtTime(t.block_timestamp),
        wallet: shortAddress(t.trader),
        type: dir,
        asset: resolvedAsset,
        amountUsd: fromUnits(t.usdc_amount, 6) ?? 0,
        leverage: null,
        details: t.action ?? dir,
        status: "Confirmed",
        txHash: shortAddress(t.tx_hash),
      });
    }

    for (const liq of act?.liquidations ?? []) {
      const resolvedLiqAsset =
        symbolByAddress.get((liq.asset ?? "").toLowerCase()) ??
        liq.asset ??
        "-";
      items.push({
        id: `liq-${liq.tx_hash}`,
        date: fmtTime(liq.block_timestamp),
        wallet: shortAddress(liq.trader ?? "-"),
        type: "Liquidations",
        asset: resolvedLiqAsset,
        amountUsd: fromUnits(liq.debt_repaid_usdc, 6) ?? 0,
        leverage: null,
        details: "Liquidation",
        status: "Confirmed",
        txHash: shortAddress(liq.tx_hash),
      });
    }

    return items;
  }, [activityQuery.data, opsQuery.data]);

  const emptyVolumeStats: VolumeBreakdown[] = [
    {
      period: "24H",
      notionalPositionVolumeUsd: 0,
      actualSwapVolumeUsd: 0,
      depositWithdrawFlowsUsd: 0,
    },
    {
      period: "7D",
      notionalPositionVolumeUsd: 0,
      actualSwapVolumeUsd: 0,
      depositWithdrawFlowsUsd: 0,
    },
    {
      period: "30D",
      notionalPositionVolumeUsd: 0,
      actualSwapVolumeUsd: 0,
      depositWithdrawFlowsUsd: 0,
    },
  ];

  const handleDeposit = async (usdcAmount: number) => {
    try {
      await tx.depositVault(usdcAmount);
    } catch {
      // handled in tx state
    }
  };

  const handleMint = async (shares: number, maxUsdc: number) => {
    try {
      await tx.mintVault(shares, maxUsdc);
    } catch {
      // handled in tx state
    }
  };

  const handleWithdrawInstant = async (usdcAmount: number) => {
    try {
      await tx.withdrawVault(usdcAmount);
    } catch {
      // handled in tx state
    }
  };

  const handleRedeemInstant = async (shares: number) => {
    try {
      await tx.redeemVault(shares);
    } catch {
      // handled in tx state
    }
  };

  const handleRequestWithdrawal = async (lpAmount: number) => {
    try {
      await tx.requestRedeemVault(lpAmount);
    } catch {
      // handled in tx state
    }
  };

  const handleClaimWithdrawal = async () => {
    try {
      await tx.claimWithdrawalVault();
    } catch {
      // handled in tx state
    }
  };

  const openVaultDrawer = (side: VaultActionSide) => {
    if (side === "deposit" && !funding.busy && !funding.canRetry) setDepositAmount("1000");
    setDrawerSide(side);
    setDrawerOpen(true);
  };

  const compactOverviewRows = [
    { label: "LP Token", value: "brkUSDC (9 dec)" },
    { label: "Network", value: "Base Mainnet" },
    { label: "LP NAV", value: fmtUsd(summary.tvlUsd, true) },
    { label: "Share Price", value: `$${summary.lpPrice.toFixed(4)}` },
    { label: "Long APR", value: `${summary.apyPct.toFixed(2)}%` },
    { label: "Utilization", value: `${summary.utilizationPct.toFixed(1)}%` },
    { label: "Immediate Liq.", value: fmtUsd(summary.idleUsdc, true) },
    { label: "Aave V4", value: "DISABLED" },
  ];

  return (
    <div className="min-h-screen flex bg-[#15171b] text-[#e8e8e6]">
      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col">
        <TerminalHeader
          selectedSymbol="NVDA"
          pageLabel="Vault"
          onSelectSymbol={() => router.push("/")}
          usdcBalance={onChain.usdcBalance}
          tokenBalance={onChain.tokenBalance}
          tokenSymbol={asset.tokenSymbol}
          isConnected={onChain.isConnected}
        />

        <main className="flex-1 w-full max-w-[1300px] mx-auto px-2.5 md:px-6 lg:px-8 pt-4 md:pt-5 pb-10">
          {/* Vault Header + Deposit / Withdraw (Desktop only) */}
          <div className="flex flex-wrap items-center justify-between gap-4 animate-reveal-1">
            <div className="flex items-center gap-2.5 md:gap-3 pl-0 md:pl-[17px]">
              <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center shrink-0">
                <svg
                  viewBox="96 96 320 320"
                  className="w-6 h-6 text-[#15171b]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M256 96L128 222V336L184 270L256 96Z" fill="currentColor" />
                  <path d="M252 162L208 256L252 350V162Z" fill="currentColor" />
                  <path d="M260 162V350L304 256L260 162Z" fill="currentColor" />
                  <path d="M256 416L384 290V176L328 242L256 416Z" fill="currentColor" />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-[18px] md:text-[22px] font-semibold tracking-tight leading-snug text-[#f1f3f5]">
                    Vault
                  </h1>
                  <span className="px-2 py-0.5 rounded text-[10.5px] font-mono-num bg-white/[0.05] border border-white/[0.08] text-[#e8e8e6]/65">
                    ERC-4626 · brkUSDC
                  </span>
                </div>
                <div className="text-[10px] leading-snug md:text-[11.5px] text-[#dbdee3]/50 mt-0.5">
                  Institutional liquidity &amp; balance-sheet transparency for BrokexVault on Base.
                </div>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                onClick={() => openVaultDrawer("deposit")}
                className="inline-flex items-center justify-center px-4 h-[34px] rounded-lg text-[13px] font-medium tracking-[-0.01em] bg-[#549e55] hover:bg-[#4b8e4c] text-[#f3f5f4] transition-colors cursor-pointer"
              >
                Deposit
              </button>
              <button
                type="button"
                onClick={() => openVaultDrawer("withdraw")}
                className="inline-flex items-center justify-center px-4 h-[34px] rounded-lg text-[13px] font-medium tracking-[-0.01em] bg-[#db6973] hover:bg-[#c75d66] text-[#f5f3f3] transition-colors cursor-pointer"
              >
                Withdraw
              </button>
            </div>
          </div>

          {/* 6 Primary Navigation Tabs */}
          <div className="relative mt-4 md:mt-5 border-b border-[#dbdee3]/[0.08] flex items-center gap-5 overflow-x-auto no-scrollbar pl-0 md:pl-[17px] animate-reveal-2">
            {VAULT_TABS.map((tab) => (
              <button
                key={tab}
                ref={(el) => {
                  tabRefs.current[tab] = el;
                }}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`pb-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                  activeTab === tab
                    ? "text-[#f1f3f5]"
                    : "text-[#dbdee3]/55 hover:text-[#dbdee3]"
                }`}
              >
                {tab}
              </button>
            ))}
            <span
              className="absolute bottom-0 h-[2px] bg-[#dbdee3] transition-all duration-250 ease-out pointer-events-none"
              style={{ left: `${indicator.left}px`, width: `${indicator.width}px` }}
            />
          </div>

          {/* Two-Column Content Grid */}
          <div className="mt-5 grid grid-cols-1 xl:grid-cols-[1fr_330px] gap-5 items-start">
            <div
              ref={leftColRef}
              className={`min-w-0 ${
                stickyState.target === "left" ? "xl:sticky self-start" : ""
              }`}
              style={
                stickyState.target === "left"
                  ? { top: `${stickyState.top}px` }
                  : undefined
              }
            >
              <div key={activeTab} className="animate-tab-enter">
                {activeTab === "Overview" && (
                  <VaultOverviewV2
                    summary={summary}
                    onOpenAssets={() => setActiveTab("Assets")}
                    mobileActionSlot={
                      <VaultActionPanel
                        summary={summary}
                        usdcBalance={onChain.usdcBalance}
                        lpBalance={onChain.lpBalance}
                        maxInstantWithdrawUsdc={maxInstantWithdrawUsdc}
                        claimableUsdc={claimableUsdc}
                        isConnected={onChain.isConnected}
                        txStage={tx.stage}
                        txHash={tx.txHash}
                        txError={tx.errorMsg}
                        depositFunding={depositFunding}
                        onDeposit={handleDeposit}
                        onMint={handleMint}
                        onWithdrawInstant={handleWithdrawInstant}
                        onRedeemInstant={handleRedeemInstant}
                        onRequestWithdrawal={handleRequestWithdrawal}
                        onClaimWithdrawal={handleClaimWithdrawal}
                      />
                    }
                  />
                )}

                {activeTab === "Assets" && (
                  <VaultAssetsTab assets={assets} />
                )}

                {activeTab === "Withdrawals" && (
                  <VaultWithdrawalsTab requests={withdrawals} summary={summary} />
                )}

                {activeTab === "LP Holders" && (
                  <VaultHoldersTab
                    holders={holders}
                    meta={holdersMeta}
                    totalLpSupply={summary.totalLpSupply}
                    lpSymbol={summary.lpSymbol}
                  />
                )}

                {activeTab === "Activity" && (
                  <VaultActivityTab activity={activity} volumeStats={emptyVolumeStats} />
                )}

                {activeTab === "Protocol" && (
                  <VaultProtocolTab summary={summary} assets={assets} />
                )}
              </div>
            </div>

            {/* Compact Right-Side Vault Action + Overview */}
            <aside
              ref={rightColRef}
              className={`space-y-3.5 ${
                stickyState.target === "right" ? "xl:sticky self-start" : ""
              }`}
              style={
                stickyState.target === "right"
                  ? { top: `${stickyState.top}px` }
                  : undefined
              }
            >
              <div className="animate-reveal-3 hidden xl:block">
                <VaultActionPanel
                  summary={summary}
                  usdcBalance={onChain.usdcBalance}
                  lpBalance={onChain.lpBalance}
                  maxInstantWithdrawUsdc={maxInstantWithdrawUsdc}
                  claimableUsdc={claimableUsdc}
                  isConnected={onChain.isConnected}
                  txStage={tx.stage}
                  txHash={tx.txHash}
                  txError={tx.errorMsg}
                  depositFunding={depositFunding}
                  onDeposit={handleDeposit}
                  onMint={handleMint}
                  onWithdrawInstant={handleWithdrawInstant}
                  onRedeemInstant={handleRedeemInstant}
                  onRequestWithdrawal={handleRequestWithdrawal}
                  onClaimWithdrawal={handleClaimWithdrawal}
                />
              </div>

              <div className="rounded-xl bg-[#1b1d21] p-3.5 animate-reveal-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[12px] font-medium text-[#e8e8e6]">
                    Vault Summary
                  </span>
                  <span className="text-[10.5px] font-mono-num text-[#549e55]">
                    Live Base
                  </span>
                </div>
                <div className="divide-y divide-white/[0.06]">
                  {compactOverviewRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 py-[7px] last:pb-0 text-[12px]"
                    >
                      <span className="text-[#e8e8e6]/55 shrink-0">{row.label}</span>
                      <span className="text-[#e8e8e6] font-mono-num font-medium text-right truncate">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[#1b1d21] p-3.5 animate-reveal-4 space-y-2 text-[11.5px]">
                <div className="text-[12px] font-medium text-[#e8e8e6]">
                  Base Mainnet Contracts
                </div>
                {[
                  { label: "USDC", addr: BROKEX_CONTRACTS.usdc },
                  { label: "BrokexRouter", addr: BROKEX_CONTRACTS.router },
                  { label: "BrokexVault", addr: BROKEX_CONTRACTS.vault },
                  { label: "BrokexRegistry", addr: BROKEX_CONTRACTS.registry },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 font-mono-num"
                  >
                    <span className="font-sans text-[#e8e8e6]/55">{item.label}</span>
                    <a
                      href={`https://basescan.org/address/${item.addr}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#e8e8e6]/80 hover:text-[#f1f3f5]"
                    >
                      <span>{shortAddress(item.addr)}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>

              <VaultHealthCard summary={summary} />
            </aside>
          </div>
        </main>
      </div>

      <VaultDrawer
        open={drawerOpen}
        initialSide={drawerSide}
        summary={summary}
        usdcBalance={onChain.usdcBalance ?? 0}
        lpBalance={onChain.lpBalance ?? 0}
        onClose={() => setDrawerOpen(false)}
        depositFunding={depositFunding}
        onDeposit={handleDeposit}
        onWithdraw={handleRequestWithdrawal}
      />
    </div>
  );
}
