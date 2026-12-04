"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Search, Wallet, ChevronRight } from "lucide-react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { SUPPORTED_ASSETS, type SupportedTicker } from "../config/assets";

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
      <div className="w-full max-w-[1300px] mx-auto h-full px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Left: Breadcrumb + Search Bar */}
        <div className="flex items-center gap-6 flex-1 min-w-0 pl-[17px]">
          <div className="flex items-center gap-1.5 text-[12.5px] shrink-0">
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

          <div ref={containerRef} className="relative w-full max-w-[340px]">
            <div className="flex items-center gap-2 h-[32px] px-3 rounded-lg bg-[#1b1d21] border border-white/[0.08] focus-within:border-white/[0.22] transition-colors">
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
                className="w-full bg-transparent text-[12.5px] text-[#dbdee3] placeholder:text-[#dbdee3]/40 focus:outline-none"
              />
            </div>

            {open && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-[#1b1d21] border border-[#dbdee3]/[0.12] shadow-[0_12px_36px_rgba(0,0,0,0.6)] overflow-hidden z-40">
                {filtered.length === 0 ? (
                  <div className="px-3.5 py-2.5 text-[12.5px] text-[#dbdee3]/50">
                    No tokenized stock found
                  </div>
                ) : (
                  filtered.map((a) => (
                    <button
                      key={a.ticker}
                      type="button"
                      onClick={() => {
                        onSelectSymbol(a.ticker);
                        setQuery("");
                        setOpen(false);
                      }}
                      className={`w-full px-3.5 py-2 flex items-center justify-between text-left hover:bg-[#dbdee3]/[0.05] transition-colors cursor-pointer ${
                        a.ticker === selectedSymbol ? "bg-[#dbdee3]/[0.04]" : ""
                      }`}
                    >
                      <div>
                        <div className="text-[12.5px] font-medium text-[#dbdee3]">
                          {a.ticker}{" "}
                          <span className="text-[11px] text-[#dbdee3]/45 font-mono-num">
                            ({a.tokenSymbol})
                          </span>
                        </div>
                        <div className="text-[11px] text-[#dbdee3]/50">
                          {a.companyName}
                        </div>
                      </div>
                      <span className="text-[11px] text-[#dbdee3]/45 font-mono-num">
                        {a.dexName} · Base
                      </span>
                    </button>
                  ))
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
