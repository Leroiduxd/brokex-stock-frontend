"use client";

import {
  SUPPORTED_ASSETS,
  type SupportedTicker,
} from "../config/assets";
import { useBrokexAssets } from "../hooks/useMarketData";
import { fromUnits } from "../lib/brokexApi";

function fmtCompact(v: number | null | undefined) {
  if (v == null || !Number.isFinite(v)) return "-";
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}k`;
  return `$${v.toFixed(0)}`;
}

export function AvailablePairsCard({
  activeTicker,
  onSelectTicker,
}: {
  activeTicker: SupportedTicker;
  onSelectTicker: (ticker: SupportedTicker) => void;
}) {
  const assetsQuery = useBrokexAssets();
  const apiBySymbol = new Map(
    (assetsQuery.data ?? []).map((a) => [a.symbol, a])
  );

  const visiblePairs = SUPPORTED_ASSETS.filter(
    (a) => a.ticker !== activeTicker
  );

  return (
    <div className="rounded-xl bg-[#1b1d21] overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center justify-between">
        <span className="text-[12px] font-medium text-[#e8e8e6]">
          Available Pairs
        </span>
        <span className="text-[10.5px] font-mono-num text-[#e8e8e6]/45">
          {visiblePairs.length} markets
        </span>
      </div>

      <div className="divide-y divide-white/[0.06]">
        {visiblePairs.map((pair) => {
          const apiItem = apiBySymbol.get(pair.tokenSymbol);
          const dex = apiItem?.sources?.dexScreenerPair;
          const yahoo = apiItem?.sources?.yahooQuote;
          const aero = apiItem?.sources?.aerodromeOnChain;
          const aeroSpot = fromUnits(aero?.spot_price_18, 18);

          const price = dex?.price_usd ?? aeroSpot ?? yahoo?.price ?? null;
          const change24h = dex?.price_change_h24 ?? yahoo?.change_pct ?? null;
          const liquidity = dex?.liquidity_usd ?? null;
          const volume24h = dex?.volume_h24 ?? null;
          const isPositive = (change24h ?? 0) >= 0;
          const tradeable = apiItem?.brokexTrading?.availableForTrading ?? false;

          return (
            <button
              key={pair.tokenSymbol}
              type="button"
              onClick={() => onSelectTicker(pair.ticker)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-colors hover:bg-white/[0.03] cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 overflow-hidden ${
                    pair.logoBgWhite ? "bg-white p-0.5" : "bg-[#15171b]"
                  }`}
                >
                  <img
                    src={pair.logoUrl}
                    alt={pair.tokenSymbol}
                    className={`w-full h-full ${
                      pair.logoBgWhite ? "object-contain" : "object-cover"
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#f1f3f5] truncate">
                    <span>{pair.tokenSymbol}</span>
                    {tradeable && (
                      <span className="text-[9.5px] font-mono-num px-1 py-0.2 rounded bg-[#549e55]/15 text-[#549e55]">
                        LONG
                      </span>
                    )}
                  </div>
                  <div className="text-[10.5px] font-mono-num text-[#e8e8e6]/45 truncate">
                    {liquidity != null || volume24h != null
                      ? `Liq ${fmtCompact(liquidity)} · Vol ${fmtCompact(volume24h)}`
                      : tradeable
                      ? "Brokex Active"
                      : "Analytics"}
                  </div>
                </div>
              </div>

              <div className="text-right font-mono-num shrink-0">
                <div className="text-[12px] font-medium text-[#e8e8e6]">
                  {price != null ? `$${price.toFixed(2)}` : "-"}
                </div>
                <div
                  className={`text-[11px] ${
                    change24h == null
                      ? "text-[#e8e8e6]/40"
                      : isPositive
                      ? "text-[#549e55]"
                      : "text-[#db6973]"
                  }`}
                >
                  {change24h != null
                    ? `${isPositive ? "+" : ""}${change24h.toFixed(2)}%`
                    : "-"}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
