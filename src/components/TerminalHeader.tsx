"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Search, Wallet, ChevronRight } from "lucide-react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { SUPPORTED_ASSETS, type SupportedTicker } from "../config/assets";
import { useBrokexAssets } from "../hooks/useMarketData";
import { fromUnits } from "../lib/brokexApi";

function fmtCompact(v: number | null | undefined) {
  if (v == null || !Number.isFinite(v)) return "-";
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}k`;
  return `$${v.toFixed(0)}`;
}

interface TerminalHeaderProps {
  selectedSymbol: SupportedTicker;
  onSelectSymbol: (symbol: SupportedTicker) => void;
  usdcBalance: number | null;
  tokenBalance: number | null;
  tokenSymbol: string;
  isConnected: boolean;
  pageLabel?: string;
}

export function TerminalHeader({
  selectedSymbol,
  onSelectSymbol,
  usdcBalance,
  tokenBalance: _tokenBalance,
  tokenSymbol: _tokenSymbol,
  isConnected,
  pageLabel,
}: TerminalHeaderProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const assetsQuery = useBrokexAssets();
  const apiBySymbol = new Map(
    (assetsQuery.data ?? []).map((a) => [a.symbol, a])
  );

  const filtered = SUPPORTED_ASSETS.filter(
    (a) =>
      a.ticker.toLowerCase().includes(query.toLowerCase()) ||
      a.companyName.toLowerCase().includes(query.toLowerCase()) ||
      a.tokenSymbol.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-20 h-[48px] border-b border-white/[0.07] bg-[#15171b]/95 backdrop-blur-md">
      <div className="w-full max-w-[1300px] mx-auto h-full px-2.5 md:px-6 lg:px-8 flex items-center justify-between gap-2.5 md:gap-4">
        {/* Left: Mobile Logo / Desktop Breadcrumb + Search Bar */}
        <div className="flex items-center gap-2.5 md:gap-6 flex-1 min-w-0 pl-0 md:pl-[17px]">
          <Link
            href="/"
            title="Brokex"
            className="md:hidden w-7 h-7 rounded-lg flex items-center justify-center text-[#F1F3F5] shrink-0"
          >
            <svg
              viewBox="96 96 320 320"
              className="w-[20px] h-[20px]"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M256 96L128 222V336L184 270L256 96Z" fill="currentColor" />
              <path d="M252 162L208 256L252 350V162Z" fill="currentColor" />
              <path d="M260 162V350L304 256L260 162Z" fill="currentColor" />
              <path d="M256 416L384 290V176L328 242L256 416Z" fill="currentColor" />
            </svg>
          </Link>

          <div className="hidden md:flex items-center gap-1.5 text-[12.5px] shrink-0">
            <Link
              href="/"
              className="text-[#e8e8e6]/55 hover:text-[#e8e8e6] cursor-pointer transition-colors"
            >
              Brokex
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#e8e8e6]/30" />
            <span className="font-medium text-[#e8e8e6]">
              {pageLabel ?? selectedSymbol}
            </span>
          </div>

          <div ref={containerRef} className="relative w-full max-w-[340px] min-w-0">
            <div className="flex items-center gap-1.5 md:gap-2 h-[32px] px-2.5 md:px-3 rounded-lg bg-[#1b1d21] border border-white/[0.08] focus-within:border-white/[0.22] transition-colors">
              <Search className="w-3.5 h-3.5 text-[#dbdee3]/45 shrink-0" />
              <input
                type="text"
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOpen(true);
                }}
                placeholder="Search stocks, tickers (AAPL, NVDA, MSFT)"
                className="w-full min-w-0 bg-transparent text-[12px] md:text-[12.5px] text-[#dbdee3] placeholder:text-[#dbdee3]/40 focus:outline-none"
              />
            </div>

            {open && (
              <div className="fixed left-2.5 right-2.5 top-[52px] md:absolute md:left-0 md:right-0 md:top-auto md:mt-1.5 rounded-xl bg-[#1b1d21] border border-[#dbdee3]/[0.12] shadow-[0_12px_36px_rgba(0,0,0,0.6)] overflow-hidden z-40 max-h-[70vh] overflow-y-auto divide-y divide-white/[0.06]">
                {filtered.length === 0 ? (
                  <div className="px-3.5 py-2.5 text-[12.5px] text-[#dbdee3]/50">
                    No tokenized stock found
                  </div>
                ) : (
                  filtered.map((a) => {
                    const apiItem = apiBySymbol.get(a.tokenSymbol);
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
                        key={a.ticker}
                        type="button"
                        onClick={() => {
                          onSelectSymbol(a.ticker);
                          setQuery("");
                          setOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition-colors cursor-pointer ${
                          a.ticker === selectedSymbol ? "bg-white/[0.04]" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 overflow-hidden ${
                              a.logoBgWhite ? "bg-white p-0.5" : "bg-[#15171b]"
                            }`}
                          >
                            <img
                              src={a.logoUrl}
                              alt={a.tokenSymbol}
                              className={`w-full h-full ${
                                a.logoBgWhite ? "object-contain" : "object-cover"
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#f1f3f5] truncate">
                              <span>{a.tokenSymbol}</span>
                              {tradeable && (
                                <span className="text-[9.5px] font-mono-num px-1 py-0.2 rounded bg-[#549e55]/15 text-[#549e55]">
                                  LONG
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] font-mono-num text-[#e8e8e6]/45 truncate">
                              {liquidity != null || volume24h != null
                                ? `Liq ${fmtCompact(liquidity)} · Vol ${fmtCompact(volume24h)}`
                                : a.companyName}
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
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Wallet Dollar Balance + RainbowKit Connect Wallet */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden lg:flex items-center px-2.5 h-[32px] rounded-lg bg-[#1b1d21] border border-[#dbdee3]/[0.07]">
            <span className="text-[12.5px] font-medium font-mono-num text-[#dbdee3]">
              {isConnected
                ? usdcBalance != null
                  ? `$${usdcBalance.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`
                  : "-"
                : "-"}
            </span>
          </div>

          <ConnectButton.Custom>
            {({
              account,
              chain,
              openAccountModal,
              openChainModal,
              openConnectModal,
              mounted,
            }) => {
              const ready = mounted;
              const connected = ready && account && chain;

              if (!ready) {
                return (
                  <div className="h-[32px] w-[128px] rounded-lg bg-[#1b1d21] border border-[#dbdee3]/[0.08]" />
                );
              }

              if (!connected) {
                return (
                  <button
                    type="button"
                    onClick={openConnectModal}
                    className="inline-flex items-center px-3 h-[32px] rounded-lg text-[12.5px] font-medium bg-[#dbdee3] hover:bg-white text-[#101216] transition-colors cursor-pointer"
                  >
                    <span>Connect Wallet</span>
                  </button>
                );
              }

              if (chain.unsupported) {
                return (
                  <button
                    type="button"
                    onClick={openChainModal}
                    className="inline-flex items-center gap-1.5 px-3 h-[32px] rounded-lg text-[12.5px] font-medium bg-[#db6973] text-white transition-colors cursor-pointer"
                  >
                    Switch to Base
                  </button>
                );
              }

              return (
                <button
                  type="button"
                  onClick={openAccountModal}
                  className="inline-flex items-center gap-1.5 px-3 h-[32px] rounded-lg text-[12.5px] font-medium bg-[#212327] hover:bg-[#27292d] text-[#dbdee3] border border-[#dbdee3]/[0.12] transition-colors cursor-pointer"
                >
                  <Wallet className="w-3.5 h-3.5 text-[#549e55]" />
                  <span className="font-mono-num">{account.displayName}</span>
                </button>
              );
            }}
          </ConnectButton.Custom>
        </div>
      </div>
    </header>
  );
}
