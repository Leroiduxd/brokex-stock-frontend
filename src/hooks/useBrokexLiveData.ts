"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useReadContract, useReadContracts } from "wagmi";
import {
  BROKEX_CHAIN_ID,
  BROKEX_CONTRACTS,
  BROKEX_VAULT_ABI,
  LONG_MANAGER_ABI,
} from "../config/brokexContracts";
import {
  BROKEX_WS_URL,
  brokexGet,
  type ApiConfigResponse,
  type ApiFifoOverview,
  type ApiFifoQueueItem,
  type ApiTradingOverview,
  type ApiVaultAssetsResponse,
  type ApiVaultBalanceSheet,
  type ApiVaultConfig,
  type ApiVaultHistoryResponse,
  type ApiVaultHolder,
  type ApiVaultOperation,
  type ApiVaultOverview,
  type ApiVaultPerformance,
} from "../lib/brokexApi";

export interface ApiPositionRecord {
  id?: string;
  trader: string;
  asset: string;
  symbol?: string;
  direction?: "LONG" | "SHORT";
  shares?: string;
  collateral_usdc?: string;
  debt_usdc?: string;
  entry_price_18?: string;
  avg_entry_price_18?: string;
  opened_at?: number;
  status?: string;
  on_chain?: {
    shares?: string;
    debtShares?: string;
    reservedCloseShares?: string;
    positionEpoch?: string;
  };
  health?: {
    price18?: string;
    riskPrice18?: string;
    positionValueUsdc?: string;
    totalDebtUsdc?: string;
    ltvBps?: string | number;
    healthFactorWad?: string;
    liquidationPrice18?: string;
    liquidatable?: boolean;
  };
}

export interface ApiOrderRecord {
  order_id: number | string;
  trader: string;
  asset: string;
  symbol?: string;
  order_type: number;
  order_type_name?: string;
  leverage_bps?: number;
  max_slippage_bps?: number;
  expiry?: number;
  amount: string;
  trigger_price_18: string;
  status: string;
  tx_hash?: string;
  created_at?: number;
}

export interface ApiTradeHistoryRecord {
  id?: number | string;
  tx_hash: string;
  block_timestamp?: number;
  trader: string;
  asset: string;
  symbol?: string;
  action: string;
  direction?: string;
  shares?: string;
  usdc_amount?: string;
  exec_price_18?: string;
  realized_pnl_usdc?: string;
}

export interface ApiProtocolActivityResponse {
  chainId: number;
  recentEvents: {
    id: number;
    tx_hash: string;
    block_number: number;
    block_timestamp: number;
    contract_name: string;
    contract_address: string;
    event_name: string;
    decoded_args_json?: string;
  }[];
  vaultOperations: ApiVaultOperation[];
  trades: ApiTradeHistoryRecord[];
  liquidations: {
    tx_hash: string;
    block_timestamp?: number;
    trader?: string;
    asset?: string;
    debt_repaid_usdc?: string;
  }[];
}

export interface ApiVaultLiquidityResponse {
  idleUsdc: string;
  aaveSuppliedUsdc: string;
  aaveStatus: "DISABLED" | "ENABLED";
  fifoReservedUsdc: string;
  availableForNewLongsUsdc: string;
  utilizationBps: number;
  longAprBps: number;
}

export interface ApiTradingAssetResponse {
  symbol: string;
  assetAddress: string | null;
  brokexAvailable: boolean;
  longEnabled: boolean;
  shortEnabled: boolean;
  config?: {
    address: string;
    symbol: string;
    name: string;
    assetDecimals: number;
    pool: string;
    chainlinkFeed: string;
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
    active: boolean;
    shortEnabled: boolean;
    poolTickSpacing: number;
    poolFee: number;
  } | null;
  riskPrice18: string | null;
  inventory: {
    totalLongShares: string;
    totalBorrowedShares: string;
    freePhysicalShares: string;
  } | null;
}

export function useBrokexConfig() {
  return useQuery<ApiConfigResponse>({
    queryKey: ["brokex-config"],
    queryFn: () => brokexGet<ApiConfigResponse>("/api/v1/config"),
    staleTime: 25_000,
    refetchInterval: 30_000,
  });
}

export function useVaultLiquidityApi() {
  const apiQuery = useQuery<ApiVaultLiquidityResponse>({
    queryKey: ["brokex-vault-liquidity"],
    queryFn: () =>
      brokexGet<ApiVaultLiquidityResponse>("/api/v1/vault/liquidity"),
    refetchInterval: 25_000,
    staleTime: 15_000,
    placeholderData: (prev) => prev,
  });

  const onChainAvail = useReadContract({
    address: BROKEX_CONTRACTS.vault,
    abi: BROKEX_VAULT_ABI,
    functionName: "availableLiquidityForNewLongs",
    chainId: BROKEX_CHAIN_ID,
    query: { refetchInterval: 12_000 },
  });

  const availableLiquidityUsdcRaw =
    onChainAvail.data != null
      ? onChainAvail.data
      : apiQuery.data?.availableForNewLongsUsdc
      ? BigInt(apiQuery.data.availableForNewLongsUsdc)
      : 0n;

  return {
    ...apiQuery,
    availableLiquidityUsdcRaw,
  };
}

export function useTradingAssetApi(tokenSymbol: string, assetAddress: `0x${string}` | null) {
  const apiQuery = useQuery<ApiTradingAssetResponse>({
    queryKey: ["brokex-trading-asset", tokenSymbol],
    queryFn: () =>
      brokexGet<ApiTradingAssetResponse>(`/api/v1/trading/asset/${tokenSymbol}`),
    refetchInterval: 25_000,
    staleTime: 15_000,
    placeholderData: (prev) => prev,
  });

  const onChainReads = useReadContracts({
    contracts: assetAddress
      ? [
          {
            address: BROKEX_CONTRACTS.longManager,
            abi: LONG_MANAGER_ABI,
            functionName: "availableSharesForShort",
            args: [assetAddress],
            chainId: BROKEX_CHAIN_ID,
          },
          {
            address: BROKEX_CONTRACTS.longManager,
            abi: LONG_MANAGER_ABI,
            functionName: "totalLongShares",
            args: [assetAddress],
            chainId: BROKEX_CHAIN_ID,
          },
          {
            address: BROKEX_CONTRACTS.longManager,
            abi: LONG_MANAGER_ABI,
            functionName: "totalBorrowedShares",
            args: [assetAddress],
            chainId: BROKEX_CHAIN_ID,
          },
          {
            address: BROKEX_CONTRACTS.longManager,
            abi: LONG_MANAGER_ABI,
            functionName: "pendingRecallShares",
            args: [assetAddress],
            chainId: BROKEX_CHAIN_ID,
          },
        ]
      : [],
    query: {
      enabled: Boolean(assetAddress),
      refetchInterval: 12_000,
    },
  });

  const availableSharesForShortRaw = onChainReads.data?.[0]?.result ?? 0n;
  const totalLongSharesRaw =
    onChainReads.data?.[1]?.result ??
    (apiQuery.data?.inventory?.totalLongShares
      ? BigInt(apiQuery.data.inventory.totalLongShares)
      : 0n);
  const totalBorrowedSharesRaw =
    onChainReads.data?.[2]?.result ??
    (apiQuery.data?.inventory?.totalBorrowedShares
      ? BigInt(apiQuery.data.inventory.totalBorrowedShares)
      : 0n);
  const pendingRecallSharesRaw = onChainReads.data?.[3]?.result ?? 0n;

  return {
    ...apiQuery,
    availableSharesForShortRaw,
    totalLongSharesRaw,
    totalBorrowedSharesRaw,
    pendingRecallSharesRaw,
  };
}

export function useTradingOverview() {
  return useQuery<ApiTradingOverview>({
    queryKey: ["brokex-trading-overview"],
    queryFn: () => brokexGet<ApiTradingOverview>("/api/v1/trading/overview"),
    refetchInterval: 15_000,
    staleTime: 10_000,
  });
}

export async function refreshAfterTrade(client: QueryClient) {
  // Market data and history have their own polling. A slow or failed feed
  // must not hold up a confirmed position or order update.
  for (const key of ["brokex-vault-liquidity", "brokex-trading-asset", "brokex-trading-history", "readContracts", "readContract"]) {
    void client.invalidateQueries({ queryKey: [key] });
  }
  await Promise.all([
    client.invalidateQueries({ queryKey: ["brokex-trading-positions"] }, { throwOnError: true }),
    client.invalidateQueries({ queryKey: ["brokex-trading-orders"] }, { throwOnError: true }),
  ]);
}

export function useTradingPositions(trader?: string | null) {
  return useQuery<{ disabled: boolean; positions: ApiPositionRecord[] }>({
    queryKey: ["brokex-trading-positions", trader ?? "none"],
    queryFn: () => {
      if (!trader) return Promise.resolve({ disabled: false, positions: [] });
      return brokexGet<{ disabled: boolean; positions: ApiPositionRecord[] }>(
        `/api/v1/trading/positions?status=OPEN&trader=${trader}`
      );
    },
    enabled: Boolean(trader),
    refetchInterval: 10_000,
  });
}

export function useTradingOrders(trader?: string | null) {
  return useQuery<{ disabled: boolean; orders: ApiOrderRecord[] }>({
    queryKey: ["brokex-trading-orders", trader ?? "none"],
    queryFn: () => {
      if (!trader) return Promise.resolve({ disabled: false, orders: [] });
      return brokexGet<{ disabled: boolean; orders: ApiOrderRecord[] }>(
        `/api/v1/trading/orders?status=ACTIVE&trader=${trader}`
      );
    },
    enabled: Boolean(trader),
    refetchInterval: 10_000,
  });
}

export function useTradingHistory(trader?: string | null) {
  return useQuery<ApiTradeHistoryRecord[]>({
    queryKey: ["brokex-trading-history", trader ?? "none"],
    queryFn: () => {
      if (!trader) return Promise.resolve([]);
      return brokexGet<ApiTradeHistoryRecord[]>(
        `/api/v1/trading/history?trader=${trader}&limit=30`
      );
    },
    enabled: Boolean(trader),
    refetchInterval: 15_000,
  });
}

export function useVaultOverviewApi() {
  return useQuery<ApiVaultOverview>({
    queryKey: ["brokex-vault-overview"],
    queryFn: () => brokexGet<ApiVaultOverview>("/api/v1/vault/overview"),
    staleTime: 20_000,
    refetchInterval: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useVaultBalanceSheetApi() {
  return useQuery<ApiVaultBalanceSheet>({
    queryKey: ["brokex-vault-balance-sheet"],
    queryFn: () => brokexGet<ApiVaultBalanceSheet>("/api/v1/vault/balance-sheet"),
    staleTime: 20_000,
    refetchInterval: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useVaultAssetsApi() {
  return useQuery<ApiVaultAssetsResponse>({
    queryKey: ["brokex-vault-assets"],
    queryFn: () => brokexGet<ApiVaultAssetsResponse>("/api/v1/vault/assets"),
    staleTime: 20_000,
    refetchInterval: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useVaultHistoryApi(range: string, interval: "1h" | "1d") {
  return useQuery<ApiVaultHistoryResponse>({
    queryKey: ["brokex-vault-history", range, interval],
    queryFn: () =>
      brokexGet<ApiVaultHistoryResponse>(
        `/api/v1/vault/history?range=${range}&interval=${interval}`
      ),
    staleTime: 30_000,
    refetchInterval: 45_000,
    placeholderData: (prev) => prev,
  });
}

export function useVaultPerformanceApi() {
  return useQuery<ApiVaultPerformance>({
    queryKey: ["brokex-vault-performance"],
    queryFn: () => brokexGet<ApiVaultPerformance>("/api/v1/vault/performance"),
    staleTime: 20_000,
    refetchInterval: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useVaultHoldersApi(enabled = true) {
  return useQuery<ApiVaultHolder[]>({
    queryKey: ["brokex-vault-holders"],
    queryFn: () => brokexGet<ApiVaultHolder[]>("/api/v1/vault/holders?limit=100"),
    enabled,
    staleTime: 20_000,
    refetchInterval: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useVaultOperationsApi(enabled = true) {
  return useQuery<ApiVaultOperation[]>({
    queryKey: ["brokex-vault-operations"],
    queryFn: () =>
      brokexGet<ApiVaultOperation[]>("/api/v1/vault/operations?limit=50"),
    enabled,
    staleTime: 20_000,
    refetchInterval: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useVaultConfigApi() {
  return useQuery<ApiVaultConfig>({
    queryKey: ["brokex-vault-config"],
    queryFn: () => brokexGet<ApiVaultConfig>("/api/v1/vault/config"),
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  });
}

export function useFifoOverviewApi() {
  return useQuery<ApiFifoOverview>({
    queryKey: ["brokex-fifo-overview"],
    queryFn: () => brokexGet<ApiFifoOverview>("/api/v1/fifo/overview"),
    staleTime: 20_000,
    refetchInterval: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useFifoQueueApi(enabled = true) {
  return useQuery<ApiFifoQueueItem[]>({
    queryKey: ["brokex-fifo-queue"],
    queryFn: () =>
      brokexGet<ApiFifoQueueItem[]>("/api/v1/fifo/queue?includeCompleted=true"),
    enabled,
    staleTime: 15_000,
    refetchInterval: 25_000,
    placeholderData: (prev) => prev,
  });
}

export function useProtocolActivityApi(enabled = true) {
  return useQuery<ApiProtocolActivityResponse>({
    queryKey: ["brokex-protocol-activity"],
    queryFn: () => brokexGet<ApiProtocolActivityResponse>("/api/v1/activity?limit=50"),
    enabled,
    staleTime: 15_000,
    refetchInterval: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useBrokexWebSocketSync() {
  const qc = useQueryClient();

  useEffect(() => {
    let ws: WebSocket | null = null;
    let closed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (closed || typeof WebSocket === "undefined") return;
      try {
        ws = new WebSocket(BROKEX_WS_URL);
        ws.onopen = () => {
          ws?.send(
            JSON.stringify({
              action: "subscribe",
              topics: [
                "vault:update",
                "fifo:update",
                "position:update",
                "order:new",
                "order:executed",
                "order:cancelled",
                "liquidation:new",
                "activity:new",
                "market:pool:update",
                "market:quote:update",
              ],
            })
          );
        };
        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(String(evt.data)) as { topic?: string };
            const topic = msg.topic ?? "";
            if (topic.startsWith("vault:") || topic.startsWith("fifo:")) {
              qc.invalidateQueries({ queryKey: ["brokex-vault-overview"] });
              qc.invalidateQueries({ queryKey: ["brokex-vault-liquidity"] });
              qc.invalidateQueries({ queryKey: ["brokex-vault-balance-sheet"] });
              qc.invalidateQueries({ queryKey: ["brokex-fifo-overview"] });
              qc.invalidateQueries({ queryKey: ["brokex-fifo-queue"] });
            }
            if (
              topic.startsWith("position:") ||
              topic.startsWith("order:") ||
              topic.startsWith("liquidation:")
            ) {
              qc.invalidateQueries({ queryKey: ["brokex-trading-overview"] });
              qc.invalidateQueries({ queryKey: ["brokex-trading-asset"] });
              qc.invalidateQueries({ queryKey: ["brokex-trading-positions"] });
              qc.invalidateQueries({ queryKey: ["brokex-trading-orders"] });
              qc.invalidateQueries({ queryKey: ["brokex-trading-history"] });
            }
            if (topic === "market:pool:update" || topic === "market:quote:update") {
              qc.invalidateQueries({ queryKey: ["brokex-assets"] });
              qc.invalidateQueries({ queryKey: ["brokex-market-data"] });
              qc.invalidateQueries({ queryKey: ["brokex-trading-asset"] });
            }
            if (topic === "activity:new") {
              qc.invalidateQueries({ queryKey: ["brokex-protocol-activity"] });
            }
          } catch {
            // ignore non-JSON frames
          }
        };
        ws.onclose = () => {
          if (!closed) {
            reconnectTimer = setTimeout(connect, 5_000);
          }
        };
        ws.onerror = () => {
          ws?.close();
        };
      } catch {
        // ignore WS errors
      }
    };

    connect();
    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [qc]);
}
