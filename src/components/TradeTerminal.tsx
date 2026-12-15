"use client";

import { useState, useRef, useEffect, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { encodeFunctionData, isAddress, parseUnits } from "viem";
import { Sidebar } from "../components/Sidebar";
import { TerminalHeader } from "../components/TerminalHeader";
import { LightweightStockChart } from "../components/LightweightStockChart";
import { OrderPanel, type ProtocolMarketParams } from "../components/OrderPanel";
import { AvailablePairsCard } from "../components/AvailablePairsCard";
import { TradingDrawer, type TradeSide } from "../components/TradingDrawer";
import { PositionManager } from "../components/PositionManager";
import { FinancialsTab } from "../components/tabs/FinancialsTab";
import { EarningsTab } from "../components/tabs/EarningsTab";
import { HistoricalDataTab } from "../components/tabs/HistoricalDataTab";
import { AnalysisTab } from "../components/tabs/AnalysisTab";
import { HoldersTab } from "../components/tabs/HoldersTab";
import {
  STOCK_REGISTRY,
  tickerFromSymbol,
  type SupportedTicker,
} from "../config/assets";
import { useQueryClient } from "@tanstack/react-query";
import { emitTxNotification } from "../lib/txNotifications";
import { useBrokexFundingSession } from "./BrokexFundingProvider";
import { PositionAction, PositionWallet } from "./funding/PositionAction";
import { BROKEX_ROUTER_ABI, ORDER_TYPE } from "../config/brokexContracts";
import {
  useBrokexAssets,
  useChainlinkOracle,
  useDexScreenerPool,
  useGeckoOhlcv,
  useOnChainBalances,
  useYahooStock,
  type ChartTimeframe,
} from "../hooks/useMarketData";
import {
  refreshAfterTrade,
  useBrokexConfig,
  useBrokexWebSocketSync,
  useTradingAssetApi,
  useTradingHistory,
  useTradingOrders,
  useTradingPositions,
  useVaultLiquidityApi,
} from "../hooks/useBrokexLiveData";
import { useBrokexTransactions } from "../hooks/useBrokexTransactions";
import { fromUnits } from "../lib/brokexApi";
import type {
  BrokexOrderType,
  HistoryItem,
  OrderItem,
  Position,
} from "../data/brokexData";

type TerminalTab =
  | "Overview"
  | "Positions"
  | "Analysis"
  | "Financials"
  | "Historical Data";

const TABS: TerminalTab[] = [
  "Overview",
  "Positions",
  "Analysis",
  "Financials",
  "Historical Data",
];

function SearchParamsTabSync({ onTab }: { onTab: (tab: TerminalTab) => void }) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab") as TerminalTab | null;

  useEffect(() => {
    if (tabParam && TABS.includes(tabParam)) {
      onTab(tabParam);
    }
  }, [tabParam, onTab]);

  return null;
}

function AssetIcon({ symbol }: { symbol: SupportedTicker }) {
  const cfg = STOCK_REGISTRY[symbol];
  return (
    <div
      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden ${
        cfg.logoBgWhite ? "bg-white p-1.5" : "bg-[#15171b]"
      }`}
    >
      <img
        src={cfg.logoUrl}
        alt={cfg.companyName}
        className={`w-full h-full ${
          cfg.logoBgWhite ? "object-contain" : "object-cover"
        }`}
      />
    </div>
  );
}

function fmtRelativeTs(tsSec?: number | null): string {
  if (!tsSec) return "-";
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - tsSec);
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(tsSec * 1000).toLocaleDateString("en-US");
}

function mapOrderTypeLabel(code: number, name?: string): {
  purpose: "OPEN" | "CLOSE";
  label: Exclude<BrokexOrderType, "Market">;
  side: TradeSide;
} {
  if (name?.includes("SHORT") || code === 1 || code === 3 || code === 6 || code === 7) {
    const purpose = code === 1 ? "OPEN" : "CLOSE";
    const label: Exclude<BrokexOrderType, "Market"> =
      code === 1
        ? "Limit Open"
        : code === 3
        ? "Limit Close"
        : code === 6
        ? "Stop Loss"
        : "Take Profit";
    return { purpose, label, side: "short" };
  }
  const purpose = code === 0 ? "OPEN" : "CLOSE";
  const label: Exclude<BrokexOrderType, "Market"> =
    code === 0
      ? "Limit Open"
      : code === 2
      ? "Limit Close"
      : code === 4
      ? "Stop Loss"
      : "Take Profit";
  return { purpose, label, side: "long" };
}

export function TradeTerminal({
  initialSymbol = "NVDA",
}: {
  initialSymbol?: SupportedTicker;
}) {
  useBrokexWebSocketSync();
  const router = useRouter();
  const [selectedSymbol, setSelectedSymbol] = useState<SupportedTicker>(initialSymbol);

  useEffect(() => {
    setSelectedSymbol(initialSymbol);
  }, [initialSymbol]);

  const handleSelectSymbol = (t: SupportedTicker) => {
    setSelectedSymbol(t);
    router.push(`/trade/${t.toLowerCase()}`);
  };
  const [timeframe, setTimeframe] = useState<ChartTimeframe>("1H");
  const [chartType, setChartType] = useState<"area" | "candles">("area");
  const [activeTab, setActiveTab] = useState<TerminalTab>("Overview");
  const [tradeSubTab, setTradeSubTab] = useState<"Positions" | "Orders" | "History">(
    "Positions"
  );

  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [drawerSide, setDrawerSide] = useState<TradeSide>("long");

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number }>({
    left: 0,
    width: 58,
  });

  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const orderPanelRef = useRef<HTMLDivElement>(null);
  const [isOrderPanelVisible, setIsOrderPanelVisible] = useState(false);

  useEffect(() => {
    const el = orderPanelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsOrderPanelVisible(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [selectedSymbol]);
  const [stickyState, setStickyState] = useState<{
    target: "left" | "right" | "none";
    top: number;
  }>({ target: "none", top: 68 });

  const asset = STOCK_REGISTRY[selectedSymbol];

  const configQuery = useBrokexConfig();
  const assetsQuery = useBrokexAssets();

  const apiAsset = useMemo(
    () => (assetsQuery.data ?? []).find((a) => a.symbol === asset.tokenSymbol),
    [assetsQuery.data, asset.tokenSymbol]
  );

  const assetAddress =
    (apiAsset?.assetAddress as `0x${string}` | null) ?? asset.tokenAddress;

  const dexQuery = useDexScreenerPool(asset.ticker);
  const geckoQuery = useGeckoOhlcv(asset.ticker, timeframe, chartType);
  const oracleQuery = useChainlinkOracle(asset.ticker);
  const yahooQuery = useYahooStock(asset.ticker);
  const onChain = useOnChainBalances(assetAddress);
  const tx = useBrokexTransactions();
  const queryClient = useQueryClient();
  const vaultLiquidity = useVaultLiquidityApi();
  const tradingAsset = useTradingAssetApi(asset.tokenSymbol, assetAddress);

  const longEnabled =
    (configQuery.data?.safeConfig?.featureFlags?.longEnabled ?? true) &&
    (apiAsset?.brokexTrading?.longEnabled ?? false);
  const shortEnabled =
    (configQuery.data?.safeConfig?.featureFlags?.shortEnabled ?? false) &&
    (apiAsset?.brokexTrading?.shortEnabled ?? false);
  const feeBps =
    configQuery.data?.discoveredProtocol?.protocolState?.feeConfig?.longOpenFeeBps ?? 10;

  const marketParams: ProtocolMarketParams = useMemo(() => {
    const cfg = tradingAsset.data?.config;
    const feeCfg = configQuery.data?.discoveredProtocol?.protocolState?.feeConfig;
    return {
      assetAddress,
      assetDecimals: cfg?.assetDecimals ?? 8,
      poolTickSpacing: cfg?.poolTickSpacing ?? 10,
      pool: cfg && cfg.address.toLowerCase() === assetAddress?.toLowerCase() && isAddress(cfg.pool)
        ? cfg.pool : undefined,
      active: cfg?.active ?? true,
      opensPaused: cfg ? !cfg.active : false,
      longEnabled,
      shortEnabled,
      minLeverageBps: cfg?.minLeverageBps ?? 10000,
      maxLongLeverageBps: cfg?.maxLongLeverageBps ?? 20000,
      maxShortLeverageBps: cfg?.maxShortLeverageBps ?? 10000,
      longMaxLtvBps: cfg?.longMaxLtvBps ?? 6000,
      longLiqLtvBps: cfg?.longLiqLtvBps ?? 8000,
      shortLiqMarginBps: cfg?.shortLiqMarginBps ?? 1500,
      longOpenFeeBps: feeCfg?.longOpenFeeBps ?? feeBps,
      shortOpenFeeBps: feeCfg?.shortOpenFeeBps ?? 10,
      longAprBps: vaultLiquidity.data?.longAprBps ?? 200,
      shortAprBps: 200,
      maxShortBorrowBps: cfg?.maxShortBorrowBps ?? 5000,
      maxDeviationBps: cfg?.maxDeviationBps ?? 200,
    };
  }, [
    assetAddress,
    tradingAsset.data?.config,
    configQuery.data?.discoveredProtocol?.protocolState?.feeConfig,
    longEnabled,
    shortEnabled,
    feeBps,
    vaultLiquidity.data?.longAprBps,
  ]);

  useEffect(() => {
    if (!shortEnabled && drawerSide === "short") {
      setDrawerSide("long");
    }
  }, [shortEnabled, drawerSide]);

  const walletConnected = onChain.isConnected;
  const effectiveUsdcBalance = walletConnected ? onChain.usdcBalance : null;

  const { embeddedAddress } = useBrokexFundingSession();
  const embeddedPositions = useTradingPositions(embeddedAddress);
  const embeddedOrders = useTradingOrders(embeddedAddress);
  const embeddedHistory = useTradingHistory(embeddedAddress);
  const positionsQuery = useTradingPositions(onChain.address);
  const ordersQuery = useTradingOrders(onChain.address);
  const historyQuery = useTradingHistory(onChain.address);

  const livePrice =
    oracleQuery.data?.riskPrice ??
    dexQuery.data?.priceUsd ??
    oracleQuery.data?.primary?.price ??
    yahooQuery.data?.quote?.regularMarketPrice ??
    null;

  const tickerByAddress = useMemo(() => {
    const map = new Map<string, SupportedTicker>();
    for (const a of assetsQuery.data ?? []) {
      const t = tickerFromSymbol(a.symbol ?? "");
      if (t && a.assetAddress) {
        map.set(a.assetAddress.toLowerCase(), t);
      }
    }
    for (const [t, cfg] of Object.entries(STOCK_REGISTRY)) {
      if (cfg.tokenAddress && !map.has(cfg.tokenAddress.toLowerCase())) {
        map.set(cfg.tokenAddress.toLowerCase(), t as SupportedTicker);
      }
    }
    return map;
  }, [assetsQuery.data]);

  const addressByTicker = useMemo(() => {
    const map = new Map<SupportedTicker, `0x${string}`>();
    for (const a of assetsQuery.data ?? []) {
      const t = tickerFromSymbol(a.symbol ?? "");
      if (t && a.assetAddress) {
        map.set(t, a.assetAddress as `0x${string}`);
      }
    }
    for (const [t, cfg] of Object.entries(STOCK_REGISTRY)) {
      if (cfg.tokenAddress && !map.has(t as SupportedTicker)) {
        map.set(t as SupportedTicker, cfg.tokenAddress);
      }
    }
    return map;
  }, [assetsQuery.data]);

  const positions: Position[] = useMemo(() => {
    const records = [
      ...(positionsQuery.data?.positions ?? []).map(p => ({ p, owner: onChain.address, orders: ordersQuery.data })),
      ...(embeddedPositions.data?.positions ?? []).filter(p => p.direction !== "SHORT")
        .map(p => ({ p, owner: embeddedAddress, orders: embeddedOrders.data })),
    ];
    return records.map(({ p, owner, orders }) => {
      const activeOrders = orders?.orders ?? [];
      const symTicker =
        tickerByAddress.get((p.asset ?? "").toLowerCase()) ??
        tickerFromSymbol(p.symbol ?? "") ??
        "NVDA";
      const cfg = STOCK_REGISTRY[symTicker];
      const sharesStr = p.on_chain?.shares ?? p.shares ?? "0";
      const debtStr = p.health?.totalDebtUsdc ?? p.debt_usdc ?? "0";
      const rawShares = BigInt(sharesStr);
      const rawDebtUsdc = BigInt(debtStr);
      const shares = fromUnits(sharesStr, 8) ?? 0;
      const markPrice =
        fromUnits(p.health?.riskPrice18 ?? p.health?.price18, 18) ??
        livePrice ??
        0;
      const entryPrice =
        fromUnits(p.avg_entry_price_18 ?? p.entry_price_18, 18) ?? markPrice;
      const sizeUsd =
        fromUnits(p.health?.positionValueUsdc, 6) ?? shares * markPrice;
      const debtUsd = fromUnits(debtStr, 6) ?? 0;
      const collateralUsd =
        fromUnits(p.collateral_usdc, 6) ?? Math.max(0, sizeUsd - debtUsd);
      const equityUsd = Math.max(0, sizeUsd - debtUsd);
      const liqPrice = fromUnits(p.health?.liquidationPrice18, 18) ?? 0;
      const leverage =
        equityUsd > 0 && sizeUsd > 0 ? Number((sizeUsd / equityUsd).toFixed(2)) : 1;
      const pnlUsd =
        collateralUsd > 0 ? equityUsd - collateralUsd : (markPrice - entryPrice) * shares;
      const pnlPct = collateralUsd > 0 ? (pnlUsd / collateralUsd) * 100 : 0;

      const isLongPos = p.direction !== "SHORT";
      const reservedCloseShares = activeOrders.reduce((acc, o) => {
        if (o.status !== "PENDING" && o.status !== "ACTIVE" && o.status !== "OPEN") {
          return acc;
        }
        const meta = mapOrderTypeLabel(o.order_type, o.order_type_name);
        if (meta.purpose !== "CLOSE") return acc;
        if ((meta.side === "long") !== isLongPos) return acc;
        const orderSym =
          tickerByAddress.get((o.asset ?? "").toLowerCase()) ??
          tickerFromSymbol(o.symbol ?? "");
        if (orderSym !== cfg.ticker) return acc;
        return acc + (fromUnits(o.amount, 8) ?? 0);
      }, 0);

      return {
        id: `${owner}-${p.asset}-${p.direction ?? "LONG"}`,
        owner,
        assetAddress: isAddress(p.asset) ? p.asset : undefined,
        symbol: cfg.ticker,
        tokenSymbol: cfg.tokenSymbol,
        side: isLongPos ? "long" : "short",
        shares,
        rawShares,
        reservedCloseShares,
        rawDebtUsdc,
        liquidatable: Boolean(p.health?.liquidatable),
        sizeUsd,
        collateralUsd,
        remainingCollateralUsd: equityUsd,
        leverage,
        entryPrice,
        markPrice,
        liqPrice,
        liqDistancePct:
          markPrice > 0 && liqPrice > 0
            ? Math.abs(((markPrice - liqPrice) / markPrice) * 100)
            : 0,
        pnlUsd,
        pnlPct,
        accruedInterestUsd: 0,
        tradingFeesUsd: 0,
        openedAt: fmtRelativeTs(p.opened_at),
      };
    });
  }, [positionsQuery.data, embeddedPositions.data, ordersQuery.data, embeddedOrders.data,
    embeddedAddress, onChain.address, livePrice, tickerByAddress]);

  const orders: OrderItem[] = useMemo(() => {
    return [
      ...(ordersQuery.data?.orders ?? []).map(o => ({ o, owner: onChain.address })),
      ...(embeddedOrders.data?.orders ?? []).map(o => ({ o, owner: embeddedAddress })),
    ].map(({ o, owner }) => {
      const symTicker =
        tickerByAddress.get((o.asset ?? "").toLowerCase()) ??
        tickerFromSymbol(o.symbol ?? "") ??
        "NVDA";
      const cfg = STOCK_REGISTRY[symTicker];
      const meta = mapOrderTypeLabel(o.order_type, o.order_type_name);
      const triggerPrice = fromUnits(o.trigger_price_18, 18) ?? 0;
      const reqSizeUsd =
        meta.purpose === "OPEN"
          ? (fromUnits(o.amount, 6) ?? 0) * ((o.leverage_bps ?? 10000) / 10000)
          : (fromUnits(o.amount, 8) ?? 0) * triggerPrice;
      return {
        id: String(o.order_id),
        owner,
        orderId: String(o.order_id),
        symbol: cfg.ticker,
        tokenSymbol: cfg.tokenSymbol,
        side: meta.side,
        purpose: meta.purpose,
        orderType: meta.label,
        requestedSizeUsd: reqSizeUsd,
        executedQtyUsd: 0,
        remainingQtyUsd: reqSizeUsd,
        leverage: Number(((o.leverage_bps ?? 10000) / 10000).toFixed(2)),
        triggerPrice,
        executionPrice: null,
        status:
          o.status === "EXECUTED"
            ? "Executed"
            : o.status === "CANCELLED"
            ? "Cancelled"
            : o.status === "EXPIRED"
            ? "Expired"
            : "Active",
        createdAt: fmtRelativeTs(o.created_at),
        executedAt: null,
        txHash: o.tx_hash ?? null,
      };
    });
  }, [ordersQuery.data, embeddedOrders.data, embeddedAddress, onChain.address, tickerByAddress]);

  const history: HistoryItem[] = useMemo(() => {
    return [...(historyQuery.data ?? []), ...(embeddedHistory.data ?? [])]
      .sort((a, b) => (b.block_timestamp ?? 0) - (a.block_timestamp ?? 0)).map((h, idx) => {
      const symTicker =
        tickerByAddress.get((h.asset ?? "").toLowerCase()) ??
        tickerFromSymbol(h.symbol ?? "") ??
        "NVDA";
      const cfg = STOCK_REGISTRY[symTicker];
      const execPrice = fromUnits(h.exec_price_18, 18) ?? 0;
      const usdcAmt = fromUnits(h.usdc_amount, 6) ?? 0;
      const pnl = fromUnits(h.realized_pnl_usdc, 6) ?? 0;
      const closeKind: HistoryItem["closeKind"] = h.action
        ?.toUpperCase()
        .includes("FULL")
        ? "Full Close"
        : h.action?.toUpperCase().includes("PARTIAL") ||
          h.action?.toUpperCase().includes("CLOSE")
        ? "Partial Close"
        : h.action?.toUpperCase().includes("CANCEL")
        ? "Cancelled"
        : "Open";
      return {
        id: h.tx_hash ? `${h.tx_hash}-${idx}` : String(idx),
        orderId: h.id != null ? String(h.id) : "-",
        symbol: cfg.ticker,
        tokenSymbol: cfg.tokenSymbol,
        side: h.direction === "SHORT" ? "short" : "long",
        purpose: h.action?.toUpperCase().includes("CLOSE") ? "CLOSE" : "OPEN",
        orderType: "Market",
        closeKind,
        requestedSizeUsd: usdcAmt,
        executedQtyUsd: usdcAmt,
        remainingQtyUsd: 0,
        entryPrice: execPrice,
        closePrice: execPrice,
        realizedPnlUsd: pnl,
        feesUsd: 0,
        createdAt: fmtRelativeTs(h.block_timestamp),
        closedAt: fmtRelativeTs(h.block_timestamp),
        txHash: h.tx_hash ?? null,
        status: "Executed",
      };
    });
  }, [historyQuery.data, embeddedHistory.data, tickerByAddress]);

  const visiblePositions = walletConnected ? positions : [];
  const visibleOrders = walletConnected ? orders : [];
  const visibleHistory = walletConnected ? history : [];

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
  }, [
    activeTab,
    tradeSubTab,
    walletConnected,
    positions.length,
    orders.length,
    history.length,
  ]);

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
  }, [activeTab, selectedSymbol, positions.length, orders.length]);

  const onLongConfirmed = async (txHash: string) => {
    await refreshAfterTrade(queryClient);
    setActiveTab("Positions");
    setTradeSubTab("Positions");
    emitTxNotification({ type: "success", title: "Transaction confirmed", txHash });
  };

  const handleOrderPanelSubmit = async ({
    side,
    orderType,
    marginUsdcRaw,
    leverageBps,
    slippageBoundRaw,
    limitPrice18,
  }: {
    side: TradeSide;
    orderType: "Market" | "Limit";
    marginUsdcRaw: bigint;
    leverageBps: number;
    slippageBoundRaw: bigint;
    limitPrice18?: bigint;
  }) => {
    if (!assetAddress || !longEnabled) return;
    if (side === "short" && !shortEnabled) return;

    try {
      if (orderType === "Market") {
        if (side === "long") {
          await tx.openLong({
            asset: assetAddress,
            marginUsdcRaw,
            leverageBps,
            minSharesOutRaw: slippageBoundRaw,
          });
        } else {
          await tx.openShort({
            asset: assetAddress,
            marginUsdcRaw,
            leverageBps,
            maxSharesInRaw: slippageBoundRaw,
          });
        }
        setActiveTab("Positions");
        setTradeSubTab("Positions");
      } else {
        await tx.createLimitOpenOrder({
          asset: assetAddress,
          isLong: side === "long",
          marginUsdcRaw,
          leverageBps,
          limitPrice18: limitPrice18 ?? 0n,
        });
        setActiveTab("Positions");
        setTradeSubTab("Orders");
      }
    } catch {
      // handled cleanly in tx state
    }
  };

  const handleDrawerSubmit = async ({
    side,
    orderType,
    collateralUsd,
    leverage,
    limitPrice,
  }: {
    side: TradeSide;
    orderType: "Market" | "Limit";
    collateralUsd: number;
    leverage: number;
    limitPrice?: number;
  }) => {
    const marginUsdcRaw = parseUnits(Math.max(0, collateralUsd).toFixed(6), 6);
    const leverageBps = Math.round(leverage * 10_000);
    const limitPrice18 =
      limitPrice != null && limitPrice > 0
        ? parseUnits(limitPrice.toFixed(18), 18)
        : undefined;
    await handleOrderPanelSubmit({
      side,
      orderType,
      marginUsdcRaw,
      leverageBps,
      slippageBoundRaw: 0n,
      limitPrice18,
    });
  };

  const handleAddMargin = async (id: string, amountUsdc: number) => {
    const pos = positions.find((p) => p.id === id);
    if (!pos) return;
    const addr =
      addressByTicker.get(pos.symbol as SupportedTicker) ??
      STOCK_REGISTRY[pos.symbol as SupportedTicker]?.tokenAddress;
    if (!addr) return;
    try {
      await tx.addLongMargin({
        asset: addr,
        amountUsdcRaw: parseUnits(Math.max(0, amountUsdc).toFixed(6), 6),
      });
    } catch {
      // handled in tx state
    }
  };

  const handleCreateCloseOrder = async ({
    positionId,
    orderType,
    closePct,
    triggerPrice,
  }: {
    positionId: string;
    orderType: Extract<BrokexOrderType, "Limit Close" | "Stop Loss" | "Take Profit">;
    closePct: number;
    triggerPrice: number;
  }) => {
    const pos = positions.find((p) => p.id === positionId);
    if (!pos) return;
    const addr =
      addressByTicker.get(pos.symbol as SupportedTicker) ??
      STOCK_REGISTRY[pos.symbol as SupportedTicker]?.tokenAddress;
    if (!addr) return;
    const freeShares = Math.max(0, pos.shares - (pos.reservedCloseShares ?? 0));
    const sharesToClose = freeShares * (closePct / 100);
    if (sharesToClose <= 0) return;
    const sharesRaw = parseUnits(sharesToClose.toFixed(8), 8);
    const triggerPrice18 = parseUnits(Math.max(0, triggerPrice).toFixed(18), 18);
    const code =
      orderType === "Limit Close"
        ? pos.side === "long"
          ? ORDER_TYPE.LIMIT_CLOSE_LONG
          : ORDER_TYPE.LIMIT_CLOSE_SHORT
        : orderType === "Stop Loss"
        ? pos.side === "long"
          ? ORDER_TYPE.STOP_LOSS_LONG
          : ORDER_TYPE.STOP_LOSS_SHORT
        : pos.side === "long"
        ? ORDER_TYPE.TAKE_PROFIT_LONG
        : ORDER_TYPE.TAKE_PROFIT_SHORT;
    try {
      await tx.createCloseOrder({
        asset: addr,
        orderType: code,
        sharesRaw,
        triggerPrice18,
      });
      setTradeSubTab("Orders");
    } catch {
      // handled in tx state
    }
  };

  const handleClosePosition = async (
    id: string,
    closePct: number,
    customUsd?: number
  ) => {
    const target = positions.find((p) => p.id === id);
    if (!target) return;
    const addr =
      addressByTicker.get(target.symbol as SupportedTicker) ??
      STOCK_REGISTRY[target.symbol as SupportedTicker]?.tokenAddress;
    if (!addr) return;
    const ratio =
      customUsd != null && customUsd > 0
        ? Math.min(1, customUsd / target.sizeUsd)
        : Math.min(1, closePct / 100);
    const closedShares = target.shares * ratio;
    const sharesRaw = parseUnits(closedShares.toFixed(8), 8);
    try {
      await tx.closeLong({ asset: addr, sharesToCloseRaw: sharesRaw });
    } catch {
      // handled in tx state
    }
  };

  const renderTradePanel = () => {
    const totalExposure = visiblePositions.reduce((acc, p) => acc + p.sizeUsd, 0);
    const totalUnrealizedPnl = visiblePositions.reduce((acc, p) => acc + p.pnlUsd, 0);
    const totalOrdersSize = visibleOrders.reduce((acc, o) => acc + o.requestedSizeUsd, 0);
    const totalRealizedPnl = visibleHistory.reduce((acc, h) => acc + h.realizedPnlUsd, 0);

    return (
      <div className="rounded-xl bg-[#1b1d21] overflow-hidden">
        {/* Card Header with integrated Positions | Orders | History switcher */}
        <div className="px-4 py-2.5 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-lg bg-[#15171b] border border-white/[0.07] p-0.5">
            {(["Positions", "Orders", "History"] as const).map((sub) => {
              const count =
                sub === "Positions"
                  ? visiblePositions.length
                  : sub === "Orders"
                  ? visibleOrders.length
                  : visibleHistory.length;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setTradeSubTab(sub)}
                  className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                    tradeSubTab === sub
                      ? "bg-[#27292d] text-[#e8e8e6]"
                      : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
                  }`}
                >
                  <span>{sub}</span>
                  {count > 0 && (
                    <span className="text-[10.5px] font-mono-num text-[#e8e8e6]/60">
                      ({count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-[11.5px] font-mono-num">
            {tradeSubTab === "Positions" && (
              <>
                <span className="text-[#e8e8e6]/50">
                  Exposure:{" "}
                  <span className="text-[#e8e8e6]">
                    ${totalExposure.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </span>
                <span className="text-white/[0.1]">|</span>
                <span className="text-[#e8e8e6]/50">
                  Unrealized PnL:{" "}
                  <span
                    className={
                      totalUnrealizedPnl > 0
                        ? "text-[#549e55]"
                        : totalUnrealizedPnl < 0
                        ? "text-[#db6973]"
                        : "text-[#e8e8e6]"
                    }
                  >
                    {totalUnrealizedPnl >= 0 ? "+" : "-"}$
                    {Math.abs(totalUnrealizedPnl).toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </span>
              </>
            )}

            {tradeSubTab === "Orders" && (
              <span className="text-[#e8e8e6]/50">
                Pending Size:{" "}
                <span className="text-[#e8e8e6]">
                  ${totalOrdersSize.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </span>
            )}

            {tradeSubTab === "History" && (
              <span className="text-[#e8e8e6]/50">
                Realized PnL:{" "}
                <span
                  className={
                    totalRealizedPnl > 0
                      ? "text-[#549e55]"
                      : totalRealizedPnl < 0
                      ? "text-[#db6973]"
                      : "text-[#e8e8e6]"
                  }
                >
                  {totalRealizedPnl >= 0 ? "+" : "-"}$
                  {Math.abs(totalRealizedPnl).toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </span>
            )}
          </div>
        </div>

        {!walletConnected && tradeSubTab === "Positions" && (
          <div className="divide-y divide-[#dbdee3]/[0.06]">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-4 w-14 rounded skeleton-shimmer" />
                    <span className="inline-block h-4 w-16 rounded skeleton-shimmer" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-6 w-16 rounded skeleton-shimmer" />
                    <span className="inline-block h-6 w-20 rounded skeleton-shimmer" />
                    <span className="inline-block h-6 w-12 rounded skeleton-shimmer" />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-2">
                  {[0, 1, 2, 3, 4].map((col) => (
                    <div key={col} className="space-y-1.5">
                      <span className="inline-block h-2.5 w-16 rounded skeleton-shimmer" />
                      <span className="block h-3.5 w-24 rounded skeleton-shimmer" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {!walletConnected && tradeSubTab === "Orders" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] text-[#e8e8e6]/50 whitespace-nowrap">
                  <th className="py-2 px-4 font-medium">Order ID</th>
                  <th className="py-2 px-3 font-medium">Asset</th>
                  <th className="py-2 px-3 font-medium">Purpose / Type</th>
                  <th className="py-2 px-3 font-medium text-right">Req. Size</th>
                  <th className="py-2 px-3 font-medium text-right">Trigger / Exec</th>
                  <th className="py-2 px-3 font-medium text-right">Rem. Qty</th>
                  <th className="py-2 px-3 font-medium">Created</th>
                  <th className="py-2 px-4 font-medium text-right">Status / Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dbdee3]/[0.06]">
                {[0, 1, 2].map((idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-4"><span className="inline-block h-3.5 w-16 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3"><span className="inline-block h-3.5 w-20 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3"><span className="inline-block h-3.5 w-24 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3 text-right"><span className="inline-block h-3.5 w-16 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3 text-right"><span className="inline-block h-3.5 w-14 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3 text-right"><span className="inline-block h-3.5 w-16 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3"><span className="inline-block h-3.5 w-20 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-4 text-right"><span className="inline-block h-3.5 w-16 rounded skeleton-shimmer" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!walletConnected && tradeSubTab === "History" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] text-[#e8e8e6]/50 whitespace-nowrap">
                  <th className="py-2 px-4 font-medium">Order ID</th>
                  <th className="py-2 px-3 font-medium">Asset</th>
                  <th className="py-2 px-3 font-medium">Purpose / Type</th>
                  <th className="py-2 px-3 font-medium text-right">Exec / Req</th>
                  <th className="py-2 px-3 font-medium text-right">Entry → Exec</th>
                  <th className="py-2 px-3 font-medium text-right">Realized PnL</th>
                  <th className="py-2 px-3 font-medium">Executed</th>
                  <th className="py-2 px-4 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dbdee3]/[0.06]">
                {[0, 1, 2].map((idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-4"><span className="inline-block h-3.5 w-16 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3"><span className="inline-block h-3.5 w-20 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3"><span className="inline-block h-3.5 w-24 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3 text-right"><span className="inline-block h-3.5 w-20 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3 text-right"><span className="inline-block h-3.5 w-24 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3 text-right"><span className="inline-block h-3.5 w-14 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-3"><span className="inline-block h-3.5 w-20 rounded skeleton-shimmer" /></td>
                    <td className="py-3 px-4 text-right"><span className="inline-block h-3.5 w-16 rounded skeleton-shimmer" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {walletConnected && tradeSubTab === "Positions" && (
          <>
            <PositionWallet key={onChain.address} />
            <PositionManager
              positions={visiblePositions}
              onClosePosition={handleClosePosition}
              onAddMargin={handleAddMargin}
              onMarginConfirmed={onLongConfirmed}
              onCreateCloseOrder={handleCreateCloseOrder}
              embedded
            />
          </>
        )}

        {walletConnected && tradeSubTab === "Orders" && (
          visibleOrders.length === 0 ? (
            <div className="p-10 text-center text-[13px] text-[#dbdee3]/50">
              No active on-chain orders
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] text-[#e8e8e6]/50 whitespace-nowrap">
                    <th className="py-2 px-4 font-medium">Order ID</th>
                    <th className="py-2 px-3 font-medium">Asset</th>
                    <th className="py-2 px-3 font-medium">Purpose / Type</th>
                    <th className="py-2 px-3 font-medium text-right">Req. Size</th>
                    <th className="py-2 px-3 font-medium text-right">Trigger / Exec</th>
                    <th className="py-2 px-3 font-medium text-right">Rem. Qty</th>
                    <th className="py-2 px-3 font-medium">Created</th>
                    <th className="py-2 px-4 font-medium text-right">Status / Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dbdee3]/[0.06] font-mono-num">
                  {visibleOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#dbdee3]/[0.025] whitespace-nowrap">
                      <td className="py-2.5 px-4 text-[#dbdee3]/75">{o.orderId}</td>
                      <td className="py-2.5 px-3 font-sans">
                        <span className="font-medium text-[#dbdee3] mr-1.5">{o.tokenSymbol}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded uppercase ${
                            o.side === "long"
                              ? "bg-[#549e55]/15 text-[#549e55]"
                              : "bg-[#db6973]/15 text-[#db6973]"
                          }`}
                        >
                          {o.side} {o.leverage}x
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-white/[0.06] text-[#e8e8e6] mr-1.5">
                          {o.purpose}
                        </span>
                        <span className="text-[#dbdee3]/65 text-[11.5px]">{o.orderType}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#dbdee3]">
                        ${o.requestedSizeUsd.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#dbdee3]/70">
                        ${o.triggerPrice.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#dbdee3]/60">
                        ${o.remainingQtyUsd.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-[#dbdee3]/50 text-[11.5px]">
                        {o.createdAt}
                      </td>
                      <td className="py-2.5 px-4 text-right font-sans">
                        <span className="text-[11px] text-[#549e55] mr-3">{o.status}</span>
                        {embeddedAddress && o.owner === embeddedAddress ? (
                          <PositionAction owner={embeddedAddress} label="Cancel" onConfirmed={onLongConfirmed}
                            data={encodeFunctionData({ abi: BROKEX_ROUTER_ABI, functionName: "cancelOrder", args: [BigInt(o.orderId)] })} />
                        ) : <button
                          type="button"
                          onClick={() => {
                            const oid = BigInt(o.orderId);
                            void tx.cancelOrder(oid).catch(() => {});
                          }}
                          className="text-[11.5px] text-[#db6973] hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {walletConnected && tradeSubTab === "History" && (
          visibleHistory.length === 0 ? (
            <div className="p-10 text-center text-[13px] text-[#dbdee3]/50">
              No historical orders or closes yet
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] text-[#e8e8e6]/50 whitespace-nowrap">
                    <th className="py-2 px-4 font-medium">Order ID</th>
                    <th className="py-2 px-3 font-medium">Asset</th>
                    <th className="py-2 px-3 font-medium">Purpose / Type</th>
                    <th className="py-2 px-3 font-medium text-right">Exec / Req</th>
                    <th className="py-2 px-3 font-medium text-right">Entry → Exec</th>
                    <th className="py-2 px-3 font-medium text-right">Realized PnL</th>
                    <th className="py-2 px-3 font-medium">Executed</th>
                    <th className="py-2 px-4 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dbdee3]/[0.06] font-mono-num">
                  {visibleHistory.map((h) => (
                    <tr key={h.id} className="hover:bg-[#dbdee3]/[0.025] whitespace-nowrap">
                      <td className="py-2.5 px-4 text-[#dbdee3]/70">{h.orderId}</td>
                      <td className="py-2.5 px-3 font-sans">
                        <span className="font-medium text-[#dbdee3] mr-1.5">{h.tokenSymbol}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded uppercase ${
                            h.side === "long"
                              ? "bg-[#549e55]/15 text-[#549e55]"
                              : "bg-[#db6973]/15 text-[#db6973]"
                          }`}
                        >
                          {h.side}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-white/[0.06] text-[#e8e8e6] mr-1.5">
                          {h.purpose}
                        </span>
                        <span className="text-[#dbdee3]/65 text-[11.5px]">{h.orderType}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#dbdee3]">
                        ${h.executedQtyUsd.toLocaleString("en-US", { maximumFractionDigits: 0 })} / $
                        {h.requestedSizeUsd.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#dbdee3]/65">
                        ${h.entryPrice.toFixed(2)} → ${h.closePrice.toFixed(2)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-medium ${
                          h.realizedPnlUsd > 0
                            ? "text-[#549e55]"
                            : h.realizedPnlUsd < 0
                            ? "text-[#db6973]"
                            : "text-[#e8e8e6]/60"
                        }`}
                      >
                        {h.realizedPnlUsd === 0
                          ? "—"
                          : `${h.realizedPnlUsd >= 0 ? "+" : "-"}$${Math.abs(h.realizedPnlUsd).toFixed(2)}`}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-[#dbdee3]/50 text-[11.5px]">
                        {h.closedAt}
                      </td>
                      <td className="py-2.5 px-4 text-right font-sans">
                        <span className="px-1.5 py-0.5 rounded text-[10.5px] bg-white/[0.05] text-[#e8e8e6]/75">
                          {h.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#15171b] text-[#e8e8e6]">
      <Suspense fallback={null}>
        <SearchParamsTabSync onTab={setActiveTab} />
      </Suspense>
      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col">
        <TerminalHeader
          selectedSymbol={selectedSymbol}
          onSelectSymbol={handleSelectSymbol}
          usdcBalance={effectiveUsdcBalance}
          tokenBalance={onChain.tokenBalance}
          tokenSymbol={asset.tokenSymbol}
          isConnected={walletConnected}
        />

        <main
          key={selectedSymbol}
          className="flex-1 w-full max-w-[1300px] mx-auto px-2.5 md:px-6 lg:px-8 pt-4 md:pt-5 pb-20 md:pb-8"
        >
          {/* Asset Header + Sober Long | Buy & Short | Sell */}
          <div className="flex items-center justify-between gap-2 md:gap-4 pl-0 md:pl-[17px] animate-reveal-1">
            <div className="flex items-center gap-2.5 md:gap-3 min-w-0 flex-1">
              <AssetIcon symbol={asset.ticker} />
              <div className="min-w-0">
                <h1 className="text-[17px] md:text-[22px] font-semibold tracking-tight leading-snug text-[#f1f3f5] truncate">
                  {yahooQuery.data?.profile?.longName ?? asset.companyName}
                </h1>
                <div className="text-[11px] md:text-[11.5px] text-[#dbdee3]/50 mt-0.5 flex items-center gap-1.5 truncate">
                  <span>{asset.ticker}</span>
                  <span>·</span>
                  <span>{asset.exchange}</span>
                  <span>·</span>
                  <span className="text-[#dbdee3]/75">{asset.tokenSymbol} (Base)</span>
                </div>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                disabled={!longEnabled}
                onClick={() => {
                  setDrawerSide("long");
                  document
                    .getElementById("order-panel")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                title={!longEnabled ? "LONG disabled on this analytics market" : "Open LONG"}
                className={`inline-flex items-center justify-center px-3.5 h-[30px] md:px-4 md:h-[34px] rounded-lg text-[12px] md:text-[13px] font-medium tracking-[-0.01em] bg-[#549e55] text-[#f3f5f4] transition-all whitespace-nowrap ${
                  !longEnabled
                    ? "opacity-35 cursor-not-allowed"
                    : drawerSide === "long"
                    ? "hover:bg-[#4b8e4c] opacity-100 cursor-pointer"
                    : "hover:bg-[#4b8e4c] opacity-50 hover:opacity-85 cursor-pointer"
                }`}
              >
                <span>Long</span>
                <span className="mx-1 md:mx-1.5 text-white/35 font-normal">|</span>
                <span>Buy</span>
              </button>
              <button
                type="button"
                disabled={!shortEnabled}
                onClick={() => {
                  setDrawerSide("short");
                  document
                    .getElementById("order-panel")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                title={!shortEnabled ? "SHORT disabled at launch" : "Open SHORT"}
                className={`inline-flex items-center justify-center px-3.5 h-[30px] md:px-4 md:h-[34px] rounded-lg text-[12px] md:text-[13px] font-medium tracking-[-0.01em] bg-[#db6973] text-[#f5f3f3] transition-all whitespace-nowrap ${
                  !shortEnabled
                    ? "opacity-30 cursor-not-allowed"
                    : drawerSide === "short"
                    ? "hover:bg-[#c75d66] opacity-100 cursor-pointer"
                    : "hover:bg-[#c75d66] opacity-50 hover:opacity-85 cursor-pointer"
                }`}
              >
                <span>Short</span>
                <span className="mx-1 md:mx-1.5 text-white/35 font-normal">|</span>
                <span>Sell</span>
              </button>
            </div>
          </div>

          {/* Navigation Tabs with Sliding Underline */}
          <div className="relative mt-4 md:mt-5 border-b border-[#dbdee3]/[0.08] flex items-center gap-5 overflow-x-auto pl-0 md:pl-[17px] animate-reveal-2">
            {TABS.map((tab) => (
              <button
                key={tab}
                ref={(el) => {
                  tabRefs.current[tab] = el;
                }}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`pb-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer flex items-center gap-1.5 ${
                  activeTab === tab
                    ? "text-[#f1f3f5]"
                    : "text-[#dbdee3]/55 hover:text-[#dbdee3]"
                }`}
              >
                <span>{tab}</span>
                {tab === "Positions" && positions.length + orders.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10.5px] bg-[#dbdee3]/[0.09] text-[#dbdee3]/80 font-mono-num">
                    {positions.length + orders.length}
                  </span>
                )}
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
                  <div className="space-y-5">
                    <div className="animate-reveal-3">
                      <LightweightStockChart
                        asset={asset}
                        timeframe={timeframe}
                        onTimeframeChange={setTimeframe}
                        chartType={chartType}
                        onChartTypeChange={setChartType}
                        candles={geckoQuery.data}
                        candlesLoading={geckoQuery.isLoading}
                        candlesError={geckoQuery.isError}
                        dex={dexQuery.data}
                        oracle={oracleQuery.data}
                        yahoo={yahooQuery.data}
                        totalSupply={onChain.totalSupply}
                      />
                    </div>
                    <div className="animate-reveal-4 hidden md:block">{renderTradePanel()}</div>
                  </div>
                )}

                {activeTab === "Financials" && (
                  <div className="space-y-4">
                    <FinancialsTab ticker={asset.ticker} />
                    <EarningsTab ticker={asset.ticker} />
                    <HoldersTab ticker={asset.ticker} />
                  </div>
                )}

                {activeTab === "Historical Data" && <HistoricalDataTab asset={asset} />}

                {activeTab === "Analysis" && (
                  <AnalysisTab
                    ticker={asset.ticker}
                    tokenSymbol={asset.tokenSymbol}
                    currentPrice={yahooQuery.data?.quote?.regularMarketPrice ?? livePrice}
                    dex={dexQuery.data}
                    oracle={oracleQuery.data}
                  />
                )}

                {activeTab === "Positions" && renderTradePanel()}
              </div>
            </div>

            <div
              ref={rightColRef}
              className={`space-y-4 ${
                stickyState.target === "right" ? "xl:sticky self-start" : ""
              }`}
              style={
                stickyState.target === "right"
                  ? { top: `${stickyState.top}px` }
                  : undefined
              }
            >
              <div
                id="order-panel"
                ref={orderPanelRef}
                className="animate-reveal-4 scroll-mt-14"
              >
                {(() => {
                  const existingLongPos = positions.find(
                    (p) => p.symbol === asset.ticker && p.side === "long" && p.owner === onChain.address
                  );
                  const embeddedLong = positions.find(
                    (p) => p.symbol === asset.ticker && p.side === "long" && p.owner === embeddedAddress
                  );
                  const riskNum = oracleQuery.data?.riskPrice ?? null;
                  const clNum = oracleQuery.data?.primary?.price ?? null;
                  const riskPrice18Raw =
                    riskNum != null && riskNum > 0
                      ? parseUnits(riskNum.toFixed(18), 18)
                      : null;
                  const chainlinkPrice18Raw =
                    clNum != null && clNum > 0
                      ? parseUnits(clNum.toFixed(18), 18)
                      : null;
                  const availableBalanceRaw =
                    effectiveUsdcBalance != null
                      ? parseUnits(Math.max(0, effectiveUsdcBalance).toFixed(6), 6)
                      : null;
                  return (
                    <OrderPanel
                      ticker={asset.ticker}
                      tokenSymbol={asset.tokenSymbol}
                      side={drawerSide}
                      onSideChange={setDrawerSide}
                      poolPrice={dexQuery.data?.priceUsd ?? oracleQuery.data?.riskPrice ?? null}
                      riskPrice18Raw={riskPrice18Raw}
                      chainlinkPrice18Raw={chainlinkPrice18Raw}
                      availableBalanceRaw={availableBalanceRaw}
                      availableVaultLiquidityRaw={vaultLiquidity.availableLiquidityUsdcRaw}
                      availableSharesForShortRaw={tradingAsset.availableSharesForShortRaw}
                      totalLongSharesRaw={tradingAsset.totalLongSharesRaw}
                      totalBorrowedSharesRaw={tradingAsset.totalBorrowedSharesRaw}
                      embeddedLong={embeddedLong}
                      existingLongSharesRaw={existingLongPos?.rawShares}
                      existingLongDebtUsdcRaw={existingLongPos?.rawDebtUsdc}
                      isConnected={walletConnected}
                      marketParams={marketParams}
                      txStage={tx.stage}
                      txHash={tx.txHash}
                      txError={tx.errorMsg}
                      onSubmitOrder={handleOrderPanelSubmit}
                      onLongConfirmed={onLongConfirmed}
                    />
                  );
                })()}
              </div>
              <div className="animate-reveal-5">
                <AvailablePairsCard
                  activeTicker={selectedSymbol}
                  onSelectTicker={handleSelectSymbol}
                />
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Floating Long / Short Buttons (no background bar, 100% opaque buttons) */}
      <div
        className={`md:hidden fixed bottom-3 left-2.5 right-2.5 z-30 grid grid-cols-2 gap-2.5 bg-transparent transition-all duration-200 ${
          isOrderPanelVisible
            ? "opacity-0 pointer-events-none translate-y-3"
            : "opacity-100 translate-y-0"
        }`}
      >
        <button
          type="button"
          disabled={!longEnabled}
          onClick={() => {
            setDrawerSide("long");
            document
              .getElementById("order-panel")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className={`h-[42px] rounded-xl text-[13px] font-medium shadow-[0_8px_24px_rgba(0,0,0,0.6)] flex items-center justify-center transition-transform ${
            !longEnabled
              ? "bg-[#2e4a30] text-[#c8d8c9] cursor-not-allowed"
              : "bg-[#549e55] text-[#f3f5f4] active:scale-[0.98] cursor-pointer"
          }`}
        >
          <span>Long</span>
          <span className="mx-1.5 text-white/40 font-normal">|</span>
          <span>Buy</span>
        </button>
        <button
          type="button"
          disabled={!shortEnabled}
          onClick={() => {
            setDrawerSide("short");
            document
              .getElementById("order-panel")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className={`h-[42px] rounded-xl text-[13px] font-medium shadow-[0_8px_24px_rgba(0,0,0,0.6)] flex items-center justify-center transition-transform ${
            !shortEnabled
              ? "bg-[#5a2f34] text-[#e6c7ca] cursor-not-allowed"
              : "bg-[#db6973] text-[#f5f3f3] active:scale-[0.98] cursor-pointer"
          }`}
        >
          <span>Short</span>
          <span className="mx-1.5 text-white/40 font-normal">|</span>
          <span>Sell</span>
        </button>
      </div>

      <TradingDrawer
        open={drawerOpen}
        initialSide={drawerSide}
        ticker={asset.ticker}
        companyName={asset.companyName}
        tokenSymbol={asset.tokenSymbol}
        livePrice={livePrice}
        availableBalance={effectiveUsdcBalance}
        onClose={() => setDrawerOpen(false)}
        onSubmitOrder={handleDrawerSubmit}
      />
    </div>
  );
}
