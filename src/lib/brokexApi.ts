import { formatUnits } from "viem";

export const BROKEX_API_BASE =
  process.env.NEXT_PUBLIC_BROKEX_API_URL ?? "";

export const BROKEX_WS_URL =
  process.env.NEXT_PUBLIC_BROKEX_WS_URL || "wss://api.brokex.trade/ws";

export async function brokexGet<T>(path: string): Promise<T> {
  const res = await fetch(`${BROKEX_API_BASE}${path}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Brokex API HTTP ${res.status} on ${path}`);
  }
  return res.json() as Promise<T>;
}

export function fromUnits(
  raw: string | number | bigint | null | undefined,
  decimals: number
): number | null {
  if (raw == null || raw === "") return null;
  try {
    if (typeof raw === "number") {
      return Number.isFinite(raw) ? raw / 10 ** decimals : null;
    }
    return Number(formatUnits(BigInt(raw), decimals));
  } catch {
    return null;
  }
}

export interface ApiAssetItem {
  symbol: string;
  underlyingTicker: string;
  companyName: string;
  isPublicEquity: boolean;
  assetAddress: string | null;
  poolAddress: string | null;
  chainlinkFeed: string | null;
  assetDecimals: number;
  brokexTrading: {
    registered: boolean;
    availableForTrading: boolean;
    longEnabled: boolean;
    shortEnabled: boolean;
    unavailableReason: string | null;
  };
  sources: {
    aerodromeOnChain: ApiAerodromeSnapshot | null;
    yahooQuote: ApiYahooQuoteRow | null;
    geckoTerminalPool: ApiGeckoPoolRow | null;
    dexScreenerPair: ApiDexScreenerRow | null;
  };
}

export interface ApiAerodromeSnapshot {
  id: number;
  chain_id: number;
  symbol: string;
  pool_address: string;
  block_number: number;
  timestamp: number;
  sqrt_price_x96: string;
  tick: number;
  liquidity: string;
  observation_cardinality: number;
  unlocked: number;
  spot_price_18: string;
  twap_price_18: string | null;
  twap_available: number;
  chainlink_price_18: string | null;
  chainlink_updated_at: number | null;
  risk_price_18: string;
}

export interface ApiYahooQuoteRow {
  ticker: string;
  price: number | null;
  previous_close: number | null;
  open_price: number | null;
  day_high: number | null;
  day_low: number | null;
  change_abs: number | null;
  change_pct: number | null;
  volume: number | null;
  avg_volume: number | null;
  fifty_two_week_high: number | null;
  fifty_two_week_low: number | null;
  market_cap: number | null;
  market_state: string | null;
  currency: string | null;
  raw_json?: string | null;
  fetched_at?: number;
}

export interface ApiYahooOhlcvRow {
  ticker: string;
  timeframe: string;
  candle_ts: number;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
}

export interface ApiGeckoPoolRow {
  pool_address: string;
  symbol: string;
  network: string;
  price_usd: number | null;
  reserve_usd: number | null;
  volume_24h_usd: number | null;
  tx_count_24h: number | null;
  price_change_24h_pct: number | null;
  raw_json?: string | null;
  fetched_at?: number;
}

export interface ApiGeckoOhlcvRow {
  pool_address: string;
  timeframe: string;
  candle_ts: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume_usd: number;
}

export interface ApiDexScreenerRow {
  pair_address: string;
  symbol: string;
  dex_id: string;
  price_usd: number | null;
  price_native: number | null;
  liquidity_usd: number | null;
  fdv: number | null;
  market_cap: number | null;
  volume_m5: number | null;
  volume_h1: number | null;
  volume_h6: number | null;
  volume_h24: number | null;
  buys_m5: number | null;
  sells_m5: number | null;
  buys_h1: number | null;
  sells_h1: number | null;
  buys_h6: number | null;
  sells_h6: number | null;
  buys_h24: number | null;
  sells_h24: number | null;
  price_change_m5: number | null;
  price_change_h1: number | null;
  price_change_h6: number | null;
  price_change_h24: number | null;
  raw_json?: string | null;
  fetched_at?: number;
}

export interface ApiMarketDataResponse {
  asset: {
    symbol: string;
    underlying_ticker: string;
    company_name: string;
    is_public_equity: number;
    asset_address: string | null;
    pool_address: string | null;
    chainlink_feed: string | null;
    asset_decimals: number;
    brokex_registered: number;
    brokex_active: number;
    brokex_long_enabled: number;
    brokex_short_enabled: number;
    cik: string | null;
    metadata_json?: string | null;
    updated_at: number;
  };
  note: string;
  sources: {
    aerodromeOnChain: ApiAerodromeSnapshot | null;
    yahoo:
      | {
          available?: boolean;
          reason?: string;
          quote?: ApiYahooQuoteRow | null;
          fundamentals?: {
            ticker: string;
            market_cap: number | null;
            enterprise_value: number | null;
            trailing_pe: number | null;
            forward_pe: number | null;
            eps_trailing: number | null;
            eps_forward: number | null;
            revenue_ttm: number | null;
            profit_margins: number | null;
            dividend_yield: number | null;
            earnings_json?: string | null;
            dividends_json?: string | null;
            splits_json?: string | null;
            raw_json?: string | null;
            fetched_at?: number;
          } | null;
          ohlcv5m?: ApiYahooOhlcvRow[];
          ohlcv1d?: ApiYahooOhlcvRow[];
        }
      | null;
    geckoTerminal: {
      pool: ApiGeckoPoolRow | null;
      ohlcv15m: ApiGeckoOhlcvRow[];
      ohlcv1h: ApiGeckoOhlcvRow[];
    } | null;
    dexScreener: ApiDexScreenerRow | null;
  };
}

export interface ApiConfigResponse {
  safeConfig: {
    chainId: number;
    deploymentBlock: number;
    vaultConfigured: boolean;
    featureFlags: {
      longEnabled: boolean;
      shortEnabled: boolean;
      aaveEnabled: boolean;
    };
  };
  discoveredProtocol: {
    chainId: number;
    deploymentBlock: number;
    contracts: Record<string, string>;
    protocolState?: {
      opensPaused?: boolean;
      globalAaveEnabled?: boolean;
      feeConfig?: {
        longOpenFeeBps: number;
        longCloseFeeBps: number;
        longOpenBrokexShareBps: number;
        longCloseBrokexShareBps: number;
        shortOpenFeeBps: number;
        shortCloseFeeBps: number;
      };
      longRateConfig?: {
        minAprBps: number;
        optimalAprBps: number;
        maxAprBps: number;
        optimalUtilizationBps: number;
      };
    };
  };
}

export interface ApiTradingOverview {
  chainId: number;
  longEnabled: boolean;
  shortEnabled: boolean;
  openLongPositionsCount: number;
  activeOrdersCount: number;
  recentLiquidationsCount: number;
  markets: {
    symbol: string;
    assetAddress: string;
    active: boolean;
    longEnabled: boolean;
    shortEnabled: boolean;
    riskPrice18: string;
    totalLongShares: string;
    totalBorrowedShares: string;
    freePhysicalShares: string;
  }[];
}

export interface ApiVaultOverview {
  configured: boolean;
  chainId: number;
  blockNumber: number;
  timestamp: number;
  totalNavUsdc: string;
  totalNavFormatted: string;
  lpSupplyShares: string;
  lpSupplyFormatted: string;
  lpPrice18: string;
  lpPriceFormatted: string;
  idleUsdc: string;
  aaveSuppliedUsdc: string;
  aaveStatus: "DISABLED" | "ENABLED";
  outstandingLongDebtUsdc: string;
  availableLiquidityUsdc: string;
  fifoReservedUsdc: string;
  totalUnclaimedUsdc: string;
  utilizationBps: number;
  longAprBps: number;
  longDebtIndexRay: string;
  brokexAccruedRevenueUsdc: string;
}

export interface ApiVaultBalanceSheet {
  accountingModel: string;
  navSource: string;
  assets: {
    idleUsdc: string;
    aaveSuppliedUsdc: string;
    aaveStatus: string;
    longReceivablesUsdc: string;
    totalNavUsdc: string;
  };
  obligationsAndReserves: {
    fifoReservedUsdc: string;
    unclaimedFallbackUsdc: string;
    availableForNewLongsUsdc: string;
  };
  isolatedProtocolRevenue: {
    brokexAccruedLongFeesUsdc: string;
    excludedFromLpNav: boolean;
  };
}

export interface ApiVaultAssetsResponse {
  registeredAssets: {
    address: string;
    symbol: string;
    name: string;
    assetDecimals: number;
    pool: string;
    chainlinkFeed: string;
    chainlinkMaxAge: number;
    twapWindowSeconds: number;
    maxDeviationBps: number;
    minLeverageBps: number;
    maxLongLeverageBps: number;
    maxShortLeverageBps: number;
    longMaxLtvBps: number;
    longLiqLtvBps: number;
    shortLiqMarginBps: number;
    shortAprBps: number;
    maxShortBorrowBps: number;
    maxLiquidationSlippageBps: number;
    feedDecimals: number;
    usdcIsToken0: boolean;
    active: boolean;
    shortEnabled: boolean;
    poolToken0: string;
    poolToken1: string;
    poolTickSpacing: number;
    poolFee: number;
  }[];
  shortEnabled: boolean;
  aaveEnabled: boolean;
}

export interface ApiVaultHistoryResponse {
  range: string;
  interval: string;
  metrics: {
    id: number;
    chain_id: number;
    bucket_ts: number;
    interval_label: string;
    total_assets_usdc: string;
    total_supply_shares: string;
    available_liquidity_usdc: string;
    outstanding_long_debt_usdc: string;
    utilization_bps: number;
    long_apr_bps: number;
    cumulative_lp_fees_usdc: string;
    cumulative_brokex_fees_usdc: string;
  }[];
  lpPriceHistory: {
    id: number;
    chain_id: number;
    block_number: number;
    timestamp: number;
    lp_price_18: string;
    total_assets_usdc: string;
    total_supply_shares: string;
  }[];
}

export interface ApiVaultPerformance {
  lpPrice18: string;
  lpPriceFormatted: string;
  currentLongAprBps: number;
  utilizationBps: number;
  returnSinceInceptionPct: number;
  aaveYieldStatus: "DISABLED" | "ENABLED";
}

export interface ApiVaultConfig {
  contracts: Record<string, string>;
  lpToken: { name: string; symbol: string; decimals: number };
  usdc: { name: string; symbol: string; decimals: number };
  featureFlags: {
    longEnabled: boolean;
    shortEnabled: boolean;
    aaveEnabled: boolean;
  };
}

export interface ApiVaultHolder {
  chain_id: number;
  address: string;
  balance_shares: string;
  last_transfer_block?: number;
  updated_at?: number;
}

export interface ApiVaultOperation {
  id?: number;
  tx_hash: string;
  log_index?: number;
  block_number?: number;
  block_timestamp?: number;
  operation_type: string;
  actor?: string;
  owner?: string;
  receiver?: string;
  assets_usdc?: string;
  shares?: string;
}

export interface ApiFifoOverview {
  authority: string;
  strictFifo: boolean;
  queueHead: string;
  queueTail: string;
  totalQueuedShares: string;
  queuedWithdrawalAssetsUsdc: string;
  totalUnclaimedUsdc: string;
  stats: {
    total_requests: number;
    pending_count: number | null;
    partially_filled_count: number | null;
    completed_count: number | null;
  };
}

export interface ApiFifoQueueItem {
  request_id: number | string;
  owner: string;
  requested_shares: string;
  shares_remaining: string;
  assets_paid_usdc: string;
  status: string;
  requested_at?: number;
  queue_position?: number;
  remaining_amount_usdc?: string;
  tx_hash?: string;
}

export interface ApiNewsArticle {
  id: string;
  title: string;
  summary: string | null;
  source_name?: string | null;
  published_at: number | string;
  url?: string | null;
  ticker?: string | null;
  importance?: number | null;
}
