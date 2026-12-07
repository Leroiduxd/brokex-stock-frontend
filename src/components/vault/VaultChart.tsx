"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  createChart,
  AreaSeries,
  ColorType,
  LineStyle,
  type IChartApi,
  type Time,
} from "lightweight-charts";
import { ArrowUpRight } from "lucide-react";
import { BrokexLoader } from "../BrokexLoader";
import { useVaultHistoryApi } from "../../hooks/useBrokexLiveData";
import { fromUnits } from "../../lib/brokexApi";
import {
  type VaultMetricMode,
  type VaultPeriod,
  type VaultSummary,
} from "../../data/vaultData";

const MODES: VaultMetricMode[] = ["LP Price", "Utilization", "TVL"];
const PERIODS: VaultPeriod[] = ["24H", "7D", "30D", "90D", "ALL"];

interface VaultChartProps {
  summary: VaultSummary;
}

function fmtUsdCompact(v: number) {
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}k`;
  return `$${v.toFixed(2)}`;
}

export function VaultChart({ summary }: VaultChartProps) {
  const [mode, setMode] = useState<VaultMetricMode>("LP Price");
  const [period, setPeriod] = useState<VaultPeriod>("30D");
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const [chartReady, setChartReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  const interval = period === "24H" || period === "7D" ? "1h" : "1d";
  const historyQuery = useVaultHistoryApi(period, interval);

  const seriesData = useMemo(() => {
    const raw = historyQuery.data;
    if (!raw) return [];

    if (mode === "LP Price") {
      const seen = new Set<number>();
      return [...(raw.lpPriceHistory ?? [])]
        .map((p) => ({
          time: Number(p.timestamp),
          value: fromUnits(p.lp_price_18, 18) ?? 1,
        }))
        .sort((a, b) => a.time - b.time)
        .filter((pt) => {
          if (seen.has(pt.time)) return false;
          seen.add(pt.time);
          return true;
        });
    }

    const seen = new Set<number>();
    return [...(raw.metrics ?? [])]
      .map((m) => ({
        time: Number(m.bucket_ts),
        value:
          mode === "Utilization"
            ? Number(m.utilization_bps ?? 0) / 100
            : fromUnits(m.total_assets_usdc, 6) ?? 0,
      }))
      .sort((a, b) => a.time - b.time)
      .filter((pt) => {
        if (seen.has(pt.time)) return false;
        seen.add(pt.time);
        return true;
      });
  }, [historyQuery.data, mode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || seriesData.length === 0) return;

    const lineColor = mode === "Utilization" ? "#e8e8e6" : "#549e55";
    const topColor =
      mode === "Utilization"
        ? "rgba(232, 232, 230, 0.22)"
        : "rgba(84, 158, 85, 0.28)";
    const bottomColor =
      mode === "Utilization"
        ? "rgba(232, 232, 230, 0.0)"
        : "rgba(84, 158, 85, 0.0)";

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
        scaleMargins: { top: 0.14, bottom: 0.14 },
      },
      rightPriceScale: {
        visible: false,
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        fixLeftEdge: true,
        fixRightEdge: true,
        rightOffset: 0,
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

    const areaSeries = chart.addSeries(AreaSeries, {
      priceScaleId: "left",
      lineColor,
      topColor,
      bottomColor,
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      priceFormat:
        mode === "LP Price"
          ? { type: "price", precision: 4, minMove: 0.0001 }
          : mode === "Utilization"
          ? { type: "percent", precision: 1, minMove: 0.1 }
          : { type: "volume" },
    });

    areaSeries.setData(
      seriesData.map((p) => ({ time: p.time as Time, value: p.value }))
    );

    chart.subscribeCrosshairMove((param) => {
      if (!param.time || !param.seriesData) {
        setHoverValue(null);
        return;
      }
      const pt = param.seriesData.get(areaSeries) as { value?: number } | undefined;
      setHoverValue(typeof pt?.value === "number" ? pt.value : null);
    });

    if (seriesData.length >= 2) {
      chart.timeScale().setVisibleLogicalRange({
        from: 0.5,
        to: seriesData.length - 1.5,
      });
    } else {
      chart.timeScale().fitContent();
    }
    chartRef.current = chart;
    const rafId = requestAnimationFrame(() => setChartReady(true));

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
        if (seriesData.length >= 2) {
          chart.timeScale().setVisibleLogicalRange({
            from: 0.5,
            to: seriesData.length - 1.5,
          });
        } else {
          chart.timeScale().fitContent();
        }
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      chart.remove();
      chartRef.current = null;
    };
  }, [seriesData, mode]);

  const activeHeadline = useMemo(() => {
    if (hoverValue != null) {
      if (mode === "LP Price") return `$${hoverValue.toFixed(4)}`;
      if (mode === "Utilization") return `${hoverValue.toFixed(1)}%`;
      return fmtUsdCompact(hoverValue);
    }
    if (mode === "LP Price") return `$${summary.lpPrice.toFixed(4)}`;
    if (mode === "Utilization") return `${summary.utilizationPct.toFixed(1)}%`;
    return fmtUsdCompact(summary.tvlUsd);
  }, [hoverValue, mode, summary]);

  const secondaryRows = [
    { label: "Vault TVL (NAV)", value: fmtUsdCompact(summary.tvlUsd) },
    { label: "Vault Utilization", value: `${summary.utilizationPct.toFixed(1)}%` },
    { label: "Available Liquidity", value: fmtUsdCompact(summary.availableLiquidityUsd) },
    { label: "Total LP Supply", value: `${(summary.totalLpSupply / 1e6).toFixed(2)}M brkUSDC` },
    { label: "Net Deposits (30D)", value: `+${fmtUsdCompact(summary.netDeposits30dUsd)}` },
    { label: "Cumulative Return", value: `+${summary.cumulativeReturnPct.toFixed(2)}%` },
    { label: "Pool Fee", value: "0.06%" },
    { label: "Max Utilization", value: "85.0%" },
    { label: "Reserve Asset", value: "USDC (Base)" },
  ];

  return (
    <section className="rounded-xl bg-[#1b1d21] overflow-hidden">
      {/* Top 2-Column Highlight Strip: horizontal swipe on mobile (no scrollbar), 2-col grid on PC */}
      <div className="overflow-x-auto no-scrollbar border-b border-white/[0.07]">
        <div className="flex md:grid md:grid-cols-2 divide-x divide-white/[0.07] min-w-max md:min-w-0">
          <div className="px-4 py-2.5 shrink-0 md:shrink">
            <div className="flex items-baseline gap-2.5 flex-wrap font-mono-num">
              <span className="text-[16px] font-medium text-[#e8e8e6]">
                {activeHeadline}
              </span>
              {mode === "LP Price" && (
                <span className="inline-flex items-center gap-0.5 text-[13px] font-medium text-[#549e55]">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>+{summary.lpPriceChange30dPct.toFixed(2)}% (30D)</span>
                </span>
              )}
            </div>
            <p className="font-sans font-normal text-[11px] text-[#e8e8e6]/45 mt-0.5 whitespace-nowrap">
              {mode === "LP Price"
                ? "brkUSDC Index Price · Base Vault"
                : mode === "Utilization"
                ? "Active Open Interest / Vault TVL"
                : "Total Value Locked (USDC)"}
            </p>
          </div>

          <div className="px-4 py-2.5 shrink-0 md:shrink">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-[16px] font-medium font-mono-num text-[#e8e8e6]">
                {summary.apyPct.toFixed(2)}%
              </span>
              <span className="font-sans font-normal text-[12px] text-[#e8e8e6]/50 whitespace-nowrap">
                +{summary.cumulativeReturnPct.toFixed(2)}% cumulative
              </span>
            </div>
            <p className="font-sans font-normal text-[11px] text-[#e8e8e6]/45 mt-0.5 whitespace-nowrap">
              Estimated Yield · Fees &amp; PnL Share
            </p>
          </div>
        </div>
      </div>

      {/* Chart Area with Switch & Period Controls */}
      <div className="bg-[#1b1d21] relative">
        <div
          className="chart-dot-bg absolute pointer-events-none"
          style={{ left: "52px", right: 0, top: 0, bottom: "26px" }}
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3.5 pt-2.5 pb-1">
          <div className="inline-flex items-center rounded-lg bg-[#1b1d21] border border-white/[0.07] p-0.5">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setHoverValue(null);
                }}
                className={`px-2.5 py-0.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                  mode === m
                    ? "bg-[#2a2c2c] text-[#e8e8e6] shadow-sm"
                    : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-lg bg-[#15171b] border border-white/[0.07] p-0.5">
            {PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPeriod(p);
                  setHoverValue(null);
                }}
                className={`px-2 py-0.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                  period === p
                    ? "bg-[#27292d] text-[#e8e8e6]"
                    : "text-[#e8e8e6]/55 hover:text-[#e8e8e6]"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full h-[285px]">
          {!chartReady && (
            <div className="absolute inset-0 z-10 flex items-center justify-center">
              <BrokexLoader size={64} />
            </div>
          )}
          <div
            ref={containerRef}
            onMouseEnter={() => {
              if (!chartReady) setChartReady(true);
            }}
            className={`w-full h-[285px] ${
              chartReady ? "animate-chart-in" : "opacity-0"
            }`}
          />
        </div>
      </div>

      {/* Attached 3x3 Stats Table (60% per column on mobile = 180%, 40% on PC = 120%, hidden scrollbar) */}
      <div className="border-t border-white/[0.07] overflow-x-auto no-scrollbar">
        <div className="bg-white/[0.06] grid grid-cols-3 gap-px w-[180%] md:w-[120%]">
          {secondaryRows.map((row) => (
            <div
              key={row.label}
              className="bg-[#1b1d21] px-3.5 py-2 flex items-center justify-between gap-2 text-[12px] min-w-0"
            >
              <span className="text-[#e8e8e6]/55 whitespace-nowrap">{row.label}</span>
              <span className="font-mono-num font-medium text-[#e8e8e6] whitespace-nowrap">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
