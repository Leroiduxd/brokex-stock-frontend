"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAccount, useReadContracts } from "wagmi";
import { erc20Abi, formatUnits } from "viem";
import { base } from "wagmi/chains";
import {
  BASE_USDC_ADDRESS,
  STOCK_REGISTRY,
  type SupportedTicker,
} from "../config/assets";
import { BROKEX_CONTRACTS } from "../config/brokexContracts";
import {
  brokexGet,
  fromUnits,
  type ApiAssetItem,
  type ApiMarketDataResponse,
  type ApiNewsArticle,
} from "../lib/brokexApi";

export type ChartTimeframe = "5m" | "15m" | "1H" | "4H" | "1D";

export interface DexScreenerPairData {
  pairAddress: string;
  dexId: string;
  url: string;
  priceUsd: number | null;
  liquidityUsd: number | null;
  liquidityBase: number | null;
  liquidityQuote: number | null;
  fdv: number | null;
  marketCap: number | null;
  volume: {
    m5: number | null;
    h1: number | null;
    h6: number | null;
    h24: number | null;
  };
  priceChange: {
    m5: number | null;
    h1: number | null;
    h6: number | null;
    h24: number | null;
  };
  txns: {
    m5: { buys: number; sells: number } | null;
    h1: { buys: number; sells: number } | null;
    h6: { buys: number; sells: number } | null;
    h24: { buys: number; sells: number } | null;
  };
}

export interface GeckoCandle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ChainlinkOracleResponse {
  ticker: SupportedTicker;
  chain: string;
  primary: {
    feedAddress: string;
    description: string;
    decimals: number;
    price: number;
    updatedAt: string;
    updatedAtUnix: number;
    ageSeconds: number;
    isFresh: boolean;
  } | null;
  riskPrice: number | null;
  twapPrice: number | null;
  spotPrice: number | null;
  feed24x7: null;
  fetchedAt: string;
}

export interface YahooStockResponse {
  ticker: SupportedTicker;
  fetchedAt: string;
  quote: {
    regularMarketPrice: number | null;
    regularMarketChange: number | null;
    regularMarketChangePercent: number | null;
    regularMarketOpen: number | null;
    regularMarketDayLow: number | null;
    regularMarketDayHigh: number | null;
    regularMarketVolume: number | null;
    fiftyTwoWeekLow: number | null;
    fiftyTwoWeekHigh: number | null;
    marketCap: number | null;
    sharesOutstanding: number | null;
    trailingPE: number | null;
    forwardPE: number | null;
    epsTrailingTwelveMonths: number | null;
    dividendYield: number | null;
    dividendRate: number | null;
  };
  profile: {
    longName: string;
    sector: string | null;
    industry: string | null;
    ceo: string | null;
    fullTimeEmployees: number | null;
    country: string | null;
    exchange: string;
    website: string | null;
    description: string | null;
  };
  consensus: {
    recommendationKey: string | null;
    targetMeanPrice: number | null;
    targetLowPrice: number | null;
    targetHighPrice: number | null;
    numberOfAnalystOpinions: number | null;
    strongBuy: number | null;
    buy: number | null;
    hold: number | null;
    sell: number | null;
    strongSell: number | null;
  };
  earningsHistory: {
    quarter: string | null;
    epsEstimate: number | null;
    epsActual: number | null;
    surprisePercent: number | null;
  }[];
  news: {
    title: string | null;
    publisher: string | null;
    link: string | null;
    providerPublishTime: string | null;
  }[];
}

export interface BackendFinancialPeriod {
  endDate: string | null;
  totalRevenue: number | null;
  grossProfit: number | null;
  operatingIncome: number | null;
  netIncome: number | null;
  ebitda: number | null;
  totalCash: number | null;
  totalDebt: number | null;
  operatingCashflow: number | null;
  freeCashflow: number | null;
}

export interface BackendFinancialsData {
  ticker: string;
  currency: string | null;
  annual: BackendFinancialPeriod[];
  quarterly: BackendFinancialPeriod[];
}

export interface BackendStatisticsData {
  ticker: string;
  marketCap: number | null;
  enterpriseValue: number | null;
  sharesOutstanding: number | null;
  floatShares: number | null;
  trailingPE: number | null;
  forwardPE: number | null;
  pegRatio: number | null;
  priceToBook: number | null;
  priceToSales: number | null;
  epsTrailingTwelveMonths: number | null;
  epsForward: number | null;
  dividendYield: number | null;
  dividendRate: number | null;
  beta: number | null;
  profitMargins: number | null;
  operatingMargins: number | null;
  returnOnEquity: number | null;
}

export interface BackendEarningsData {
  ticker: string;
  history: {
    quarter: string | null;
    epsEstimate: number | null;
    epsActual: number | null;
    surprisePercent: number | null;
  }[];
  nextEarningsDate: string | null;
}

export interface BackendSecFilingsData {
  ticker: string;
  cik: string;
  entityName: string | null;
  sicDescription: string | null;
  filings: {
    form: string;
    filingDate: string;
    reportDate: string | null;
    accessionNumber: string;
    primaryDocument: string | null;
    primaryDocDescription: string | null;
    documentUrl: string | null;
  }[];
}

export interface BackendAnalystsData {
  ticker: string;
  recommendationKey: string | null;
  targetMeanPrice: number | null;
  targetLowPrice: number | null;
  targetHighPrice: number | null;
  numberOfAnalystOpinions: number | null;
  breakdown: {
    strongBuy: number | null;
    buy: number | null;
    hold: number | null;
    sell: number | null;
    strongSell: number | null;
  };
}

export interface BackendHoldersData {
  ticker: string;
  insidersPercentHeld: number | null;
  institutionsPercentHeld: number | null;
  institutionsFloatPercentHeld: number | null;
  institutionsCount: number | null;
  topInstitutions: {
    organization: string | null;
    pctHeld: number | null;
    shares: number | null;
    value: number | null;
    reportDate: string | null;
  }[];
}

export interface BackendInsidersData {
  ticker: string;
  transactions: {
    filerName: string | null;
    filerRelation: string | null;
    transactionText: string | null;
    shares: number | null;
    value: number | null;
    startDate: string | null;
  }[];
}

export interface BackendHistoricalData {
  ticker: string;
  range: string;
  candles: {
    date: string;
    open: number | null;
    high: number | null;
    low: number | null;
    close: number | null;
    volume: number | null;
  }[];
}

function safeJsonParse<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function useBrokexAssets() {
  return useQuery<ApiAssetItem[]>({
    queryKey: ["brokex-assets"],
    queryFn: () => brokexGet<ApiAssetItem[]>("/api/v1/assets"),
    refetchInterval: 20_000,
    staleTime: 10_000,
  });
}

export function useBrokexMarketData(ticker: SupportedTicker) {
  const tokenSymbol = STOCK_REGISTRY[ticker].tokenSymbol;
  return useQuery<ApiMarketDataResponse>({
    queryKey: ["brokex-market-data", tokenSymbol],
    queryFn: () =>
      brokexGet<ApiMarketDataResponse>(`/api/v1/market-data/${tokenSymbol}`),
    refetchInterval: 15_000,
    staleTime: 10_000,
  });
}

export function useDexScreenerPool(tickerOrEmpty: SupportedTicker | "") {
  const ticker = tickerOrEmpty || "NVDA";
  const md = useBrokexMarketData(ticker);

  const data: DexScreenerPairData | undefined = useMemo(() => {
    if (!tickerOrEmpty) return undefined;
    const d = md.data?.sources?.dexScreener;
    const aero = md.data?.sources?.aerodromeOnChain;
    if (!d && !aero) return undefined;

    const aeroSpot = fromUnits(aero?.spot_price_18, 18);
    return {
      pairAddress: d?.pair_address ?? md.data?.asset?.pool_address ?? "",
      dexId: d?.dex_id ?? "aerodrome",
      url: `https://dexscreener.com/base/${d?.pair_address ?? md.data?.asset?.pool_address ?? ""}`,
      priceUsd: d?.price_usd ?? aeroSpot,
      liquidityUsd: d?.liquidity_usd ?? null,
      liquidityBase: null,
      liquidityQuote: null,
      fdv: d?.fdv ?? null,
      marketCap: d?.market_cap ?? null,
      volume: {
        m5: d?.volume_m5 ?? null,
        h1: d?.volume_h1 ?? null,
        h6: d?.volume_h6 ?? null,
        h24: d?.volume_h24 ?? null,
      },
      priceChange: {
        m5: d?.price_change_m5 ?? null,
        h1: d?.price_change_h1 ?? null,
        h6: d?.price_change_h6 ?? null,
        h24: d?.price_change_h24 ?? null,
      },
      txns: {
        m5:
          d?.buys_m5 != null && d?.sells_m5 != null
            ? { buys: d.buys_m5, sells: d.sells_m5 }
            : null,
        h1:
          d?.buys_h1 != null && d?.sells_h1 != null
            ? { buys: d.buys_h1, sells: d.sells_h1 }
            : null,
        h6:
          d?.buys_h6 != null && d?.sells_h6 != null
            ? { buys: d.buys_h6, sells: d.sells_h6 }
            : null,
        h24:
          d?.buys_h24 != null && d?.sells_h24 != null
            ? { buys: d.buys_h24, sells: d.sells_h24 }
            : null,
      },
    };
  }, [md.data, tickerOrEmpty]);

  return {
    data,
    isLoading: tickerOrEmpty ? md.isLoading : false,
    isError: tickerOrEmpty ? md.isError : false,
  };
}

function normalizeCandles(
  rows: { time: number; open: number | null; high: number | null; low: number | null; close: number | null; volume: number | null }[]
): GeckoCandle[] {
  const seen = new Set<number>();
  return rows
    .filter(
      (r): r is GeckoCandle =>
        r.open != null && r.high != null && r.low != null && r.close != null
    )
    .map((r) => ({
      time: Number(r.time),
      open: Number(r.open),
      high: Number(r.high),
      low: Number(r.low),
      close: Number(r.close),
      volume: Number(r.volume ?? 0),
    }))
    .sort((a, b) => a.time - b.time)
    .filter((c) => {
      if (seen.has(c.time)) return false;
      seen.add(c.time);
      return true;
    });
}

function aggregate4hFrom1h(candles1h: GeckoCandle[]): GeckoCandle[] {
  if (candles1h.length === 0) return [];
  const buckets = new Map<number, GeckoCandle[]>();
  for (const c of candles1h) {
    const bucket = Math.floor(c.time / 14400) * 14400;
    const arr = buckets.get(bucket);
    if (arr) arr.push(c);
    else buckets.set(bucket, [c]);
  }
  return Array.from(buckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([bucket, list]) => ({
      time: bucket,
      open: list[0].open,
      high: Math.max(...list.map((x) => x.high)),
      low: Math.min(...list.map((x) => x.low)),
      close: list[list.length - 1].close,
      volume: list.reduce((s, x) => s + x.volume, 0),
    }));
}

export function useGeckoOhlcv(
  ticker: SupportedTicker,
  timeframe: ChartTimeframe,
  chartType: "area" | "candles" = "candles"
) {
  const md = useBrokexMarketData(ticker);

  const data: GeckoCandle[] | undefined = useMemo(() => {
    if (!md.data) return undefined;
    const gt = md.data.sources?.geckoTerminal;
    const yh = md.data.sources?.yahoo;

    const gt15m = normalizeCandles(
      (gt?.ohlcv15m ?? []).map((r) => ({
        time: r.candle_ts,
        open: r.open,
        high: r.high,
        low: r.low,
        close: r.close,
        volume: r.volume_usd,
      }))
    );
    const gt1h = normalizeCandles(
      (gt?.ohlcv1h ?? []).map((r) => ({
        time: r.candle_ts,
        open: r.open,
        high: r.high,
        low: r.low,
        close: r.close,
        volume: r.volume_usd,
      }))
    );
    const yh5m = normalizeCandles(
      (yh?.ohlcv5m ?? []).map((r) => ({
        time: r.candle_ts,
        open: r.open,
        high: r.high,
        low: r.low,
        close: r.close,
        volume: r.volume,
      }))
    );
    const yh1d = normalizeCandles(
      (yh?.ohlcv1d ?? []).map((r) => ({
        time: r.candle_ts,
        open: r.open,
        high: r.high,
        low: r.low,
        close: r.close,
        volume: r.volume,
      }))
    );

    switch (timeframe) {
      case "5m":
        return yh5m.length > 0 ? yh5m : gt15m;
      case "15m":
        return gt15m.length > 0 ? gt15m : yh5m;
      case "1H":
        return gt1h.length > 0 ? gt1h : yh5m;
      case "4H":
        return gt1h.length > 0 ? aggregate4hFrom1h(gt1h) : yh1d;
      case "1D": {
        if (chartType === "area") {
          const intraday =
            gt15m.length > 0 ? gt15m : yh5m.length > 0 ? yh5m : gt1h;
          if (intraday.length > 0) {
            const latestTs = intraday[intraday.length - 1].time;
            const oneDayAgo = latestTs - 86_400;
            const daySlice = intraday.filter((c) => c.time >= oneDayAgo);
            return daySlice.length >= 6 ? daySlice : intraday.slice(-96);
          }
        }
        return yh1d.length > 0 ? yh1d : gt1h;
      }
    }
  }, [md.data, timeframe, chartType]);

  return {
    data,
    isLoading: md.isLoading,
    isError: md.isError,
  };
}

export function useChainlinkOracle(ticker: SupportedTicker) {
  const md = useBrokexMarketData(ticker);

  const data: ChainlinkOracleResponse | undefined = useMemo(() => {
    const aero = md.data?.sources?.aerodromeOnChain;
    if (!aero) return undefined;
    const clPrice = fromUnits(aero.chainlink_price_18, 18);
    const riskPrice = fromUnits(aero.risk_price_18, 18);
    const twapPrice = fromUnits(aero.twap_price_18, 18);
    const spotPrice = fromUnits(aero.spot_price_18, 18);
    const updatedAtUnix = aero.chainlink_updated_at ?? aero.timestamp;
    const nowSec = Math.floor(Date.now() / 1000);
    const ageSeconds = Math.max(0, nowSec - updatedAtUnix);

    return {
      ticker,
      chain: "Base",
      primary:
        clPrice != null
          ? {
              feedAddress: md.data?.asset?.chainlink_feed ?? "",
              description: `${ticker} / USD Chainlink`,
              decimals: 8,
              price: clPrice,
              updatedAt: new Date(updatedAtUnix * 1000).toISOString(),
              updatedAtUnix,
              ageSeconds,
              isFresh: ageSeconds <= 86_400,
            }
          : null,
      riskPrice,
      twapPrice,
      spotPrice,
      feed24x7: null,
      fetchedAt: new Date((aero.timestamp ?? nowSec) * 1000).toISOString(),
    };
  }, [md.data, ticker]);

  return {
    data,
    isLoading: md.isLoading,
    isError: md.isError,
  };
}

export function useYahooStock(ticker: SupportedTicker) {
  const md = useBrokexMarketData(ticker);
  const newsQuery = useQuery<ApiNewsArticle[]>({
    queryKey: ["brokex-news-company", ticker],
    queryFn: () => brokexGet<ApiNewsArticle[]>(`/api/v1/news/company/${ticker}?limit=10`),
    staleTime: 60_000,
  });

  const data: YahooStockResponse | undefined = useMemo(() => {
    const src = md.data;
    if (!src) return undefined;
    const y = src.sources?.yahoo;
    const q = y?.quote;
    const qRaw = safeJsonParse<Record<string, unknown>>(q?.raw_json);
    const f = y?.fundamentals;
    const fRaw = safeJsonParse<{
      summaryDetail?: Record<string, number | string | null>;
      defaultKeyStatistics?: Record<string, number | string | null>;
      financialData?: Record<string, number | string | null>;
      earnings?: {
        earningsChart?: {
          quarterly?: {
            date?: string;
            actual?: number;
            estimate?: number;
            surprisePct?: string | number;
          }[];
        };
      };
    }>(f?.raw_json);

    const earningsQuarterly = fRaw?.earnings?.earningsChart?.quarterly ?? [];

    return {
      ticker,
      fetchedAt: new Date((f?.fetched_at ?? q?.fetched_at ?? Date.now() / 1000) * 1000).toISOString(),
      quote: {
        regularMarketPrice: q?.price ?? null,
        regularMarketChange: q?.change_abs ?? null,
        regularMarketChangePercent: q?.change_pct ?? null,
        regularMarketOpen: q?.open_price ?? null,
        regularMarketDayLow: q?.day_low ?? null,
        regularMarketDayHigh: q?.day_high ?? null,
        regularMarketVolume: q?.volume ?? null,
        fiftyTwoWeekLow: q?.fifty_two_week_low ?? null,
        fiftyTwoWeekHigh: q?.fifty_two_week_high ?? null,
        marketCap: q?.market_cap ?? f?.market_cap ?? null,
        sharesOutstanding:
          typeof qRaw?.sharesOutstanding === "number"
            ? qRaw.sharesOutstanding
            : typeof fRaw?.defaultKeyStatistics?.sharesOutstanding === "number"
            ? fRaw.defaultKeyStatistics.sharesOutstanding
            : null,
        trailingPE: f?.trailing_pe ?? (typeof qRaw?.trailingPE === "number" ? qRaw.trailingPE : null),
        forwardPE: f?.forward_pe ?? (typeof qRaw?.forwardPE === "number" ? qRaw.forwardPE : null),
        epsTrailingTwelveMonths:
          f?.eps_trailing ??
          (typeof qRaw?.epsTrailingTwelveMonths === "number" ? qRaw.epsTrailingTwelveMonths : null),
        dividendYield: f?.dividend_yield ?? null,
        dividendRate:
          typeof qRaw?.dividendRate === "number"
            ? qRaw.dividendRate
            : typeof fRaw?.summaryDetail?.dividendRate === "number"
            ? fRaw.summaryDetail.dividendRate
            : null,
      },
      profile: {
        longName: src.asset.company_name ?? STOCK_REGISTRY[ticker].companyName,
        sector: null,
        industry: null,
        ceo: null,
        fullTimeEmployees: null,
        country: null,
        exchange:
          typeof qRaw?.fullExchangeName === "string"
            ? qRaw.fullExchangeName
            : STOCK_REGISTRY[ticker].exchange,
        website: null,
        description: null,
      },
      consensus: {
        recommendationKey:
          typeof fRaw?.financialData?.recommendationKey === "string"
            ? fRaw.financialData.recommendationKey
            : null,
        targetMeanPrice:
          typeof fRaw?.financialData?.targetMeanPrice === "number"
            ? fRaw.financialData.targetMeanPrice
            : null,
        targetLowPrice:
          typeof fRaw?.financialData?.targetLowPrice === "number"
            ? fRaw.financialData.targetLowPrice
            : null,
        targetHighPrice:
          typeof fRaw?.financialData?.targetHighPrice === "number"
            ? fRaw.financialData.targetHighPrice
            : null,
        numberOfAnalystOpinions:
          typeof fRaw?.financialData?.numberOfAnalystOpinions === "number"
            ? fRaw.financialData.numberOfAnalystOpinions
            : null,
        strongBuy: null,
        buy: null,
        hold: null,
        sell: null,
        strongSell: null,
      },
      earningsHistory: earningsQuarterly.map((e) => ({
        quarter: e.date ?? null,
        epsEstimate: typeof e.estimate === "number" ? e.estimate : null,
        epsActual: typeof e.actual === "number" ? e.actual : null,
        surprisePercent: e.surprisePct != null ? Number(e.surprisePct) / 100 : null,
      })),
      news: (newsQuery.data ?? []).map((n) => ({
        title: n.title ?? null,
        publisher: n.source_name ?? "Brokex News",
        link: n.url ?? null,
        providerPublishTime: n.published_at ? String(n.published_at) : null,
      })),
    };
  }, [md.data, newsQuery.data, ticker]);

  return {
    data,
    isLoading: md.isLoading,
    isError: md.isError,
  };
}

export function useOnChainBalances(tokenAddress: `0x${string}` | null) {
  const { address, isConnected } = useAccount();

  const tokenMeta = useReadContracts({
    contracts: tokenAddress
      ? [
          {
            address: tokenAddress,
            abi: erc20Abi,
            functionName: "decimals",
            chainId: base.id,
          },
          {
            address: tokenAddress,
            abi: erc20Abi,
            functionName: "totalSupply",
            chainId: base.id,
          },
        ]
      : [],
    query: {
      enabled: Boolean(tokenAddress),
      refetchInterval: 60_000,
    },
  });

  const walletBalances = useReadContracts({
    contracts: [
      {
        address: BASE_USDC_ADDRESS,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [address ?? BASE_USDC_ADDRESS],
        chainId: base.id,
      },
      {
        address: BROKEX_CONTRACTS.lpToken,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [address ?? BASE_USDC_ADDRESS],
        chainId: base.id,
      },
      {
        address: BASE_USDC_ADDRESS,
        abi: erc20Abi,
        functionName: "allowance",
        args: [address ?? BASE_USDC_ADDRESS, BROKEX_CONTRACTS.router],
        chainId: base.id,
      },
      {
        address: BASE_USDC_ADDRESS,
        abi: erc20Abi,
        functionName: "allowance",
        args: [address ?? BASE_USDC_ADDRESS, BROKEX_CONTRACTS.vault],
        chainId: base.id,
      },
    ],
    query: {
      enabled: Boolean(isConnected && address),
      refetchInterval: 15_000,
    },
  });

  const tokenWalletBal = useReadContracts({
    contracts: tokenAddress
      ? [
          {
            address: tokenAddress,
            abi: erc20Abi,
            functionName: "balanceOf",
            args: [address ?? BASE_USDC_ADDRESS],
            chainId: base.id,
          },
        ]
      : [],
    query: {
      enabled: Boolean(isConnected && address && tokenAddress),
      refetchInterval: 15_000,
    },
  });

  const decimals =
    tokenMeta.data?.[0]?.result != null ? Number(tokenMeta.data[0].result) : 8;
  const rawTotalSupply = tokenMeta.data?.[1]?.result;
  const totalSupply =
    rawTotalSupply != null && tokenAddress
      ? Number(formatUnits(rawTotalSupply, decimals))
      : null;

  const rawUsdc = isConnected ? walletBalances.data?.[0]?.result : undefined;
  const usdcBalance = rawUsdc != null ? Number(formatUnits(rawUsdc, 6)) : null;

  const rawLp = isConnected ? walletBalances.data?.[1]?.result : undefined;
  const lpBalance = rawLp != null ? Number(formatUnits(rawLp, 9)) : null;

  const rawRouterAllow = isConnected ? walletBalances.data?.[2]?.result : undefined;
  const routerAllowance =
    rawRouterAllow != null ? Number(formatUnits(rawRouterAllow, 6)) : 0;

  const rawVaultAllow = isConnected ? walletBalances.data?.[3]?.result : undefined;
  const vaultAllowance =
    rawVaultAllow != null ? Number(formatUnits(rawVaultAllow, 6)) : 0;

  const rawTokenBal =
    isConnected && tokenAddress ? tokenWalletBal.data?.[0]?.result : undefined;
  const tokenBalance =
    rawTokenBal != null ? Number(formatUnits(rawTokenBal, decimals)) : null;

  return {
    address,
    isConnected,
    decimals,
    totalSupply,
    usdcBalance,
    lpBalance,
    routerAllowance,
    vaultAllowance,
    tokenBalance,
    isLoading: tokenMeta.isLoading || walletBalances.isLoading,
    isError: tokenMeta.isError || walletBalances.isError,
    refetch: () => {
      tokenMeta.refetch();
      walletBalances.refetch();
    },
  };
}

export function useStockFinancials(ticker: SupportedTicker, _enabled = true) {
  const md = useBrokexMarketData(ticker);

  const data: BackendFinancialsData | undefined = useMemo(() => {
    const f = md.data?.sources?.yahoo?.fundamentals;
    if (!f) return undefined;
    const earningsParsed = safeJsonParse<{
      financialsChart?: {
        yearly?: { date: number; revenue: number; earnings: number }[];
        quarterly?: { date: string; revenue: number; earnings: number }[];
      };
    }>(f.earnings_json);

    const raw = safeJsonParse<{
      financialData?: Record<string, number | null>;
    }>(f.raw_json);
    const fd = raw?.financialData;

    const annual: BackendFinancialPeriod[] = (
      earningsParsed?.financialsChart?.yearly ?? []
    ).map((y) => ({
      endDate: String(y.date),
      totalRevenue: typeof y.revenue === "number" ? y.revenue : null,
      grossProfit: null,
      operatingIncome: null,
      netIncome: typeof y.earnings === "number" ? y.earnings : null,
      ebitda: null,
      totalCash: null,
      totalDebt: null,
      operatingCashflow: null,
      freeCashflow: null,
    }));

    const quarterly: BackendFinancialPeriod[] = (
      earningsParsed?.financialsChart?.quarterly ?? []
    ).map((q) => ({
      endDate: q.date,
      totalRevenue: typeof q.revenue === "number" ? q.revenue : null,
      grossProfit: null,
      operatingIncome: null,
      netIncome: typeof q.earnings === "number" ? q.earnings : null,
      ebitda: null,
      totalCash: null,
      totalDebt: null,
      operatingCashflow: null,
      freeCashflow: null,
    }));

    // Attach latest TTM totals cleanly to most recent entry if available
    if (quarterly.length > 0 && fd) {
      const last = quarterly[quarterly.length - 1];
      last.grossProfit = typeof fd.grossProfits === "number" ? fd.grossProfits : null;
      last.ebitda = typeof fd.ebitda === "number" ? fd.ebitda : null;
      last.totalCash = typeof fd.totalCash === "number" ? fd.totalCash : null;
      last.totalDebt = typeof fd.totalDebt === "number" ? fd.totalDebt : null;
      last.operatingCashflow =
        typeof fd.operatingCashflow === "number" ? fd.operatingCashflow : null;
      last.freeCashflow =
        typeof fd.freeCashflow === "number" ? fd.freeCashflow : null;
    }

    return {
      ticker,
      currency: "USD",
      annual,
      quarterly,
    };
  }, [md.data, ticker]);

  return { data, isLoading: md.isLoading, isError: md.isError };
}

export function useStockStatistics(ticker: SupportedTicker, _enabled = true) {
  const md = useBrokexMarketData(ticker);

  const data: BackendStatisticsData | undefined = useMemo(() => {
    const f = md.data?.sources?.yahoo?.fundamentals;
    if (!f) return undefined;
    const raw = safeJsonParse<{
      summaryDetail?: Record<string, number | null>;
      defaultKeyStatistics?: Record<string, number | null>;
      financialData?: Record<string, number | null>;
    }>(f.raw_json);
    const sd = raw?.summaryDetail;
    const ks = raw?.defaultKeyStatistics;
    const fd = raw?.financialData;

    return {
      ticker,
      marketCap: f.market_cap ?? null,
      enterpriseValue: f.enterprise_value ?? null,
      sharesOutstanding:
        typeof ks?.sharesOutstanding === "number" ? ks.sharesOutstanding : null,
      floatShares: typeof ks?.floatShares === "number" ? ks.floatShares : null,
      trailingPE: f.trailing_pe ?? null,
      forwardPE: f.forward_pe ?? null,
      pegRatio: typeof ks?.pegRatio === "number" ? ks.pegRatio : null,
      priceToBook: typeof ks?.priceToBook === "number" ? ks.priceToBook : null,
      priceToSales:
        typeof sd?.priceToSalesTrailing12Months === "number"
          ? sd.priceToSalesTrailing12Months
          : null,
      epsTrailingTwelveMonths: f.eps_trailing ?? null,
      epsForward: f.eps_forward ?? null,
      dividendYield: f.dividend_yield != null ? f.dividend_yield / 100 : null,
      dividendRate: typeof sd?.dividendRate === "number" ? sd.dividendRate : null,
      beta: typeof ks?.beta === "number" ? ks.beta : typeof sd?.beta === "number" ? sd.beta : null,
      profitMargins: f.profit_margins ?? null,
      operatingMargins:
        typeof fd?.operatingMargins === "number" ? fd.operatingMargins : null,
      returnOnEquity:
        typeof fd?.returnOnEquity === "number" ? fd.returnOnEquity : null,
    };
  }, [md.data, ticker]);

  return { data, isLoading: md.isLoading, isError: md.isError };
}

export function useStockEarnings(ticker: SupportedTicker, _enabled = true) {
  const md = useBrokexMarketData(ticker);

  const data: BackendEarningsData | undefined = useMemo(() => {
    const f = md.data?.sources?.yahoo?.fundamentals;
    if (!f) return undefined;
    const parsed = safeJsonParse<{
      earningsChart?: {
        quarterly?: {
          date?: string;
          actual?: number;
          estimate?: number;
          surprisePct?: string | number;
        }[];
        earningsDate?: string[];
      };
    }>(f.earnings_json);

    return {
      ticker,
      history: (parsed?.earningsChart?.quarterly ?? []).map((e) => ({
        quarter: e.date ?? null,
        epsEstimate: typeof e.estimate === "number" ? e.estimate : null,
        epsActual: typeof e.actual === "number" ? e.actual : null,
        surprisePercent: e.surprisePct != null ? Number(e.surprisePct) / 100 : null,
      })),
      nextEarningsDate: parsed?.earningsChart?.earningsDate?.[0] ?? null,
    };
  }, [md.data, ticker]);

  return { data, isLoading: md.isLoading, isError: md.isError };
}

export function useStockSecFilings(ticker: SupportedTicker, _enabled = true) {
  const md = useBrokexMarketData(ticker);

  const data: BackendSecFilingsData | undefined = useMemo(() => {
    if (!md.data) return undefined;
    // Note: Brokex V1 API exposes `asset.cik` on market-data, but has no dedicated SEC filings endpoint.
    return {
      ticker,
      cik: md.data.asset.cik ?? "",
      entityName: md.data.asset.company_name ?? null,
      sicDescription: null,
      filings: [],
    };
  }, [md.data, ticker]);

  return { data, isLoading: md.isLoading, isError: md.isError };
}

export function useStockAnalysts(ticker: SupportedTicker, _enabled = true) {
  const md = useBrokexMarketData(ticker);

  const data: BackendAnalystsData | undefined = useMemo(() => {
    const f = md.data?.sources?.yahoo?.fundamentals;
    if (!f) return undefined;
    const raw = safeJsonParse<{
      financialData?: Record<string, number | string | null>;
    }>(f.raw_json);
    const fd = raw?.financialData;

    return {
      ticker,
      recommendationKey:
        typeof fd?.recommendationKey === "string" ? fd.recommendationKey : null,
      targetMeanPrice:
        typeof fd?.targetMeanPrice === "number" ? fd.targetMeanPrice : null,
      targetLowPrice:
        typeof fd?.targetLowPrice === "number" ? fd.targetLowPrice : null,
      targetHighPrice:
        typeof fd?.targetHighPrice === "number" ? fd.targetHighPrice : null,
      numberOfAnalystOpinions:
        typeof fd?.numberOfAnalystOpinions === "number"
          ? fd.numberOfAnalystOpinions
          : null,
      breakdown: {
        strongBuy: null,
        buy: null,
        hold: null,
        sell: null,
        strongSell: null,
      },
    };
  }, [md.data, ticker]);

  return { data, isLoading: md.isLoading, isError: md.isError };
}

export function useStockHolders(ticker: SupportedTicker, _enabled = true) {
  const md = useBrokexMarketData(ticker);

  const data: BackendHoldersData | undefined = useMemo(() => {
    const f = md.data?.sources?.yahoo?.fundamentals;
    if (!f) return undefined;
    const raw = safeJsonParse<{
      defaultKeyStatistics?: Record<string, number | null>;
    }>(f.raw_json);
    const ks = raw?.defaultKeyStatistics;

    return {
      ticker,
      insidersPercentHeld:
        typeof ks?.heldPercentInsiders === "number" ? ks.heldPercentInsiders : null,
      institutionsPercentHeld:
        typeof ks?.heldPercentInstitutions === "number"
          ? ks.heldPercentInstitutions
          : null,
      institutionsFloatPercentHeld: null,
      institutionsCount: null,
      topInstitutions: [],
    };
  }, [md.data, ticker]);

  return { data, isLoading: md.isLoading, isError: md.isError };
}

export function useStockInsiders(ticker: SupportedTicker, _enabled = true) {
  const md = useBrokexMarketData(ticker);

  const data: BackendInsidersData | undefined = useMemo(() => {
    if (!md.data) return undefined;
    return {
      ticker,
      transactions: [],
    };
  }, [md.data, ticker]);

  return { data, isLoading: md.isLoading, isError: md.isError };
}

export function useStockHistorical(
  ticker: SupportedTicker,
  range: "1M" | "6M" | "1Y" | "5Y",
  _enabled = true
) {
  const md = useBrokexMarketData(ticker);

  const data: BackendHistoricalData | undefined = useMemo(() => {
    const ohlcv1d = md.data?.sources?.yahoo?.ohlcv1d;
    if (!ohlcv1d) return undefined;

    const nowSec = Math.floor(Date.now() / 1000);
    const lookbackSec =
      range === "1M"
        ? 30 * 86400
        : range === "6M"
        ? 180 * 86400
        : range === "1Y"
        ? 365 * 86400
        : 5 * 365 * 86400;

    const filtered = ohlcv1d
      .filter((c) => c.candle_ts >= nowSec - lookbackSec)
      .sort((a, b) => a.candle_ts - b.candle_ts);

    const rows = filtered.length > 0 ? filtered : [...ohlcv1d].sort((a, b) => a.candle_ts - b.candle_ts);

    return {
      ticker,
      range,
      candles: [...rows].reverse().map((c) => ({
        date: new Date(c.candle_ts * 1000).toISOString().slice(0, 10),
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
      })),
    };
  }, [md.data, range, ticker]);

  return { data, isLoading: md.isLoading, isError: md.isError };
}
