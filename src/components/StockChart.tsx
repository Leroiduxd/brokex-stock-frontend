"use client";

import { useState, useMemo } from "react";
import { Plus } from "lucide-react";
import { AAPL_QUOTE, CHART_DATA, type Timeframe } from "../data/aaplData";

const TIMEFRAMES: Timeframe[] = ["1D", "5D", "1M", "6M", "YTD", "1Y", "5Y", "MAX"];

function formatFrPrice(val: number) {
  return val.toFixed(2).replace(".", ",") + " $US";
}

export function StockChart() {
  const [tf, setTf] = useState<Timeframe>("1D");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const series = CHART_DATA[tf];
  const points = series.points;

  const { minPrice, maxPrice, linePath, areaPath, prevCloseY, coords } = useMemo(() => {
    const prices = points.map((p) => p.price);
    const min = Math.min(...prices, series.prevClose);
    const max = Math.max(...prices, series.prevClose);
    const pad = (max - min) * 0.12 || 1;
    const lo = min - pad;
    const hi = max + pad;

    const width = 680;
    const height = 230;
    const padLeft = 8;
    const padRight = 52;
    const padTop = 14;
    const padBottom = 26;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const pts = points.map((p, i) => {
      const x = padLeft + (i / Math.max(points.length - 1, 1)) * plotW;
      const y = padTop + ((hi - p.price) / (hi - lo)) * plotH;
      return { ...p, x, y };
    });

    const dLine = pts
      .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
      .join(" ");

    const lastPt = pts[pts.length - 1];
    const firstPt = pts[0];
    const dArea = `${dLine} L${lastPt.x.toFixed(1)},${(padTop + plotH).toFixed(1)} L${firstPt.x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`;

    const refY = padTop + ((hi - series.prevClose) / (hi - lo)) * plotH;

    return {
      minPrice: lo,
      maxPrice: hi,
      linePath: dLine,
      areaPath: dArea,
      prevCloseY: refY,
      coords: pts,
    };
  }, [points, series.prevClose]);

  const activePoint = hoverIdx !== null ? coords[hoverIdx] : null;
  const isOverallPositive =
    points[points.length - 1].price >= series.prevClose;
  const strokeColor = isOverallPositive ? "#549e55" : "#db6973";

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const val = maxPrice - t * (maxPrice - minPrice);
    const y = 14 + t * (230 - 14 - 26);
    return { val: val.toFixed(1), y };
  });

  return (
    <div className="mt-4">
      {/* Price Header */}
      <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2 mb-3">
        <div>
          <div className="flex items-baseline gap-2.5">
            <span className="text-[32px] font-semibold tracking-tight font-mono-num text-[#ececec]">
              {activePoint ? formatFrPrice(activePoint.price) : formatFrPrice(AAPL_QUOTE.closePrice)}
            </span>
            <span className="text-[14px] font-medium font-mono-num text-[#db6973]">
              -2,81 (-0,79 %)
            </span>
          </div>
          <p className="text-[12px] text-[#9a9f9f] mt-0.5">
            {activePoint ? `${activePoint.time} · 1 déc.` : AAPL_QUOTE.closeTimeLabel}
          </p>
        </div>

        <div className="border-l border-white/[0.1] pl-6">
          <div className="flex items-baseline gap-2">
            <span className="text-[20px] font-semibold font-mono-num text-[#ececec]">
              {formatFrPrice(AAPL_QUOTE.afterHoursPrice)}
            </span>
            <span className="text-[13px] font-medium font-mono-num text-[#549e55]">
              +0,88 (+0,25 %)
            </span>
          </div>
          <p className="text-[12px] text-[#9a9f9f] mt-0.5">
            {AAPL_QUOTE.afterHoursTimeLabel}
          </p>
        </div>
      </div>

      {/* SVG Chart */}
      <div
        className="relative w-full select-none"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <svg
          viewBox="0 0 680 230"
          className="w-full h-[230px] overflow-visible"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * 680;
            let closest = 0;
            let bestDist = Infinity;
            coords.forEach((pt, idx) => {
              const d = Math.abs(pt.x - relX);
              if (d < bestDist) {
                bestDist = d;
                closest = idx;
              }
            });
            setHoverIdx(closest);
          }}
        >
          <defs>
            <linearGradient id="aaplGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines + Y-axis labels */}
          {yTicks.map((tk, i) => (
            <g key={i}>
              <line
                x1={8}
                y1={tk.y}
                x2={628}
                y2={tk.y}
                stroke="rgba(255,255,255,0.05)"
                strokeWidth="1"
              />
              <text
                x={634}
                y={tk.y + 4}
                fill="#6f7474"
                fontSize="11"
                className="font-mono-num"
              >
                {tk.val}
              </text>
            </g>
          ))}

          {/* Previous close dotted line */}
          <line
            x1={8}
            y1={prevCloseY}
            x2={628}
            y2={prevCloseY}
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          {/* Area & Line */}
          <path d={areaPath} fill="url(#aaplGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Hover Crosshair */}
          {activePoint && (
            <g>
              <line
                x1={activePoint.x}
                y1={14}
                x2={activePoint.x}
                y2={204}
                stroke="rgba(255,255,255,0.25)"
                strokeWidth="1"
                strokeDasharray="2 3"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="4.5"
                fill={strokeColor}
                stroke="#191a1a"
                strokeWidth="2"
              />
            </g>
          )}

          {/* X-axis labels */}
          {coords
            .filter((_, i) => i % Math.max(1, Math.floor(coords.length / 5)) === 0 || i === coords.length - 1)
            .map((pt, i) => (
              <text
                key={i}
                x={pt.x}
                y={222}
                textAnchor="middle"
                fill="#6f7474"
                fontSize="11"
              >
                {pt.time}
              </text>
            ))}
        </svg>

        <div className="flex justify-end pr-12 -mt-2 mb-2">
          <span className="text-[11px] text-[#9a9f9f] font-mono-num">
            Clôture préc. : {formatFrPrice(series.prevClose)}
          </span>
        </div>
      </div>

      {/* Timeframe selector & Compare */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
        <div className="flex items-center gap-1">
          {TIMEFRAMES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setTf(item);
                setHoverIdx(null);
              }}
              className={`px-2.5 py-1 rounded-md text-[12.5px] font-medium transition-colors cursor-pointer ${
                tf === item
                  ? "bg-white/[0.11] text-[#ececec]"
                  : "text-[#9a9f9f] hover:text-[#ececec] hover:bg-white/[0.05]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[12.5px] font-medium text-[#9a9f9f] hover:text-[#ececec] border border-white/[0.1] hover:bg-white/[0.05] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Comparer</span>
        </button>
      </div>
    </div>
  );
}
