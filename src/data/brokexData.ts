export type Timeframe = "1D" | "5D" | "1M" | "6M" | "YTD" | "1Y" | "5Y" | "MAX";
export type TerminalTab = "Overview" | "Positions" | "Orders" | "History";
export type TradeSide = "long" | "short";

export interface OHLCVPoint {
  time: string; // YYYY-MM-DD or UNIX timestamp string
  value: number;
}

export interface StockMetric {
  label: string;
  value: string;
}

export interface CompanyOverviewData {
  symbol: string;
  ipoDate: string;
  ceo: string;
  employees: string;
  sector: string;
  industry: string;
  country: string;
  exchange: string;
  description: string;
}

export interface StockAsset {
  symbol: string;
  name: string;
  exchange: string;
  price: number;
  change: number;
  changePct: number;
  afterHoursPrice: number;
  afterHoursChange: number;
  afterHoursChangePct: number;
  prevClose: number;
  metrics: StockMetric[];
  overview: CompanyOverviewData;
  /** Ready for DexScreener / GeckoTerminal pool metadata */
  poolAddress: string;
  chain: string;
}

export interface Position {
  owner?: `0x${string}`;
  assetAddress?: `0x${string}`;
  id: string;
  symbol: string;
  tokenSymbol: string;
  side: TradeSide;
  shares: number;
  rawShares?: bigint;
  reservedCloseShares?: number;
  rawDebtUsdc?: bigint;
  sizeUsd: number;
  collateralUsd: number;
  remainingCollateralUsd: number;
  leverage: number;
  entryPrice: number;
  markPrice: number;
  liqPrice: number;
  liqDistancePct: number;
  liquidatable?: boolean;
  pnlUsd: number;
  pnlPct: number;
  accruedInterestUsd: number;
  tradingFeesUsd: number;
  openedAt: string;
  isDemo?: boolean;
}

export type OrderPurpose = "OPEN" | "CLOSE";
export type BrokexOrderType =
  | "Limit Open"
  | "Limit Close"
  | "Stop Loss"
  | "Take Profit"
  | "Market";
export type OrderStatus = "Active" | "Executed" | "Cancelled" | "Expired";

export interface OrderItem {
  owner?: `0x${string}`;
  id: string;
  orderId: string;
  symbol: string;
  tokenSymbol: string;
  side: TradeSide;
  purpose: OrderPurpose;
  orderType: Exclude<BrokexOrderType, "Market">;
  requestedSizeUsd: number;
  executedQtyUsd: number;
  remainingQtyUsd: number;
  leverage: number;
  triggerPrice: number;
  executionPrice: number | null;
  status: OrderStatus;
  createdAt: string;
  executedAt: string | null;
  txHash: string | null;
  isDemo?: boolean;
}

export interface HistoryItem {
  id: string;
  orderId: string;
  symbol: string;
  tokenSymbol: string;
  side: TradeSide;
  purpose: OrderPurpose;
  orderType: BrokexOrderType;
  closeKind: "Full Close" | "Partial Close" | "Open" | "Cancelled" | "Expired";
  requestedSizeUsd: number;
  executedQtyUsd: number;
  remainingQtyUsd: number;
  entryPrice: number;
  closePrice: number;
  realizedPnlUsd: number;
  feesUsd: number;
  createdAt: string;
  closedAt: string;
  txHash: string | null;
  status: "Executed" | "Partially Closed" | "Cancelled" | "Expired";
  isDemo?: boolean;
}

export const STOCK_ASSETS: Record<string, StockAsset> = {
  AAPL: {
    symbol: "AAPL",
    name: "Apple Inc.",
    exchange: "NASDAQ",
    price: 351.19,
    change: -2.81,
    changePct: -0.79,
    afterHoursPrice: 352.07,
    afterHoursChange: 0.88,
    afterHoursChangePct: 0.25,
    prevClose: 354.0,
    poolAddress: "0x8a4b...9f12",
    chain: "Base",
    metrics: [
      { label: "Forward P/E", value: "37.86" },
      { label: "Market Cap", value: "$5.10T" },
      { label: "Open", value: "$350.94" },
      { label: "Trailing P/E", value: "39.15" },
      { label: "Day Range", value: "$348.45 - $351.72" },
      { label: "Dividend Yield", value: "0.30%" },
      { label: "52W Range", value: "$243.42 - $360.83" },
      { label: "EPS", value: "$8.73" },
      { label: "Volume", value: "37.27M" },
    ],
    overview: {
      symbol: "AAPL",
      ipoDate: "Dec 12, 1980",
      ceo: "John Ternus",
      employees: "167k",
      sector: "Technology",
      industry: "Consumer Electronics",
      country: "United States",
      exchange: "NASDAQ Global Select",
      description:
        "Apple Inc. designs, manufactures, and markets smartphones, personal computers, tablets, wearables, and accessories worldwide, alongside high-margin digital services and Apple Intelligence.",
    },
  },
  NVDA: {
    symbol: "NVDA",
    name: "NVIDIA Corporation",
    exchange: "NASDAQ",
    price: 184.62,
    change: 4.18,
    changePct: 2.32,
    afterHoursPrice: 185.1,
    afterHoursChange: 0.48,
    afterHoursChangePct: 0.26,
    prevClose: 180.44,
    poolAddress: "0x3c1d...4e90",
    chain: "Base",
    metrics: [
      { label: "Forward P/E", value: "34.20" },
      { label: "Market Cap", value: "$4.51T" },
      { label: "Open", value: "$181.20" },
      { label: "Trailing P/E", value: "48.10" },
      { label: "Day Range", value: "$180.15 - $186.40" },
      { label: "Dividend Yield", value: "0.03%" },
      { label: "52W Range", value: "$112.50 - $194.20" },
      { label: "EPS", value: "$3.84" },
      { label: "Volume", value: "61.40M" },
    ],
    overview: {
      symbol: "NVDA",
      ipoDate: "Jan 22, 1999",
      ceo: "Jensen Huang",
      employees: "36k",
      sector: "Technology",
      industry: "Semiconductors",
      country: "United States",
      exchange: "NASDAQ Global Select",
      description:
        "NVIDIA Corporation provides graphics, compute, and networking solutions powering AI data centers, autonomous vehicles, and professional visualization globally.",
    },
  },
  MSFT: {
    symbol: "MSFT",
    name: "Microsoft Corporation",
    exchange: "NASDAQ",
    price: 475.46,
    change: -11.74,
    changePct: -2.41,
    afterHoursPrice: 476.1,
    afterHoursChange: 0.64,
    afterHoursChangePct: 0.13,
    prevClose: 487.2,
    poolAddress: "0x7f2a...11bc",
    chain: "Base",
    metrics: [
      { label: "Forward P/E", value: "31.40" },
      { label: "Market Cap", value: "$3.53T" },
      { label: "Open", value: "$484.10" },
      { label: "Trailing P/E", value: "35.80" },
      { label: "Day Range", value: "$472.80 - $485.90" },
      { label: "Dividend Yield", value: "0.70%" },
      { label: "52W Range", value: "$385.10 - $502.40" },
      { label: "EPS", value: "$13.28" },
      { label: "Volume", value: "24.18M" },
    ],
    overview: {
      symbol: "MSFT",
      ipoDate: "Mar 13, 1986",
      ceo: "Satya Nadella",
      employees: "228k",
      sector: "Technology",
      industry: "Software—Infrastructure",
      country: "United States",
      exchange: "NASDAQ Global Select",
      description:
        "Microsoft Corporation develops and supports enterprise cloud infrastructure (Azure), productivity software, developer tools, and AI copilot platforms worldwide.",
    },
  },
  TSLA: {
    symbol: "TSLA",
    name: "Tesla, Inc.",
    exchange: "NASDAQ",
    price: 392.8,
    change: 12.45,
    changePct: 3.27,
    afterHoursPrice: 394.2,
    afterHoursChange: 1.4,
    afterHoursChangePct: 0.36,
    prevClose: 380.35,
    poolAddress: "0x91ef...77ab",
    chain: "Base",
    metrics: [
      { label: "Forward P/E", value: "88.50" },
      { label: "Market Cap", value: "$1.26T" },
      { label: "Open", value: "$382.10" },
      { label: "Trailing P/E", value: "104.20" },
      { label: "Day Range", value: "$379.50 - $396.10" },
      { label: "Dividend Yield", value: "—" },
      { label: "52W Range", value: "$212.00 - $428.90" },
      { label: "EPS", value: "$3.77" },
      { label: "Volume", value: "78.90M" },
    ],
    overview: {
      symbol: "TSLA",
      ipoDate: "Jun 29, 2010",
      ceo: "Elon Musk",
      employees: "125k",
      sector: "Consumer Cyclical",
      industry: "Auto Manufacturers",
      country: "United States",
      exchange: "NASDAQ Global Select",
      description:
        "Tesla, Inc. designs, develops, manufactures, and sells electric vehicles, energy generation and storage systems, and autonomous robotics software.",
    },
  },
};

/** Generate realistic deterministic price series for Lightweight Charts per symbol & timeframe */
export function getChartSeries(symbol: string, timeframe: Timeframe): OHLCVPoint[] {
  const asset = STOCK_ASSETS[symbol] ?? STOCK_ASSETS.AAPL;
  const counts: Record<Timeframe, number> = {
    "1D": 110,
    "5D": 100,
    "1M": 90,
    "6M": 120,
    YTD: 140,
    "1Y": 180,
    "5Y": 200,
    MAX: 240,
  };
  const n = counts[timeframe];
  const volatility: Record<Timeframe, number> = {
    "1D": 0.0022,
    "5D": 0.0045,
    "1M": 0.008,
    "6M": 0.013,
    YTD: 0.015,
    "1Y": 0.018,
    "5Y": 0.025,
    MAX: 0.03,
  };
  const vol = volatility[timeframe];
  let seed = symbol.split("").reduce((acc, c) => acc * 31 + c.charCodeAt(0), 17) + timeframe.length * 101;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296 - 0.5;
  };

  const startPrice = asset.prevClose;
  const raw: number[] = [startPrice];
  for (let i = 1; i < n; i++) {
    const prev = raw[i - 1];
    const shock = nextRand() * 2 * vol;
    const meanRev = (asset.price - prev) * 0.018;
    raw.push(Math.max(asset.price * 0.5, prev * (1 + shock) + meanRev));
  }
  // Smoothly land on exact asset.price on the final point
  const drift = asset.price - raw[n - 1];
  const endDate = new Date("2026-12-01T00:00:00Z");

  return raw.map((v, i) => {
    const d = new Date(endDate);
    d.setUTCDate(endDate.getUTCDate() - (n - 1 - i));
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    const adjusted = v + drift * (i / (n - 1));
    return {
      time: `${yyyy}-${mm}-${dd}`,
      value: Number(adjusted.toFixed(2)),
    };
  });
}

export const INITIAL_POSITIONS: Position[] = [
  {
    id: "demo-pos-aapl-long",
    symbol: "AAPL",
    tokenSymbol: "AAPLc",
    side: "long",
    shares: 36.25,
    sizeUsd: 12729.55,
    collateralUsd: 2500.0,
    remainingCollateralUsd: 2714.68,
    leverage: 5.0,
    entryPrice: 344.8,
    markPrice: 351.16,
    liqPrice: 282.74,
    liqDistancePct: 19.48,
    pnlUsd: 230.55,
    pnlPct: 9.22,
    accruedInterestUsd: 8.37,
    tradingFeesUsd: 7.5,
    openedAt: "Dec 1, 10:14",
    isDemo: true,
  },
  {
    id: "demo-pos-aapl-short",
    symbol: "AAPL",
    tokenSymbol: "AAPLc",
    side: "short",
    shares: 12.0,
    sizeUsd: 4213.92,
    collateralUsd: 1400.0,
    remainingCollateralUsd: 1383.85,
    leverage: 3.0,
    entryPrice: 350.2,
    markPrice: 351.16,
    liqPrice: 455.26,
    liqDistancePct: 29.64,
    pnlUsd: -11.52,
    pnlPct: -0.82,
    accruedInterestUsd: 2.11,
    tradingFeesUsd: 2.52,
    openedAt: "Dec 2, 09:30",
    isDemo: true,
  },
  {
    id: "demo-pos-nvda-long",
    symbol: "NVDA",
    tokenSymbol: "NVDAc",
    side: "long",
    shares: 65.0,
    sizeUsd: 10169.25,
    collateralUsd: 2500.0,
    remainingCollateralUsd: 2777.96,
    leverage: 4.0,
    entryPrice: 151.9,
    markPrice: 156.45,
    liqPrice: 117.72,
    liqDistancePct: 24.76,
    pnlUsd: 295.75,
    pnlPct: 11.83,
    accruedInterestUsd: 11.79,
    tradingFeesUsd: 6.0,
    openedAt: "Nov 30, 15:42",
    isDemo: true,
  },
  {
    id: "demo-pos-msft-long",
    symbol: "MSFT",
    tokenSymbol: "MSFTc",
    side: "long",
    shares: 15.0,
    sizeUsd: 7147.95,
    collateralUsd: 2350.0,
    remainingCollateralUsd: 2418.42,
    leverage: 3.0,
    entryPrice: 471.4,
    markPrice: 476.53,
    liqPrice: 330.0,
    liqDistancePct: 30.75,
    pnlUsd: 76.95,
    pnlPct: 3.27,
    accruedInterestUsd: 4.29,
    tradingFeesUsd: 4.24,
    openedAt: "Dec 1, 18:10",
    isDemo: true,
  },
  {
    id: "demo-pos-googl-short",
    symbol: "GOOGL",
    tokenSymbol: "GOOGLc",
    side: "short",
    shares: 20.0,
    sizeUsd: 5943.8,
    collateralUsd: 1500.0,
    remainingCollateralUsd: 1581.55,
    leverage: 4.0,
    entryPrice: 301.8,
    markPrice: 297.19,
    liqPrice: 369.7,
    liqDistancePct: 24.4,
    pnlUsd: 92.2,
    pnlPct: 6.15,
    accruedInterestUsd: 7.03,
    tradingFeesUsd: 3.62,
    openedAt: "Nov 29, 14:05",
    isDemo: true,
  },
  {
    id: "demo-pos-tsla-short",
    symbol: "TSLA",
    tokenSymbol: "TSLAc",
    side: "short",
    shares: 18.0,
    sizeUsd: 7009.2,
    collateralUsd: 1150.0,
    remainingCollateralUsd: 993.8,
    leverage: 6.0,
    entryPrice: 381.4,
    markPrice: 389.4,
    liqPrice: 438.61,
    liqDistancePct: 12.64,
    pnlUsd: -144.0,
    pnlPct: -12.52,
    accruedInterestUsd: 8.08,
    tradingFeesUsd: 4.12,
    openedAt: "Dec 2, 11:20",
    isDemo: true,
  },
  {
    id: "demo-pos-spacex-long",
    symbol: "SPACEX",
    tokenSymbol: "SPACEXc",
    side: "long",
    shares: 20.0,
    sizeUsd: 4296.0,
    collateralUsd: 2200.0,
    remainingCollateralUsd: 2106.38,
    leverage: 2.0,
    entryPrice: 219.2,
    markPrice: 214.8,
    liqPrice: 120.56,
    liqDistancePct: 43.87,
    pnlUsd: -88.0,
    pnlPct: -4.0,
    accruedInterestUsd: 2.99,
    tradingFeesUsd: 2.63,
    openedAt: "Dec 1, 20:45",
    isDemo: true,
  },
];

export const INITIAL_ORDERS: OrderItem[] = [
  {
    id: "demo-ord-1",
    orderId: "ORD-4091",
    symbol: "AMZN",
    tokenSymbol: "AMZNc",
    side: "long",
    purpose: "OPEN",
    orderType: "Limit Open",
    requestedSizeUsd: 6000,
    executedQtyUsd: 0,
    remainingQtyUsd: 6000,
    leverage: 4,
    triggerPrice: 256.0,
    executionPrice: null,
    status: "Active",
    createdAt: "Dec 2, 13:15",
    executedAt: null,
    txHash: null,
    isDemo: true,
  },
  {
    id: "demo-ord-2",
    orderId: "ORD-4092",
    symbol: "META",
    tokenSymbol: "METAc",
    side: "short",
    purpose: "OPEN",
    orderType: "Limit Open",
    requestedSizeUsd: 5200,
    executedQtyUsd: 0,
    remainingQtyUsd: 5200,
    leverage: 3,
    triggerPrice: 655.0,
    executionPrice: null,
    status: "Active",
    createdAt: "Dec 2, 13:48",
    executedAt: null,
    txHash: null,
    isDemo: true,
  },
  {
    id: "demo-ord-3",
    orderId: "ORD-4093",
    symbol: "AAPL",
    tokenSymbol: "AAPLc",
    side: "long",
    purpose: "CLOSE",
    orderType: "Take Profit",
    requestedSizeUsd: 6364.78,
    executedQtyUsd: 0,
    remainingQtyUsd: 6364.78,
    leverage: 5,
    triggerPrice: 365.0,
    executionPrice: null,
    status: "Active",
    createdAt: "Dec 2, 14:02",
    executedAt: null,
    txHash: null,
    isDemo: true,
  },
  {
    id: "demo-ord-4",
    orderId: "ORD-4094",
    symbol: "TSLA",
    tokenSymbol: "TSLAc",
    side: "short",
    purpose: "CLOSE",
    orderType: "Stop Loss",
    requestedSizeUsd: 7009.2,
    executedQtyUsd: 0,
    remainingQtyUsd: 7009.2,
    leverage: 6,
    triggerPrice: 405.0,
    executionPrice: null,
    status: "Active",
    createdAt: "Dec 2, 14:18",
    executedAt: null,
    txHash: null,
    isDemo: true,
  },
];

export const INITIAL_HISTORY: HistoryItem[] = [
  {
    id: "demo-his-1",
    orderId: "ORD-4088",
    symbol: "NVDA",
    tokenSymbol: "NVDAc",
    side: "long",
    purpose: "CLOSE",
    orderType: "Limit Close",
    closeKind: "Partial Close",
    requestedSizeUsd: 5000,
    executedQtyUsd: 5000,
    remainingQtyUsd: 10169.25,
    entryPrice: 151.9,
    closePrice: 157.8,
    realizedPnlUsd: 194.21,
    feesUsd: 3.0,
    createdAt: "Dec 1, 16:10",
    closedAt: "Dec 2, 11:05",
    txHash: null,
    status: "Partially Closed",
    isDemo: true,
  },
  {
    id: "demo-his-2",
    orderId: "ORD-4082",
    symbol: "AMZN",
    tokenSymbol: "AMZNc",
    side: "long",
    purpose: "CLOSE",
    orderType: "Take Profit",
    closeKind: "Full Close",
    requestedSizeUsd: 8400,
    executedQtyUsd: 8400,
    remainingQtyUsd: 0,
    entryPrice: 254.2,
    closePrice: 263.1,
    realizedPnlUsd: 294.1,
    feesUsd: 5.04,
    createdAt: "Nov 30, 12:00",
    closedAt: "Dec 1, 19:22",
    txHash: null,
    status: "Executed",
    isDemo: true,
  },
  {
    id: "demo-his-3",
    orderId: "ORD-4079",
    symbol: "META",
    tokenSymbol: "METAc",
    side: "short",
    purpose: "CLOSE",
    orderType: "Market",
    closeKind: "Full Close",
    requestedSizeUsd: 6450,
    executedQtyUsd: 6450,
    remainingQtyUsd: 0,
    entryPrice: 638.0,
    closePrice: 647.5,
    realizedPnlUsd: -96.04,
    feesUsd: 3.87,
    createdAt: "Nov 29, 10:15",
    closedAt: "Nov 30, 14:40",
    txHash: null,
    status: "Executed",
    isDemo: true,
  },
  {
    id: "demo-his-4",
    orderId: "ORD-4075",
    symbol: "MSFT",
    tokenSymbol: "MSFTc",
    side: "short",
    purpose: "OPEN",
    orderType: "Limit Open",
    closeKind: "Cancelled",
    requestedSizeUsd: 4500,
    executedQtyUsd: 0,
    remainingQtyUsd: 4500,
    entryPrice: 482.0,
    closePrice: 482.0,
    realizedPnlUsd: 0,
    feesUsd: 0,
    createdAt: "Nov 28, 09:12",
    closedAt: "Nov 29, 16:00",
    txHash: null,
    status: "Cancelled",
    isDemo: true,
  },
  {
    id: "demo-his-5",
    orderId: "ORD-4071",
    symbol: "GOOGL",
    tokenSymbol: "GOOGLc",
    side: "long",
    purpose: "OPEN",
    orderType: "Limit Open",
    closeKind: "Expired",
    requestedSizeUsd: 3200,
    executedQtyUsd: 0,
    remainingQtyUsd: 3200,
    entryPrice: 288.0,
    closePrice: 288.0,
    realizedPnlUsd: 0,
    feesUsd: 0,
    createdAt: "Nov 27, 15:00",
    closedAt: "Nov 28, 15:00",
    txHash: null,
    status: "Expired",
    isDemo: true,
  },
];
