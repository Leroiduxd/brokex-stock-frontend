"use client";

import { useMemo } from "react";
import type { SupportedTicker } from "../../config/assets";
import {
  useStockAnalysts,
  useStockEarnings,
  useStockHistorical,
  useStockStatistics,
  type ChainlinkOracleResponse,
  type DexScreenerPairData,
} from "../../hooks/useMarketData";

function computeEma(values: number[], period: number): number | null {
  if (values.length < period) return null;
  const k = 2 / (period + 1);
  let ema = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
  }
  return ema;
}

function computeRsi(values: number[], period = 14): number | null {
  if (values.length <= period) return null;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    avgGain = (avgGain * (period - 1) + (diff > 0 ? diff : 0)) / period;
    avgLoss = (avgLoss * (period - 1) + (diff < 0 ? -diff : 0)) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function fmtPct(v: number | null | undefined, signed = true) {
  if (v == null || !Number.isFinite(v)) return "-";
  const prefix = signed && v >= 0 ? "+" : "";
  return `${prefix}${v.toFixed(2)}%`;
}

function fmtCompact(v: number | null | undefined) {
  if (v == null || !Number.isFinite(v)) return "-";
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}k`;
  return `$${v.toFixed(2)}`;
}

export function AnalysisTab({
  ticker,
  tokenSymbol,
  currentPrice,
  dex,
  oracle,
}: {
  ticker: SupportedTicker;
  tokenSymbol: string;
  currentPrice: number | null;
  dex?: DexScreenerPairData;
  oracle?: ChainlinkOracleResponse;
}) {
  const analystsQuery = useStockAnalysts(ticker);
  const statsQuery = useStockStatistics(ticker);
  const earningsQuery = useStockEarnings(ticker);
  const histQuery = useStockHistorical(ticker, "1Y", true);

  const a = analystsQuery.data;
  const stats = statsQuery.data;

  const validCandles = useMemo(
    () =>
      (histQuery.data?.candles ?? []).filter(
        (c): c is { date: string; open: number; high: number; low: number; close: number; volume: number | null } =>
          c.close != null && c.high != null && c.low != null
      ),
    [histQuery.data?.candles]
  );

  const perfAndTech = useMemo(() => {
    if (validCandles.length < 2) {
      return {
        perf1w: null,
        perf1m: null,
        perf3m: null,
        perf6m: null,
        perfYtd: null,
        perf1y: null,
        rsi14: null,
        macd: null,
        ema20: null,
        ema50: null,
        ema200: null,
        vwap: null,
        volatilityPct: null,
        high52w: null,
        low52w: null,
      };
    }

    const closes = validCandles.map((c) => c.close);
    const last = closes[closes.length - 1];
    const retAt = (lookback: number) => {
      if (closes.length <= lookback) return null;
      const base = closes[closes.length - 1 - lookback];
      return base > 0 ? ((last - base) / base) * 100 : null;
    };

    const currentYear = validCandles[validCandles.length - 1].date.slice(0, 4);
    const ytdFirst = validCandles.find((c) => c.date.startsWith(currentYear));
    const perfYtd =
      ytdFirst && ytdFirst.close > 0
        ? ((last - ytdFirst.close) / ytdFirst.close) * 100
        : null;

    const ema12 = computeEma(closes, 12);
    const ema26 = computeEma(closes, 26);
    const macd = ema12 != null && ema26 != null ? ema12 - ema26 : null;

    let pvSum = 0;
    let vSum = 0;
    for (const c of validCandles.slice(-30)) {
      const typical = (c.high + c.low + c.close) / 3;
      const vol = c.volume ?? 0;
      pvSum += typical * vol;
      vSum += vol;
    }
    const vwap = vSum > 0 ? pvSum / vSum : null;

    const logRets: number[] = [];
    for (let i = 1; i < closes.length; i++) {
      if (closes[i - 1] > 0 && closes[i] > 0) {
        logRets.push(Math.log(closes[i] / closes[i - 1]));
      }
    }
    const mean =
      logRets.length > 0
        ? logRets.reduce((s, x) => s + x, 0) / logRets.length
        : 0;
    const variance =
      logRets.length > 1
        ? logRets.reduce((s, x) => s + (x - mean) ** 2, 0) /
          (logRets.length - 1)
        : 0;
    const volatilityPct =
      logRets.length > 1 ? Math.sqrt(variance) * Math.sqrt(252) * 100 : null;

    return {
      perf1w: retAt(5),
      perf1m: retAt(21),
      perf3m: retAt(63),
      perf6m: retAt(126),
      perfYtd,
      perf1y: closes[0] > 0 ? ((last - closes[0]) / closes[0]) * 100 : null,
      rsi14: computeRsi(closes, 14),
      macd,
      ema20: computeEma(closes, 20),
      ema50: computeEma(closes, 50),
      ema200: computeEma(closes, 200),
      vwap,
      volatilityPct,
      high52w: Math.max(...validCandles.map((c) => c.high)),
      low52w: Math.min(...validCandles.map((c) => c.low)),
    };
  }, [validCandles]);

  const buyCount = (a?.breakdown.strongBuy ?? 0) + (a?.breakdown.buy ?? 0);
  const holdCount = a?.breakdown.hold ?? 0;
  const sellCount = (a?.breakdown.sell ?? 0) + (a?.breakdown.strongSell ?? 0);
  const totalRatings = Math.max(1, buyCount + holdCount + sellCount);

  const upsidePct =
    a?.targetMeanPrice != null && currentPrice != null && currentPrice > 0
      ? ((a.targetMeanPrice - currentPrice) / currentPrice) * 100
      : null;

  const poolPrice = dex?.priceUsd ?? null;
  const oraclePrice = oracle?.primary?.price ?? null;
  const spreadPct =
    poolPrice != null && oraclePrice != null && oraclePrice > 0
      ? ((poolPrice - oraclePrice) / oraclePrice) * 100
      : null;

  const nextEarnings = earningsQuery.data?.nextEarningsDate;

  const positives: string[] = [];
  const risks: string[] = [];
  if (stats?.operatingMargins != null && stats.operatingMargins > 0.15) {
    positives.push(`Operating margin at ${(stats.operatingMargins * 100).toFixed(1)}% (Yahoo Finance).`);
  }
  if (stats?.returnOnEquity != null && stats.returnOnEquity > 0.15) {
    positives.push(`Return on Equity (ROE) at ${(stats.returnOnEquity * 100).toFixed(1)}%.`);
  }
  if (upsidePct != null && upsidePct > 0) {
    positives.push(`Analyst mean target ($${a?.targetMeanPrice?.toFixed(2)}) implies +${upsidePct.toFixed(1)}% vs spot.`);
  }
  if (stats?.trailingPE != null && stats.trailingPE > 35) {
    risks.push(`Elevated trailing P/E multiple at ${stats.trailingPE.toFixed(1)}x.`);
  }
  if (perfAndTech.volatilityPct != null && perfAndTech.volatilityPct > 30) {
    risks.push(`Annualized 1Y realized volatility of ${perfAndTech.volatilityPct.toFixed(1)}%.`);
  }
  if (perfAndTech.rsi14 != null && perfAndTech.rsi14 > 70) {
    risks.push(`RSI(14) at ${perfAndTech.rsi14.toFixed(1)} indicates overbought short-term momentum.`);
  } else if (perfAndTech.rsi14 != null && perfAndTech.rsi14 < 30) {
    positives.push(`RSI(14) at ${perfAndTech.rsi14.toFixed(1)} indicates oversold technical zone.`);
  }

  return (
    <div className="space-y-4">
      {/* A. Performance Analysis */}
      <section className="rounded-xl bg-[#1b1d21] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-medium text-[#f1f3f5]">
            A. Performance Analysis ({ticker} Historical Candles)
          </h2>
          <span className="text-[11px] text-[#e8e8e6]/45">Source: Yahoo Finance</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 font-mono-num text-[12px]">
          {[
            ["1W", perfAndTech.perf1w],
            ["1M", perfAndTech.perf1m],
            ["3M", perfAndTech.perf3m],
            ["6M", perfAndTech.perf6m],
            ["YTD", perfAndTech.perfYtd],
            ["1Y", perfAndTech.perf1y],
          ].map(([label, val]) => {
            const num = val as number | null;
            return (
              <div key={String(label)} className="rounded-lg bg-[#15171b] p-2.5">
                <div className="font-sans text-[10.5px] text-[#e8e8e6]/50">{label}</div>
                <div
                  className={`font-medium mt-0.5 ${
                    num == null
                      ? "text-[#e8e8e6]/50"
                      : num >= 0
                      ? "text-[#549e55]"
                      : "text-[#db6973]"
                  }`}
                >
                  {fmtPct(num)}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* B. Valuation & C. Technical Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-xl bg-[#1b1d21] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-medium text-[#f1f3f5]">
              B. Valuation Analysis
            </h2>
            <span className="text-[11px] text-[#e8e8e6]/45">Yahoo Finance</span>
          </div>
          <div className="divide-y divide-white/[0.06] text-[12px]">
            {[
              ["Trailing P/E", stats?.trailingPE != null ? `${stats.trailingPE.toFixed(2)}x` : "-"],
              ["Forward P/E", stats?.forwardPE != null ? `${stats.forwardPE.toFixed(2)}x` : "-"],
              ["Price / Sales", stats?.priceToSales != null ? `${stats.priceToSales.toFixed(2)}x` : "-"],
              ["Price / Book", stats?.priceToBook != null ? `${stats.priceToBook.toFixed(2)}x` : "-"],
              ["PEG Ratio", stats?.pegRatio != null ? `${stats.pegRatio.toFixed(2)}` : "-"],
              [
                "Operating Margin",
                stats?.operatingMargins != null ? fmtPct(stats.operatingMargins * 100, false) : "-",
              ],
            ].map(([k, v]) => (
              <div key={k} className="py-1.5 flex justify-between">
                <span className="text-[#e8e8e6]/55">{k}</span>
                <span className="font-mono-num text-[#e8e8e6]">{v}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl bg-[#1b1d21] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-medium text-[#f1f3f5]">
              C. Technical Analysis (1Y Daily)
            </h2>
            <span className="text-[11px] text-[#e8e8e6]/45">Computed</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 divide-y divide-white/[0.06] text-[12px]">
            {[
              ["RSI (14)", perfAndTech.rsi14 != null ? perfAndTech.rsi14.toFixed(1) : "-"],
              ["MACD (12,26)", perfAndTech.macd != null ? perfAndTech.macd.toFixed(2) : "-"],
              ["EMA 20", perfAndTech.ema20 != null ? `$${perfAndTech.ema20.toFixed(2)}` : "-"],
              ["EMA 50", perfAndTech.ema50 != null ? `$${perfAndTech.ema50.toFixed(2)}` : "-"],
              ["EMA 200", perfAndTech.ema200 != null ? `$${perfAndTech.ema200.toFixed(2)}` : "-"],
              ["VWAP (30D)", perfAndTech.vwap != null ? `$${perfAndTech.vwap.toFixed(2)}` : "-"],
              [
                "1Y Volatility",
                perfAndTech.volatilityPct != null ? `${perfAndTech.volatilityPct.toFixed(1)}%` : "-",
              ],
              [
                "52W Range",
                perfAndTech.low52w != null && perfAndTech.high52w != null
                  ? `$${perfAndTech.low52w.toFixed(0)}–$${perfAndTech.high52w.toFixed(0)}`
                  : "-",
              ],
            ].map(([k, v]) => (
              <div key={k} className="py-1.5 flex justify-between gap-2">
                <span className="text-[#e8e8e6]/55">{k}</span>
                <span className="font-mono-num text-[#e8e8e6]">{v}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* D. Market Sentiment & E. On-Chain Market Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-xl bg-[#1b1d21] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-medium text-[#f1f3f5]">
              D. Market Sentiment &amp; Catalysts
            </h2>
            <span className="text-[11px] text-[#e8e8e6]/45">Yahoo Finance</span>
          </div>
          {a ? (
            <>
              <div className="flex items-baseline justify-between">
                <span className="text-[18px] font-semibold uppercase text-[#549e55]">
                  {a.recommendationKey ?? "-"}
                </span>
                <span className="font-mono-num text-[12px] text-[#e8e8e6]/70">
                  Target: ${a.targetMeanPrice?.toFixed(2) ?? "-"} ({fmtPct(upsidePct)})
                </span>
              </div>
              <div className="flex h-2 rounded-full overflow-hidden gap-0.5">
                <div style={{ width: `${(sellCount / totalRatings) * 100}%` }} className="bg-[#db6973]" />
                <div style={{ width: `${(holdCount / totalRatings) * 100}%` }} className="bg-[#e8e8e6]/40" />
                <div style={{ width: `${(buyCount / totalRatings) * 100}%` }} className="bg-[#549e55]" />
              </div>
              <div className="flex justify-between text-[11px] font-mono-num text-[#e8e8e6]/60">
                <span className="text-[#db6973]">Sell: {sellCount}</span>
                <span>Hold: {holdCount}</span>
                <span className="text-[#549e55]">Buy: {buyCount}</span>
              </div>
              <div className="pt-2 border-t border-white/[0.06] flex justify-between text-[11.5px]">
                <span className="text-[#e8e8e6]/55">Next Confirmed Earnings</span>
                <span className="font-mono-num text-[#e8e8e6]">
                  {nextEarnings ? new Date(nextEarnings).toLocaleDateString("en-US") : "-"}
                </span>
              </div>
            </>
          ) : (
            <div className="text-[12px] text-[#e8e8e6]/50">Analyst consensus unavailable (N/A)</div>
          )}
        </section>

        <section className="rounded-xl bg-[#1b1d21] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-medium text-[#f1f3f5]">
              E. On-Chain Market ({tokenSymbol} on Base)
            </h2>
            <span className="text-[11px] text-[#e8e8e6]/45">DexScreener · Chainlink</span>
          </div>
          <div className="divide-y divide-white/[0.06] text-[12px]">
            {[
              ["Aerodrome Pool Liquidity", fmtCompact(dex?.liquidityUsd)],
              ["24H Trading Volume", fmtCompact(dex?.volume?.h24)],
              [
                "24H Buys / Sells",
                dex?.txns?.h24 ? `${dex.txns.h24.buys} / ${dex.txns.h24.sells}` : "-",
              ],
              ["Pool Price", poolPrice != null ? `$${poolPrice.toFixed(2)}` : "-"],
              ["Oracle Price", oraclePrice != null ? `$${oraclePrice.toFixed(2)}` : "-"],
              ["Pool vs Oracle Spread", fmtPct(spreadPct)],
            ].map(([k, v]) => (
              <div key={k} className="py-1.5 flex justify-between">
                <span className="text-[#e8e8e6]/55">{k}</span>
                <span className="font-mono-num text-[#e8e8e6]">{v}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* F. Data-Driven Investment Overview */}
      <section className="rounded-xl bg-[#1b1d21] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-medium text-[#f1f3f5]">
            F. Investment Overview (Metric-Derived Synthesis)
          </h2>
          <span className="text-[11px] text-[#e8e8e6]/45">Non-AI · Traceable</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12px]">
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#549e55]">
              Observed Positive Factors
            </div>
            {positives.length > 0 ? (
              <ul className="space-y-1 text-[#e8e8e6]/75 list-disc pl-4">
                {positives.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            ) : (
              <p className="text-[#e8e8e6]/45">Insufficient positive quantitative signals available.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#db6973]">
              Valuation &amp; Risk Considerations
            </div>
            {risks.length > 0 ? (
              <ul className="space-y-1 text-[#e8e8e6]/75 list-disc pl-4">
                {risks.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            ) : (
              <p className="text-[#e8e8e6]/45">No elevated valuation or volatility flags detected in current feeds.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
