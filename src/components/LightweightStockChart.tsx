"use client";

import { useEffect, useRef, useState } from "react";
import { BrokexLoader } from "./BrokexLoader";
import {
  createChart,
  AreaSeries,
  CandlestickSeries,
  HistogramSeries,
  ColorType,
  LineStyle,
  type IChartApi,
  type Time,
} from "lightweight-charts";
import {
  TrendingUp,
  CandlestickChart,
  ArrowDownRight,
  ArrowUpRight,
} from "lucide-react";
import type { TokenizedAssetConfig } from "../config/assets";
import {
  type ChartTimeframe,
  type ChainlinkOracleResponse,
  type DexScreenerPairData,
  type GeckoCandle,
  type YahooStockResponse,
} from "../hooks/useMarketData";

const TIMEFRAMES: ChartTimeframe[] = ["5m", "15m", "1H", "4H", "1D"];

function fmtUsd(val: number | null | undefined, digits = 2): string {
  if (val == null || Number.isNaN(val)) return "-";
  if (Math.abs(val) >= 1e12) return `$${(val / 1e12).toFixed(2)}T`;
  if (Math.abs(val) >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (Math.abs(val) >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
  if (Math.abs(val) >= 1e3)
    return `$${val.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  return `$${val.toFixed(digits)}`;
}

function fmtNum(val: number | null | undefined, digits = 2): string {
  if (val == null || Number.isNaN(val)) return "-";
  if (Math.abs(val) >= 1e6) return `${(val / 1e6).toFixed(2)}M`;
  return val.toFixed(digits);
}

function fmtAge(sec: number | null | undefined): string {
  if (sec == null) return "-";
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  return `${(sec / 3600).toFixed(1)}h ago`;
}

function getUsMarketSession(
  unixSec: number
): "Pre-market" | "After-hours" | "Extended Hours" | null {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(unixSec * 1000));

  const weekday = parts.find((p) => p.type === "weekday")?.value;
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);

  if (weekday === "Sat" || weekday === "Sun") return "Extended Hours";
  const mins = hour * 60 + minute;
  if (mins >= 9 * 60 + 30 && mins < 16 * 60) return null; // Regular market hours
  if (mins >= 4 * 60 && mins < 9 * 60 + 30) return "Pre-market";
  if (mins >= 16 * 60 && mins < 20 * 60) return "After-hours";
  return "Extended Hours";
}

function isUsMarketOpen(unixSec: number): boolean {
  return getUsMarketSession(unixSec) === null;
}

function formatEtTimestamp(unixSec: number): string {
  const d = new Date(unixSec * 1000);
  const dateStr = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
  return `${dateStr} UTC-5`;
}

interface TooltipState {
  candle: GeckoCandle;
  session: "Pre-market" | "After-hours" | "Extended Hours" | null;
  x: number;
  y: number;
}

interface ClosedBand {
  left: number;
  width: number;
}

interface LightweightStockChartProps {
  asset: TokenizedAssetConfig;
  timeframe: ChartTimeframe;
  onTimeframeChange: (tf: ChartTimeframe) => void;
  chartType?: "area" | "candles";
  onChartTypeChange?: (type: "area" | "candles") => void;
  candles: GeckoCandle[] | undefined;
  candlesLoading: boolean;
  candlesError: boolean;
  dex: DexScreenerPairData | undefined;
  oracle: ChainlinkOracleResponse | undefined;
  yahoo: YahooStockResponse | undefined;
  totalSupply: number | null;
}

export function LightweightStockChart({
  asset,
  timeframe,
  onTimeframeChange,
  chartType: controlledChartType,
  onChartTypeChange,
  candles,
  candlesLoading,
  candlesError,
  dex,
  oracle,
  yahoo,
  totalSupply,
}: LightweightStockChartProps) {
  const [internalChartType, setInternalChartType] = useState<"area" | "candles">("area");
  const chartType = controlledChartType ?? internalChartType;
  const setChartType = (next: "area" | "candles") => {
    setInternalChartType(next);
    onChartTypeChange?.(next);
  };
  const [statsTab, setStatsTab] = useState<"onchain" | "equity">("onchain");
  const [hoverPrice, setHoverPrice] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [closedBands, setClosedBands] = useState<ClosedBand[]>([]);
  const [plotLeftOffset, setPlotLeftOffset] = useState<number>(0);
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  const poolPrice = dex?.priceUsd ?? null;
  const change24h = dex?.priceChange?.h24 ?? null;
  const isPositive = change24h == null ? true : change24h >= 0;
  const lineColor = isPositive ? "#549e55" : "#db6973";

  const oraclePrice = oracle?.primary?.price ?? null;
  const spreadPct =
    poolPrice != null && oraclePrice != null && oraclePrice > 0
      ? ((poolPrice - oraclePrice) / oraclePrice) * 100
      : null;

  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container || !candles || candles.length === 0) return;

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "rgba(219, 222, 227, 0.42)",
        fontFamily: '"pplxSansMono", var(--font-mono), monospace',
        fontSize: 10.5,
        attributionLogo: false,
      },
      localization: {
        locale: "en-US",
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { visible: false },
      },
      leftPriceScale: {
        visible: true,
        borderVisible: false,
        scaleMargins: { top: 0.12, bottom: 0.24 },
      },
      rightPriceScale: {
        visible: false,
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        fixLeftEdge: true,
        fixRightEdge: true,
      },
      crosshair: {
        vertLine: {
          color: "rgba(219, 222, 227, 0.2)",
          style: LineStyle.Dashed,
          labelBackgroundColor: "#27292d",
        },
        horzLine: {
          color: "rgba(219, 222, 227, 0.2)",
          style: LineStyle.Dashed,
          labelBackgroundColor: "#27292d",
        },
      },
      width: container.clientWidth,
      height: 285,
    });

    // Volume histogram at bottom
    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "volume",
    });
    chart.priceScale("volume").applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });
    volumeSeries.setData(
      candles.map((c) => ({
        time: c.time as Time,
        value: c.volume,
        color:
          c.close >= c.open
            ? "rgba(84, 158, 85, 0.28)"
            : "rgba(219, 105, 115, 0.28)",
      }))
    );

    if (chartType === "area") {
      const areaSeries = chart.addSeries(AreaSeries, {
        priceScaleId: "left",
        lineColor,
        topColor: isPositive
          ? "rgba(84, 158, 85, 0.20)"
          : "rgba(219, 105, 115, 0.20)",
        bottomColor: "rgba(27, 29, 33, 0.0)",
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
      });

      areaSeries.setData(
        candles.map((c) => ({ time: c.time as Time, value: c.close }))
      );

      if (oraclePrice != null) {
        areaSeries.createPriceLine({
          price: oraclePrice,
          color: "rgba(32, 184, 205, 0.45)",
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: false,
          title: `Chainlink $${oraclePrice.toFixed(2)}`,
        });
      }

      chart.subscribeCrosshairMove((param) => {
        if (!param.time || !param.point) {
          setHoverPrice(null);
          setTooltip(null);
          return;
        }
        const t = Number(param.time);
        const matched = candles.find((c) => c.time === t);
        if (matched) {
          setHoverPrice(matched.close);
          setTooltip({
            candle: matched,
            session: getUsMarketSession(matched.time),
            x: param.point.x,
            y: param.point.y,
          });
        } else {
          const pt = param.seriesData?.get(areaSeries) as { value?: number } | undefined;
          setHoverPrice(typeof pt?.value === "number" ? pt.value : null);
          setTooltip(null);
        }
      });
    } else {
      const candleSeries = chart.addSeries(CandlestickSeries, {
        priceScaleId: "left",
        upColor: "#549e55",
        downColor: "#db6973",
        borderVisible: false,
        wickUpColor: "#549e55",
        wickDownColor: "#db6973",
        priceLineVisible: false,
        lastValueVisible: false,
      });

      candleSeries.setData(
        candles.map((c) => ({
          time: c.time as Time,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }))
      );

      chart.subscribeCrosshairMove((param) => {
        if (!param.time || !param.point) {
          setHoverPrice(null);
          setTooltip(null);
          return;
        }
        const t = Number(param.time);
        const matched = candles.find((c) => c.time === t);
        if (matched) {
          setHoverPrice(matched.close);
          setTooltip({
            candle: matched,
            session: getUsMarketSession(matched.time),
            x: param.point.x,
            y: param.point.y,
          });
        } else {
          const pt = param.seriesData?.get(candleSeries) as
            | { close?: number }
            | undefined;
          setHoverPrice(typeof pt?.close === "number" ? pt.close : null);
          setTooltip(null);
        }
      });
    }

    chart.timeScale().fitContent();
    chartRef.current = chart;

    const computeClosedBands = () => {
      if (timeframe === "1D" && chartType === "candles") {
        setClosedBands([]);
        return;
      }
      const scaleWidth = chart.priceScale("left").width();
      const plotWidth = Math.max(0, container.clientWidth - scaleWidth);
      setPlotLeftOffset(scaleWidth);

      const ts = chart.timeScale();
      const coords = candles.map((c) => ts.timeToCoordinate(c.time as Time));
      const bands: ClosedBand[] = [];

      let runStart: number | null = null;
      for (let i = 0; i < candles.length; i++) {
        const closed = !isUsMarketOpen(candles[i].time);
        if (closed && runStart === null) {
          runStart = i;
        } else if (!closed && runStart !== null) {
          const prevX = runStart > 0 ? coords[runStart - 1] : null;
          const startX = coords[runStart];
          const endX = coords[i - 1];
          const nextX = coords[i];
          if (startX != null && endX != null) {
            const left = prevX != null ? (prevX + startX) / 2 : 0;
            const right = nextX != null ? (endX + nextX) / 2 : endX;
            const clampedL = Math.max(0, left);
            const clampedR = Math.min(plotWidth, right);
            if (clampedR > clampedL) {
              bands.push({ left: clampedL, width: clampedR - clampedL });
            }
          }
          runStart = null;
        }
      }

      if (runStart !== null) {
        const prevX = runStart > 0 ? coords[runStart - 1] : null;
        const startX = coords[runStart];
        const endX = coords[candles.length - 1];
        if (startX != null && endX != null) {
          const left = prevX != null ? (prevX + startX) / 2 : 0;
          const clampedL = Math.max(0, left);
          const clampedR = Math.min(plotWidth, Math.max(endX, plotWidth));
          if (clampedR > clampedL) {
            bands.push({ left: clampedL, width: clampedR - clampedL });
          }
        }
      }

      setClosedBands(bands);
    };

    requestAnimationFrame(computeClosedBands);
    chart.timeScale().subscribeVisibleTimeRangeChange(computeClosedBands);

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
        requestAnimationFrame(computeClosedBands);
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.timeScale().unsubscribeVisibleTimeRangeChange(computeClosedBands);
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, chartType, isPositive, lineColor, oraclePrice, timeframe]);

  const displayPrice = hoverPrice ?? poolPrice;

  const onChainMetrics = [
    { label: "Pool Liquidity (USD)", value: fmtUsd(dex?.liquidityUsd) },
    { label: "24h Volume", value: fmtUsd(dex?.volume?.h24) },
    {
      label: "24h Buys / Sells",
      value: dex?.txns?.h24
        ? `${dex.txns.h24.buys} / ${dex.txns.h24.sells}`
        : "-",
    },
    { label: "Vol 5m / 1h / 6h", value: `${fmtUsd(dex?.volume?.m5, 0)} / ${fmtUsd(dex?.volume?.h1, 0)} / ${fmtUsd(dex?.volume?.h6, 0)}` },
    { label: "Token FDV", value: fmtUsd(dex?.fdv) },
    {
      label: "Token Total Supply",
      value:
        totalSupply != null
          ? `${totalSupply.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${asset.tokenSymbol}`
          : "-",
    },
    {
      label: "Price Δ 5m / 1h",
      value:
        dex?.priceChange?.m5 != null && dex?.priceChange?.h1 != null
          ? `${dex.priceChange.m5 >= 0 ? "+" : ""}${dex.priceChange.m5.toFixed(2)}% / ${dex.priceChange.h1 >= 0 ? "+" : ""}${dex.priceChange.h1.toFixed(2)}%`
          : "-",
    },
    {
      label: "Price Δ 6h / 24h",
      value:
        dex?.priceChange?.h6 != null && dex?.priceChange?.h24 != null
          ? `${dex.priceChange.h6 >= 0 ? "+" : ""}${dex.priceChange.h6.toFixed(2)}% / ${dex.priceChange.h24 >= 0 ? "+" : ""}${dex.priceChange.h24.toFixed(2)}%`
          : "-",
    },
    {
      label: "Pool vs Oracle Spread",
      value:
        spreadPct != null
          ? `${spreadPct >= 0 ? "+" : ""}${spreadPct.toFixed(3)}%`
          : "-",
    },
  ];

  const yq = yahoo?.quote;
  const equityMetrics = [
    { label: "Equity Price (Yahoo)", value: fmtUsd(yq?.regularMarketPrice) },
    { label: "Equity Market Cap", value: fmtUsd(yq?.marketCap) },
    { label: "Open", value: fmtUsd(yq?.regularMarketOpen) },
    { label: "Trailing P/E", value: fmtNum(yq?.trailingPE) },
    { label: "Forward P/E", value: fmtNum(yq?.forwardPE) },
    { label: "EPS (TTM)", value: fmtUsd(yq?.epsTrailingTwelveMonths) },
    {
      label: "Day Range",
      value:
        yq?.regularMarketDayLow != null && yq?.regularMarketDayHigh != null
          ? `$${yq.regularMarketDayLow.toFixed(2)} - $${yq.regularMarketDayHigh.toFixed(2)}`
          : "-",
    },
    {
      label: "52W Range",
      value:
        yq?.fiftyTwoWeekLow != null && yq?.fiftyTwoWeekHigh != null
          ? `$${yq.fiftyTwoWeekLow.toFixed(2)} - $${yq.fiftyTwoWeekHigh.toFixed(2)}`
          : "-",
    },
    {
      label: "Dividend Yield",
      value:
        yq?.dividendYield != null
          ? `${(yq.dividendYield * 100).toFixed(2)}%`
          : "-",
    },
  ];

  const activeMetrics = statsTab === "onchain" ? onChainMetrics : equityMetrics;

  return (
    <section className="rounded-xl bg-[#1b1d21] overflow-hidden">
      {/* Top 2-Column Price Strip: On-Chain Pool (DexScreener) | Chainlink Reference (Desktop only) */}
      <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-white/[0.07] border-b border-white/[0.07]">
        <div className="px-4 py-2.5">
          <div className="flex items-baseline gap-2.5 flex-wrap font-mono-num">
            <span className="text-[16px] font-medium text-[#e8e8e6]">
              {displayPrice != null ? `$${displayPrice.toFixed(2)}` : "-"}
            </span>
            {change24h != null && (
              <span
                className={`inline-flex items-center gap-1 text-[13px] font-medium ${
                  isPositive ? "text-[#549e55]" : "text-[#db6973]"
                }`}
              >
                {isPositive ? (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5" />
                )}
                <span>
                  {isPositive ? "+" : ""}
                  {change24h.toFixed(2)}% (24h)
                </span>
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#e8e8e6]/45 mt-0.5">
            {asset.tokenSymbol} Pool · {asset.dexName} Base (DexScreener)
          </p>
        </div>

        <div className="px-4 py-2.5 hidden md:block">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-baseline gap-2.5 font-mono-num">
              <span className="text-[16px] font-medium text-[#e8e8e6]">
                {oraclePrice != null ? `$${oraclePrice.toFixed(2)}` : "-"}
              </span>
              {spreadPct != null && (
                <span className="text-[12px] text-[#e8e8e6]/60">
                  Spread: {spreadPct >= 0 ? "+" : ""}
                  {spreadPct.toFixed(2)}%
                </span>
              )}
            </div>
            {oracle?.primary && (
              <span
                className={`px-2 py-0.5 rounded text-[10.5px] font-medium border ${
                  oracle.primary.isFresh
                    ? "bg-white/[0.04] text-[#549e55]/80 border-white/[0.06]"
                    : "bg-white/[0.04] text-[#e8e8e6]/45 border-white/[0.06]"
                }`}
              >
                {oracle.primary.isFresh ? "Fresh" : "Stale"} ·{" "}
                {fmtAge(oracle.primary.ageSeconds)}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#e8e8e6]/45 mt-0.5">
            Chainlink Oracle (Base) ·{" "}
            {oracle?.primary?.updatedAt
              ? new Date(oracle.primary.updatedAt).toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "-"}
          </p>
        </div>
      </div>

      {/* Chart Canvas with Top Toolbar & Market-Hours / Closed-Hours Dotted Overlay */}
      <div className="bg-[#1b1d21] relative">
        {!candlesLoading && !candlesError && candles && candles.length > 0 && (
          <div
            className="absolute top-0 bottom-[26px] right-0 overflow-hidden pointer-events-none"
            style={{ left: `${plotLeftOffset + 4}px` }}
          >
            {closedBands.map((b, idx) => (
              <div
                key={idx}
                className="chart-dot-bg absolute top-0 bottom-0"
                style={{ left: `${b.left}px`, width: `${b.width}px` }}
              />
            ))}
          </div>
        )}

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3.5 pt-2.5 pb-1">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center rounded-lg bg-[#1b1d21] border border-white/[0.07] p-0.5">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => onTimeframeChange(tf)}
                  className={`px-2 py-0.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                    timeframe === tf
                      ? "bg-[#2a2c2c] text-[#e8e8e6] shadow-sm"
                      : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center rounded-lg bg-[#1b1d21] border border-white/[0.07] p-0.5">
              <button
                type="button"
                title="Line Chart"
                onClick={() => setChartType("area")}
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  chartType === "area"
                    ? "bg-[#2a2c2c] text-[#e8e8e6]"
                    : "text-[#e8e8e6]/50 hover:text-[#e8e8e6]"
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Candlestick Chart"
                onClick={() => setChartType("candles")}
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  chartType === "candles"
                    ? "bg-[#2a2c2c] text-[#e8e8e6]"
                    : "text-[#e8e8e6]/50 hover:text-[#e8e8e6]"
                }`}
              >
                <CandlestickChart className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg bg-[#1b1d21] border border-white/[0.07] p-0.5">
            <button
              type="button"
              onClick={() => setStatsTab("onchain")}
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                statsTab === "onchain"
                  ? "bg-[#2a2c2c] text-[#e8e8e6]"
                  : "text-[#e8e8e6]/50 hover:text-[#e8e8e6]"
              }`}
            >
              On-Chain ({asset.tokenSymbol})
            </button>
            <button
              type="button"
              onClick={() => setStatsTab("equity")}
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                statsTab === "equity"
                  ? "bg-[#2a2c2c] text-[#e8e8e6]"
                  : "text-[#e8e8e6]/50 hover:text-[#e8e8e6]"
              }`}
            >
              Equity ({asset.ticker})
            </button>
          </div>
        </div>

        <div className="relative w-full h-[285px]">
          {candlesLoading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5">
              <BrokexLoader size={64} />
            </div>
          )}
          {!candlesLoading && (candlesError || !candles || candles.length === 0) && (
            <div className="absolute inset-0 z-10 flex items-center justify-center text-[12.5px] text-[#e8e8e6]/45">
              OHLCV data unavailable (N/A)
            </div>
          )}
          <div
            ref={chartContainerRef}
            className={`relative z-10 w-full h-[285px] px-1 ${
              candlesLoading || candlesError || !candles?.length
                ? "hidden"
                : "animate-chart-in"
            }`}
          />

          {tooltip && (
            <div
              className="absolute z-20 pointer-events-none w-[198px] rounded-xl bg-[#202226]/95 backdrop-blur-md border border-white/[0.1] shadow-[0_10px_28px_rgba(0,0,0,0.55)] overflow-hidden text-[12px]"
              style={{
                left: `${
                  tooltip.x > (chartContainerRef.current?.clientWidth ?? 600) - 220
                    ? Math.max(12, tooltip.x - 212)
                    : tooltip.x + 14
                }px`,
                top: `${Math.min(Math.max(8, tooltip.y - 10), 115)}px`,
              }}
            >
              <div className="px-3 py-2 border-b border-white/[0.07]">
                <div className="font-medium text-[#e8e8e6]">
                  {formatEtTimestamp(tooltip.candle.time)}
                </div>
                {tooltip.session && (
                  <div className="text-[11.5px] text-[#e8e8e6]/55 mt-0.5">
                    {tooltip.session}
                  </div>
                )}
              </div>
              <div className="px-3 py-2 space-y-1 font-mono-num">
                <div className="flex items-center justify-between">
                  <span className="font-sans text-[#e8e8e6]/55">Close</span>
                  <span className="text-[#e8e8e6]">${tooltip.candle.close.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-sans text-[#e8e8e6]/55">Open</span>
                  <span className="text-[#e8e8e6]">${tooltip.candle.open.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-sans text-[#e8e8e6]/55">High</span>
                  <span className="text-[#e8e8e6]">${tooltip.candle.high.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-sans text-[#e8e8e6]/55">Low</span>
                  <span className="text-[#e8e8e6]">${tooltip.candle.low.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-sans text-[#e8e8e6]/55">Volume</span>
                  <span className="text-[#e8e8e6]">
                    {tooltip.candle.volume.toLocaleString("en-US", {
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Attached 3x3 Stats Table (40% per column = 120% width, horizontal scroll with hidden scrollbar) */}
      <div className="border-t border-white/[0.07] overflow-x-auto no-scrollbar">
        <div className="bg-white/[0.06] grid grid-cols-3 gap-px w-[120%]">
          {activeMetrics.map((m) => (
            <div
              key={m.label}
              className="bg-[#1b1d21] px-3.5 py-2 flex items-center justify-between gap-2 text-[12px]"
            >
              <span className="text-[#e8e8e6]/55 truncate">{m.label}</span>
              <span className="font-mono-num font-medium text-[#e8e8e6] whitespace-nowrap">
                {m.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
