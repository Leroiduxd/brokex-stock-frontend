export type VaultMetricMode = "LP Price" | "Utilization" | "TVL";
export type VaultPeriod = "24H" | "7D" | "30D" | "90D" | "ALL";

export type VaultTab =
  | "Overview"
  | "Assets"
  | "Withdrawals"
  | "LP Holders"
  | "Activity"
  | "Protocol";

export interface VaultSummary {
  lpSymbol: string;
  lpDecimals: number;
  lpPrice: number;
  lpPriceChange30dPct: number;
  apyPct: number;
  apy90dPct: number;
  aaveSupplyApyPct: number;
  currentLongBorrowAprPct: number;
  weightedAvgLongAprPct: number;
  cumulativeReturnPct: number;
  idleUsdc: number;
  aaveVaultUsdc: number;
  outstandingLoansUsdc: number;
  creditProvisionsUsdc: number;
  totalUnclaimedUsdc: number;
  realizedBadDebtUsdc: number;
  tvlUsd: number;
  availableLiquidityUsd: number;
  utilizationPct: number;
  totalLpSupply: number;
  netDeposits30dUsd: number;
  queuedWithdrawalUsdc: number;
  pendingRequestCount: number;
  oldestPendingAge: string;
  // Strictly isolated from LP NAV
  shortManagerLocalUsdc: number;
  shortManagerAaveUsdc: number;
  shortManagerCollateralUsdc: number;
  brokexTreasuryClaimableUsdc: number;
  brokexTreasuryClaimedUsdc: number;
  brokexTreasuryRevenueUsdc: number;
  shortBorrowFeesUsdc: number;
  shortClosingFeesUsdc: number;
  shortAaveYieldUsdc: number;
  vaultAddress: string;
  longManagerAddress: string;
  shortManagerAddress: string;
  treasuryAddress: string;
}

export interface VaultSeriesPoint {
  time: string;
  value: number;
}

export interface AssetExposureItem {
  ticker: string;
  tokenSymbol: string;
  companyName: string;
  logoUrl: string;
  logoBgWhite?: boolean;
  valuationSource: string;
  lastUpdate: string;
  markPriceUsd: number;
  totalSharesHeld: number;
  sharesLentToShorts: number;
  availableSharesForLending: number;
  sharesAwaitingReturn: number;
  usdValue: number;
  longOpenInterestUsd: number;
  shortOpenInterestUsd: number;
  netExposureUsd: number;
  openLongPositions: number;
  openShortPositions: number;
  averageLeverage: number;
  longBorrowAprPct: number;
  shortBorrowAprPct: number;
  weightedLongAprPct: number;
  weightedShortAprPct: number;
  outstandingLongDebtUsd: number;
  feesGeneratedUsd: number;
  accruedInterestUsd: number;
  lendingUtilizationPct: number;
  longProvisionUsd: number;
  shortProvisionUsd: number;
}

export type WithdrawalStatus =
  | "Pending"
  | "Partially Filled"
  | "Completed"
  | "Claimable";

export interface FifoWithdrawalRequest {
  requestId: number;
  queuePosition: number | null;
  wallet: string;
  date: string;
  requestedShares: number;
  estimatedUsdc: number;
  usdcPaid: number;
  remainingShares: number;
  claimableUsdc: number;
  completionPct: number;
  status: WithdrawalStatus;
  txHash: string;
}

export interface LpHolderItem {
  rank: number;
  wallet: string;
  lpBalance: number;
  estimatedUsd: number;
  supplyPct: number;
  totalDepositedUsd: number;
  totalWithdrawnUsd: number;
  lastTxDate: string;
  lastTxHash: string;
}

export type ActivityFilterType =
  | "All"
  | "LONG"
  | "SHORT"
  | "Deposits"
  | "Withdrawals"
  | "Liquidations"
  | "Borrowing"
  | "Repayments"
  | "Interest"
  | "Share Lending"
  | "Share Returns"
  | "Treasury Revenue";

export interface ProtocolActivityItem {
  id: string;
  date: string;
  wallet: string;
  type: Exclude<ActivityFilterType, "All">;
  asset: string;
  amountUsd: number;
  leverage: string | null;
  details: string;
  status: "Confirmed" | "Queued";
  txHash: string;
}

export interface VolumeBreakdown {
  period: "24H" | "7D" | "30D";
  notionalPositionVolumeUsd: number;
  actualSwapVolumeUsd: number;
  depositWithdrawFlowsUsd: number;
}

export const INITIAL_VAULT_SUMMARY: VaultSummary = {
  lpSymbol: "brkUSDC",
  lpDecimals: 9,
  lpPrice: 1.1482,
  lpPriceChange30dPct: 2.41,
  apyPct: 18.64,
  apy90dPct: 16.92,
  aaveSupplyApyPct: 4.85,
  currentLongBorrowAprPct: 11.4,
  weightedAvgLongAprPct: 10.85,
  cumulativeReturnPct: 14.82,
  // 842,000 + 1,180,000 + 2,840,500 - 42,000 = 4,820,500
  idleUsdc: 842000,
  aaveVaultUsdc: 1180000,
  outstandingLoansUsdc: 2840500,
  creditProvisionsUsdc: 42000,
  totalUnclaimedUsdc: 18400,
  realizedBadDebtUsdc: 11200,
  tvlUsd: 4820500,
  availableLiquidityUsd: 1975497.9,
  utilizationPct: 58.93,
  totalLpSupply: 4198310,
  netDeposits30dUsd: 642800,
  queuedWithdrawalUsdc: 46502.1,
  pendingRequestCount: 2,
  oldestPendingAge: "2h 14m",
  shortManagerLocalUsdc: 183000,
  shortManagerAaveUsdc: 732000,
  shortManagerCollateralUsdc: 915000,
  brokexTreasuryClaimableUsdc: 48250,
  brokexTreasuryClaimedUsdc: 80200,
  brokexTreasuryRevenueUsdc: 128450,
  shortBorrowFeesUsdc: 64120,
  shortClosingFeesUsdc: 38910,
  shortAaveYieldUsdc: 25420,
  vaultAddress: "0x4e9b18A7f2c90418b8F5c219a0877D328A91c31a",
  longManagerAddress: "0x7a21D92e410085bC4A92e7100F1B52903c419f04",
  shortManagerAddress: "0x3c88B14209E12a87F4019a7eD2014c93B804d12b",
  treasuryAddress: "0x9f10E221c8B34a19F02819d4C77102a58120e44c",
};

export const ASSET_EXPOSURES: AssetExposureItem[] = [
  {
    ticker: "NVDA",
    tokenSymbol: "NVDAc",
    companyName: "NVIDIA Corporation",
    logoUrl: "/logos/nvda.jpeg",
    valuationSource: "Chainlink Base + Aerodrome",
    lastUpdate: "12s ago",
    markPriceUsd: 156.45,
    totalSharesHeld: 11240.5,
    sharesLentToShorts: 3820.0,
    availableSharesForLending: 7420.5,
    sharesAwaitingReturn: 140.0,
    usdValue: 1758576,
    longOpenInterestUsd: 1758576,
    shortOpenInterestUsd: 597639,
    netExposureUsd: 1160937,
    openLongPositions: 142,
    openShortPositions: 68,
    averageLeverage: 4.6,
    longBorrowAprPct: 11.4,
    shortBorrowAprPct: 8.5,
    weightedLongAprPct: 10.9,
    weightedShortAprPct: 8.1,
    outstandingLongDebtUsd: 1124800,
    feesGeneratedUsd: 41280,
    accruedInterestUsd: 28940,
    lendingUtilizationPct: 33.98,
    longProvisionUsd: 12200,
    shortProvisionUsd: 3400,
  },
  {
    ticker: "AAPL",
    tokenSymbol: "AAPLc",
    companyName: "Apple Inc.",
    logoUrl: "/logos/aapl.svg",
    logoBgWhite: true,
    valuationSource: "Chainlink Base + Aerodrome",
    lastUpdate: "14s ago",
    markPriceUsd: 351.72,
    totalSharesHeld: 3420.0,
    sharesLentToShorts: 785.0,
    availableSharesForLending: 2635.0,
    sharesAwaitingReturn: 42.0,
    usdValue: 1202882,
    longOpenInterestUsd: 1202882,
    shortOpenInterestUsd: 276100,
    netExposureUsd: 926782,
    openLongPositions: 96,
    openShortPositions: 34,
    averageLeverage: 3.8,
    longBorrowAprPct: 11.4,
    shortBorrowAprPct: 7.2,
    weightedLongAprPct: 10.6,
    weightedShortAprPct: 6.9,
    outstandingLongDebtUsd: 718400,
    feesGeneratedUsd: 24890,
    accruedInterestUsd: 17420,
    lendingUtilizationPct: 22.95,
    longProvisionUsd: 7400,
    shortProvisionUsd: 1600,
  },
  {
    ticker: "MSFT",
    tokenSymbol: "MSFTc",
    companyName: "Microsoft Corporation",
    logoUrl: "/logos/msft.jpeg",
    valuationSource: "Chainlink Base + Aerodrome",
    lastUpdate: "18s ago",
    markPriceUsd: 476.53,
    totalSharesHeld: 1410.0,
    sharesLentToShorts: 245.0,
    availableSharesForLending: 1165.0,
    sharesAwaitingReturn: 15.0,
    usdValue: 671907,
    longOpenInterestUsd: 671907,
    shortOpenInterestUsd: 116750,
    netExposureUsd: 555157,
    openLongPositions: 54,
    openShortPositions: 19,
    averageLeverage: 3.4,
    longBorrowAprPct: 11.4,
    shortBorrowAprPct: 6.8,
    weightedLongAprPct: 10.4,
    weightedShortAprPct: 6.5,
    outstandingLongDebtUsd: 368200,
    feesGeneratedUsd: 13640,
    accruedInterestUsd: 9810,
    lendingUtilizationPct: 17.38,
    longProvisionUsd: 3700,
    shortProvisionUsd: 900,
  },
  {
    ticker: "GOOGL",
    tokenSymbol: "GOOGLc",
    companyName: "Alphabet Inc.",
    logoUrl: "/logos/googl.jpeg",
    valuationSource: "Chainlink Base + Aerodrome",
    lastUpdate: "21s ago",
    markPriceUsd: 297.19,
    totalSharesHeld: 1850.0,
    sharesLentToShorts: 410.0,
    availableSharesForLending: 1440.0,
    sharesAwaitingReturn: 20.0,
    usdValue: 549801,
    longOpenInterestUsd: 549801,
    shortOpenInterestUsd: 121848,
    netExposureUsd: 427953,
    openLongPositions: 48,
    openShortPositions: 22,
    averageLeverage: 3.6,
    longBorrowAprPct: 11.4,
    shortBorrowAprPct: 7.4,
    weightedLongAprPct: 10.7,
    weightedShortAprPct: 7.1,
    outstandingLongDebtUsd: 241500,
    feesGeneratedUsd: 11920,
    accruedInterestUsd: 8450,
    lendingUtilizationPct: 22.16,
    longProvisionUsd: 2900,
    shortProvisionUsd: 750,
  },
  {
    ticker: "AMZN",
    tokenSymbol: "AMZNc",
    companyName: "Amazon.com, Inc.",
    logoUrl: "/logos/amzn.svg",
    logoBgWhite: true,
    valuationSource: "Chainlink Base + Aerodrome",
    lastUpdate: "19s ago",
    markPriceUsd: 261.57,
    totalSharesHeld: 1960.0,
    sharesLentToShorts: 390.0,
    availableSharesForLending: 1570.0,
    sharesAwaitingReturn: 18.0,
    usdValue: 512677,
    longOpenInterestUsd: 512677,
    shortOpenInterestUsd: 102012,
    netExposureUsd: 410665,
    openLongPositions: 43,
    openShortPositions: 17,
    averageLeverage: 3.5,
    longBorrowAprPct: 11.4,
    shortBorrowAprPct: 7.1,
    weightedLongAprPct: 10.5,
    weightedShortAprPct: 6.8,
    outstandingLongDebtUsd: 164100,
    feesGeneratedUsd: 10840,
    accruedInterestUsd: 7620,
    lendingUtilizationPct: 19.9,
    longProvisionUsd: 2600,
    shortProvisionUsd: 680,
  },
  {
    ticker: "META",
    tokenSymbol: "METAc",
    companyName: "Meta Platforms, Inc.",
    logoUrl: "/logos/meta.png",
    valuationSource: "Chainlink Base + Aerodrome",
    lastUpdate: "16s ago",
    markPriceUsd: 644.46,
    totalSharesHeld: 720.0,
    sharesLentToShorts: 185.0,
    availableSharesForLending: 535.0,
    sharesAwaitingReturn: 8.0,
    usdValue: 464011,
    longOpenInterestUsd: 464011,
    shortOpenInterestUsd: 119225,
    netExposureUsd: 344786,
    openLongPositions: 39,
    openShortPositions: 21,
    averageLeverage: 4.1,
    longBorrowAprPct: 11.4,
    shortBorrowAprPct: 7.9,
    weightedLongAprPct: 10.9,
    weightedShortAprPct: 7.6,
    outstandingLongDebtUsd: 92400,
    feesGeneratedUsd: 12450,
    accruedInterestUsd: 8190,
    lendingUtilizationPct: 25.69,
    longProvisionUsd: 2400,
    shortProvisionUsd: 620,
  },
  {
    ticker: "TSLA",
    tokenSymbol: "TSLAc",
    companyName: "Tesla, Inc.",
    logoUrl: "/logos/tsla.png",
    valuationSource: "Chainlink Base + Aerodrome",
    lastUpdate: "10s ago",
    markPriceUsd: 389.4,
    totalSharesHeld: 1540.0,
    sharesLentToShorts: 620.0,
    availableSharesForLending: 920.0,
    sharesAwaitingReturn: 45.0,
    usdValue: 599676,
    longOpenInterestUsd: 599676,
    shortOpenInterestUsd: 241428,
    netExposureUsd: 358248,
    openLongPositions: 81,
    openShortPositions: 54,
    averageLeverage: 5.2,
    longBorrowAprPct: 11.4,
    shortBorrowAprPct: 9.6,
    weightedLongAprPct: 11.1,
    weightedShortAprPct: 9.2,
    outstandingLongDebtUsd: 88100,
    feesGeneratedUsd: 19380,
    accruedInterestUsd: 13240,
    lendingUtilizationPct: 40.26,
    longProvisionUsd: 2100,
    shortProvisionUsd: 550,
  },
  {
    ticker: "SPACEX",
    tokenSymbol: "SPACEXc",
    companyName: "SpaceX (Private Equity)",
    logoUrl: "/logos/spacex.svg",
    logoBgWhite: true,
    valuationSource: "Brokex Secondary Oracle",
    lastUpdate: "45s ago",
    markPriceUsd: 214.8,
    totalSharesHeld: 1180.0,
    sharesLentToShorts: 210.0,
    availableSharesForLending: 970.0,
    sharesAwaitingReturn: 12.0,
    usdValue: 253464,
    longOpenInterestUsd: 253464,
    shortOpenInterestUsd: 45108,
    netExposureUsd: 208356,
    openLongPositions: 27,
    openShortPositions: 9,
    averageLeverage: 2.8,
    longBorrowAprPct: 11.4,
    shortBorrowAprPct: 8.2,
    weightedLongAprPct: 10.8,
    weightedShortAprPct: 7.9,
    outstandingLongDebtUsd: 43000,
    feesGeneratedUsd: 7850,
    accruedInterestUsd: 5120,
    lendingUtilizationPct: 17.8,
    longProvisionUsd: 900,
    shortProvisionUsd: 200,
  },
];

export const FIFO_WITHDRAWAL_QUEUE: FifoWithdrawalRequest[] = [
  {
    requestId: 104,
    queuePosition: null,
    wallet: "0x71c9...a402",
    date: "Dec 2, 11:42",
    requestedShares: 12500,
    estimatedUsdc: 14352.5,
    usdcPaid: 14352.5,
    remainingShares: 0,
    claimableUsdc: 14352.5,
    completionPct: 100,
    status: "Claimable",
    txHash: "0x8a1f...92c1",
  },
  {
    requestId: 105,
    queuePosition: 1,
    wallet: "0x3b40...e819",
    date: "Dec 2, 12:18",
    requestedShares: 45000,
    estimatedUsdc: 51669.0,
    usdcPaid: 31001.4,
    remainingShares: 18000,
    claimableUsdc: 0,
    completionPct: 60,
    status: "Partially Filled",
    txHash: "0x4c9e...11b0",
  },
  {
    requestId: 106,
    queuePosition: 2,
    wallet: "0x9d12...4f7a",
    date: "Dec 2, 14:05",
    requestedShares: 22500,
    estimatedUsdc: 25834.5,
    usdcPaid: 0,
    remainingShares: 22500,
    claimableUsdc: 0,
    completionPct: 0,
    status: "Pending",
    txHash: "0x2f7d...83a4",
  },
  {
    requestId: 103,
    queuePosition: null,
    wallet: "0x5e22...c901",
    date: "Dec 1, 21:14",
    requestedShares: 18000,
    estimatedUsdc: 20667.6,
    usdcPaid: 20667.6,
    remainingShares: 0,
    claimableUsdc: 0,
    completionPct: 100,
    status: "Completed",
    txHash: "0x91ab...77d2",
  },
  ...Array.from({ length: 20 }, (_, i) => {
    const id = 102 - i;
    const shares = 6500 + ((i * 2350) % 24000);
    const est = Number((shares * 1.1482).toFixed(2));
    const day = 30 - Math.floor(i / 2);
    const hr = String(20 - (i % 12)).padStart(2, "0");
    return {
      requestId: id,
      queuePosition: null,
      wallet: `0x${((i + 1) * 1937).toString(16).padStart(4, "0")}...${((i + 7) * 4129).toString(16).slice(0, 4)}`,
      date: `Nov ${day}, ${hr}:15`,
      requestedShares: shares,
      estimatedUsdc: est,
      usdcPaid: est,
      remainingShares: 0,
      claimableUsdc: 0,
      completionPct: 100,
      status: "Completed" as const,
      txHash: `0x${((i + 3) * 8191).toString(16).padStart(4, "0")}...${((i + 9) * 3571).toString(16).slice(0, 4)}`,
    };
  }),
];

export const LP_HOLDERS_META = {
  totalHolders: 184,
  top1ConcentrationPct: 16.25,
  top5ConcentrationPct: 48.9,
  top10ConcentrationPct: 64.8,
  treasuryHeldLp: 0,
  lockedEscrowedLp: 142500,
};

export const LP_HOLDERS: LpHolderItem[] = [
  {
    rank: 1,
    wallet: "0x91a4...3e82",
    lpBalance: 682400,
    estimatedUsd: 783531.68,
    supplyPct: 16.25,
    totalDepositedUsd: 740000,
    totalWithdrawnUsd: 0,
    lastTxDate: "Nov 28, 16:40",
    lastTxHash: "0x31df...881a",
  },
  {
    rank: 2,
    wallet: "0x4b12...8c09",
    lpBalance: 495000,
    estimatedUsd: 568359.0,
    supplyPct: 11.79,
    totalDepositedUsd: 550000,
    totalWithdrawnUsd: 25000,
    lastTxDate: "Dec 1, 09:12",
    lastTxHash: "0x72ea...19b4",
  },
  {
    rank: 3,
    wallet: "0xd3f8...1a77",
    lpBalance: 364200,
    estimatedUsd: 418174.44,
    supplyPct: 8.67,
    totalDepositedUsd: 400000,
    totalWithdrawnUsd: 0,
    lastTxDate: "Nov 24, 14:22",
    lastTxHash: "0x66c0...44d9",
  },
  {
    rank: 4,
    wallet: "0x82e1...9b44",
    lpBalance: 289500,
    estimatedUsd: 332403.9,
    supplyPct: 6.9,
    totalDepositedUsd: 345000,
    totalWithdrawnUsd: 40000,
    lastTxDate: "Dec 2, 10:04",
    lastTxHash: "0x11fa...52e3",
  },
  {
    rank: 5,
    wallet: "0x1c77...6d20",
    lpBalance: 221800,
    estimatedUsd: 254670.76,
    supplyPct: 5.28,
    totalDepositedUsd: 240000,
    totalWithdrawnUsd: 0,
    lastTxDate: "Nov 19, 18:55",
    lastTxHash: "0x89bc...31f0",
  },
  {
    rank: 6,
    wallet: "0x6a90...f213",
    lpBalance: 194500,
    estimatedUsd: 223324.9,
    supplyPct: 4.63,
    totalDepositedUsd: 210000,
    totalWithdrawnUsd: 0,
    lastTxDate: "Nov 30, 11:30",
    lastTxHash: "0x44ae...90c2",
  },
  {
    rank: 7,
    wallet: "0x0f54...b891",
    lpBalance: 162000,
    estimatedUsd: 186008.4,
    supplyPct: 3.86,
    totalDepositedUsd: 195000,
    totalWithdrawnUsd: 15000,
    lastTxDate: "Dec 1, 20:15",
    lastTxHash: "0x55de...67a1",
  },
  {
    rank: 8,
    wallet: "0x5e33...7a08",
    lpBalance: 138400,
    estimatedUsd: 158910.88,
    supplyPct: 3.3,
    totalDepositedUsd: 150000,
    totalWithdrawnUsd: 0,
    lastTxDate: "Nov 22, 08:47",
    lastTxHash: "0x28fb...12c8",
  },
  ...Array.from({ length: 16 }, (_, i) => {
    const rank = 9 + i;
    const lp = Math.round(124000 - i * 5400);
    const est = Number((lp * 1.1482).toFixed(2));
    const pct = Number(((lp / 4198310) * 100).toFixed(2));
    return {
      rank,
      wallet: `0x${((rank + 2) * 2411).toString(16).padStart(4, "0")}...${((rank + 5) * 6133).toString(16).slice(0, 4)}`,
      lpBalance: lp,
      estimatedUsd: est,
      supplyPct: pct,
      totalDepositedUsd: Math.round(est * 0.94),
      totalWithdrawnUsd: i % 3 === 0 ? 12000 : 0,
      lastTxDate: `Nov ${28 - (i % 15)}, ${String(10 + (i % 10)).padStart(2, "0")}:20`,
      lastTxHash: `0x${((rank + 4) * 7319).toString(16).padStart(4, "0")}...${((rank + 8) * 1949).toString(16).slice(0, 4)}`,
    };
  }),
];

export const VOLUME_STATS: VolumeBreakdown[] = [
  {
    period: "24H",
    notionalPositionVolumeUsd: 1482400,
    actualSwapVolumeUsd: 1124600,
    depositWithdrawFlowsUsd: 145800,
  },
  {
    period: "7D",
    notionalPositionVolumeUsd: 8940200,
    actualSwapVolumeUsd: 6815400,
    depositWithdrawFlowsUsd: 812400,
  },
  {
    period: "30D",
    notionalPositionVolumeUsd: 34210800,
    actualSwapVolumeUsd: 26480500,
    depositWithdrawFlowsUsd: 2942100,
  },
];

export const INITIAL_PROTOCOL_ACTIVITY: ProtocolActivityItem[] = [
  {
    id: "act-1",
    date: "Dec 2, 14:12",
    wallet: "0x7a19...3c88",
    type: "LONG",
    asset: "NVDAc",
    amountUsd: 48500,
    leverage: "5.0x",
    details: "Opened 310.0 NVDAc LONG · Borrowed $38.8k from Vault",
    status: "Confirmed",
    txHash: "0x7f3a...c201",
  },
  {
    id: "act-2",
    date: "Dec 2, 13:58",
    wallet: "0x3b40...e819",
    type: "Share Lending",
    asset: "TSLAc",
    amountUsd: 31152,
    leverage: "4.0x",
    details: "Lent 80.0 TSLAc from LongManager to ShortManager",
    status: "Confirmed",
    txHash: "0x5a11...89e0",
  },
  {
    id: "act-3",
    date: "Dec 2, 13:45",
    wallet: "0x2e88...b104",
    type: "SHORT",
    asset: "AAPLc",
    amountUsd: 22100,
    leverage: "3.0x",
    details: "Opened 62.8 AAPLc SHORT · Collateral routed to ShortManager",
    status: "Confirmed",
    txHash: "0x9c12...44b8",
  },
  {
    id: "act-4",
    date: "Dec 2, 13:12",
    wallet: "0x9d12...4f7a",
    type: "Withdrawals",
    asset: "brkUSDC",
    amountUsd: 25834.5,
    leverage: null,
    details: "Queued 22,500 brkUSDC in FIFO Request #106",
    status: "Queued",
    txHash: "0x2f7d...83a4",
  },
  {
    id: "act-5",
    date: "Dec 2, 12:30",
    wallet: "0x4b12...8c09",
    type: "Deposits",
    asset: "brkUSDC",
    amountUsd: 52000,
    leverage: null,
    details: "Deposited 52,000 USDC · Minted 45,288.27 brkUSDC",
    status: "Confirmed",
    txHash: "0x1d40...7e92",
  },
  {
    id: "act-6",
    date: "Dec 2, 11:55",
    wallet: "0x9f10...e44c",
    type: "Treasury Revenue",
    asset: "USDC",
    amountUsd: 4210,
    leverage: null,
    details: "Accrued SHORT closing & borrow fees to BROKEX Treasury",
    status: "Confirmed",
    txHash: "0x8b21...33d4",
  },
  {
    id: "act-7",
    date: "Dec 2, 10:40",
    wallet: "0x88f1...d039",
    type: "Liquidations",
    asset: "NVDAc",
    amountUsd: 16420,
    leverage: "7.0x",
    details: "Liquidated undercollateralized LONG · Zero bad debt",
    status: "Confirmed",
    txHash: "0x6e04...a913",
  },
  {
    id: "act-8",
    date: "Dec 2, 09:18",
    wallet: "0x7a21...9f04",
    type: "Interest",
    asset: "USDC",
    amountUsd: 1840,
    leverage: null,
    details: "Accrued LongManager borrowing interest into BrokexVault NAV",
    status: "Confirmed",
    txHash: "0x3c92...f012",
  },
  {
    id: "act-9",
    date: "Dec 2, 08:50",
    wallet: "0x41a0...9b22",
    type: "Borrowing",
    asset: "AAPLc",
    amountUsd: 34200,
    leverage: "4.0x",
    details: "LongManager borrowed $34.2k USDC from BrokexVault",
    status: "Confirmed",
    txHash: "0x4f10...21c9",
  },
  {
    id: "act-10",
    date: "Dec 2, 08:15",
    wallet: "0x92c4...1e07",
    type: "Repayments",
    asset: "MSFTc",
    amountUsd: 28900,
    leverage: "3.0x",
    details: "Repaid $28.9k LONG debt + $312 accrued interest to Vault",
    status: "Confirmed",
    txHash: "0x7b88...04d1",
  },
  {
    id: "act-11",
    date: "Dec 2, 07:42",
    wallet: "0x3b40...e819",
    type: "Share Returns",
    asset: "NVDAc",
    amountUsd: 19400,
    leverage: "4.0x",
    details: "Returned 124.0 NVDAc shares from ShortManager to LongManager",
    status: "Confirmed",
    txHash: "0x2c91...a703",
  },
  {
    id: "act-12",
    date: "Dec 2, 06:30",
    wallet: "0x6a90...f213",
    type: "Deposits",
    asset: "brkUSDC",
    amountUsd: 75000,
    leverage: null,
    details: "Deposited 75,000 USDC · Minted 65,319.63 brkUSDC",
    status: "Confirmed",
    txHash: "0x9e12...66a2",
  },
  {
    id: "act-13",
    date: "Dec 1, 23:18",
    wallet: "0x1c77...6d20",
    type: "LONG",
    asset: "AMZNc",
    amountUsd: 41850,
    leverage: "3.5x",
    details: "Opened 160.0 AMZNc LONG · Borrowed $29.9k from Vault",
    status: "Confirmed",
    txHash: "0x5d44...89b1",
  },
  {
    id: "act-14",
    date: "Dec 1, 22:05",
    wallet: "0x82e1...9b44",
    type: "SHORT",
    asset: "METAc",
    amountUsd: 38660,
    leverage: "4.0x",
    details: "Opened 60.0 METAc SHORT · Collateral routed to ShortManager",
    status: "Confirmed",
    txHash: "0x1a73...55e8",
  },
  {
    id: "act-15",
    date: "Dec 1, 21:14",
    wallet: "0x5e22...c901",
    type: "Withdrawals",
    asset: "brkUSDC",
    amountUsd: 20667.6,
    leverage: null,
    details: "Completed FIFO Request #103 · 18,000 brkUSDC settled",
    status: "Confirmed",
    txHash: "0x91ab...77d2",
  },
  {
    id: "act-16",
    date: "Dec 1, 20:10",
    wallet: "0x0f54...b891",
    type: "Repayments",
    asset: "GOOGLc",
    amountUsd: 24500,
    leverage: "3.0x",
    details: "Repaid $24.5k LONG debt + $215 accrued interest to Vault",
    status: "Confirmed",
    txHash: "0x6f29...11c4",
  },
  {
    id: "act-17",
    date: "Dec 1, 19:02",
    wallet: "0x9f10...e44c",
    type: "Treasury Revenue",
    asset: "USDC",
    amountUsd: 3180,
    leverage: null,
    details: "Accrued SHORT borrow fees & Aave V4 yield to Treasury",
    status: "Confirmed",
    txHash: "0x3a51...c809",
  },
  {
    id: "act-18",
    date: "Dec 1, 17:45",
    wallet: "0x5e33...7a08",
    type: "LONG",
    asset: "SPACEXc",
    amountUsd: 21480,
    leverage: "2.5x",
    details: "Opened 100.0 SPACEXc LONG · Borrowed $12.9k from Vault",
    status: "Confirmed",
    txHash: "0x8d02...44f7",
  },
  {
    id: "act-19",
    date: "Dec 1, 16:30",
    wallet: "0x71c9...a402",
    type: "Borrowing",
    asset: "TSLAc",
    amountUsd: 54000,
    leverage: "5.0x",
    details: "LongManager borrowed $54.0k USDC from BrokexVault",
    status: "Confirmed",
    txHash: "0x2e84...99a0",
  },
  {
    id: "act-20",
    date: "Dec 1, 15:12",
    wallet: "0xd3f8...1a77",
    type: "Share Lending",
    asset: "AAPLc",
    amountUsd: 17586,
    leverage: "3.0x",
    details: "Lent 50.0 AAPLc from LongManager to ShortManager",
    status: "Confirmed",
    txHash: "0x4c71...30b2",
  },
  {
    id: "act-21",
    date: "Dec 1, 14:04",
    wallet: "0x91a4...3e82",
    type: "Deposits",
    asset: "brkUSDC",
    amountUsd: 120000,
    leverage: null,
    details: "Deposited 120,000 USDC · Minted 104,511.41 brkUSDC",
    status: "Confirmed",
    txHash: "0x7a19...82d5",
  },
  {
    id: "act-22",
    date: "Dec 1, 12:40",
    wallet: "0x88f1...d039",
    type: "Liquidations",
    asset: "TSLAc",
    amountUsd: 19200,
    leverage: "8.0x",
    details: "Liquidated undercollateralized SHORT · Collateral settled",
    status: "Confirmed",
    txHash: "0x5b93...18e6",
  },
  {
    id: "act-23",
    date: "Dec 1, 11:20",
    wallet: "0x4b12...8c09",
    type: "Share Returns",
    asset: "MSFTc",
    amountUsd: 14295,
    leverage: "3.0x",
    details: "Returned 30.0 MSFTc shares from ShortManager to LongManager",
    status: "Confirmed",
    txHash: "0x1f60...77c3",
  },
  {
    id: "act-24",
    date: "Dec 1, 09:55",
    wallet: "0x7a21...9f04",
    type: "Interest",
    asset: "USDC",
    amountUsd: 1790,
    leverage: null,
    details: "Accrued LongManager borrowing interest into BrokexVault NAV",
    status: "Confirmed",
    txHash: "0x9d22...01a8",
  },
];

export function getVaultSeries(
  mode: VaultMetricMode,
  period: VaultPeriod,
  summary: VaultSummary
): VaultSeriesPoint[] {
  const counts: Record<VaultPeriod, number> = {
    "24H": 24,
    "7D": 28,
    "30D": 30,
    "90D": 45,
    ALL: 60,
  };
  const n = counts[period];
  const now = new Date("2026-12-02T12:00:00Z").getTime();
  const stepMs =
    period === "24H"
      ? 3600 * 1000
      : period === "7D"
      ? 6 * 3600 * 1000
      : 24 * 3600 * 1000;

  const points: VaultSeriesPoint[] = [];
  for (let i = 0; i < n; i++) {
    const t = new Date(now - (n - 1 - i) * stepMs);
    const timeStr = t.toISOString().slice(0, 10);
    const progress = i / Math.max(1, n - 1);
    const wave =
      Math.sin(i * 0.45) * 0.002 + Math.cos(i * 0.22) * 0.0015;

    let value = summary.lpPrice;
    if (mode === "LP Price") {
      const startPrice =
        period === "ALL"
          ? 1.0
          : period === "90D"
          ? 1.068
          : period === "30D"
          ? 1.121
          : period === "7D"
          ? 1.141
          : 1.1465;
      value =
        startPrice + (summary.lpPrice - startPrice) * progress + wave * 0.8;
    } else if (mode === "Utilization") {
      value =
        summary.utilizationPct -
        6 * (1 - progress) +
        Math.sin(i * 0.5) * 2.8;
    } else {
      const startTvl = summary.tvlUsd * (period === "ALL" ? 0.52 : 0.86);
      value = startTvl + (summary.tvlUsd - startTvl) * progress + wave * 250000;
    }

    points.push({
      time: timeStr,
      value: Number(value.toFixed(mode === "LP Price" ? 4 : 2)),
    });
  }

  // Deduplicate dates if 24H/7D share same YYYY-MM-DD by keeping ascending unix timestamps or unique dates
  if (period === "24H" || period === "7D") {
    return points.map((pt, idx) => ({
      time: new Date(now - (n - 1 - idx) * 24 * 3600 * 1000)
        .toISOString()
        .slice(0, 10),
      value: pt.value,
    }));
  }

  return points;
}

export function fmtUsd(v: number | null | undefined, compact = false): string {
  if (v == null || !Number.isFinite(v)) return "—";
  if (compact) {
    if (Math.abs(v) >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
    if (Math.abs(v) >= 1e3) return `$${(v / 1e3).toFixed(1)}k`;
  }
  return `$${v.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function fmtPct(v: number | null | undefined, decimals = 2): string {
  if (v == null || !Number.isFinite(v)) return "—";
  return `${v.toFixed(decimals)}%`;
}

export function fmtShares(v: number | null | undefined, decimals = 2): string {
  if (v == null || !Number.isFinite(v)) return "—";
  return v.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function shortAddress(addr: string | null | undefined): string {
  if (!addr) return "—";
  if (addr.length < 14) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}
