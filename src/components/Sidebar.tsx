"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CandlestickChart,
  LayoutGrid,
  Landmark,
  MoreHorizontal,
  Briefcase,
  Folder,
} from "lucide-react";

const TOP_ICONS = [
  { label: "Terminal", icon: CandlestickChart, href: "/" },
  { label: "Vault", icon: Landmark, href: "/vault" },
  { label: "Markets", icon: LayoutGrid, href: "/" },
];

const MID_ICONS = [
  { label: "Positions", icon: Briefcase, href: "/?tab=Positions" },
  { label: "Financials", icon: Folder, href: "/?tab=Financials" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [moreOpen]);

  return (
    <aside className="hidden md:flex flex-col items-center justify-between w-[56px] shrink-0 border-r border-white/[0.07] bg-[#15171b] h-screen sticky top-0 py-3 select-none z-30">
      <div className="flex flex-col items-center w-full">
        {/* Brokex Minimal Logo Mark */}
        <Link
          href="/"
          title="Brokex"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#F1F3F5] hover:bg-[#dbdee3]/[0.06] transition-colors mb-4"
        >
          <svg
            viewBox="96 96 320 320"
            className="w-[22px] h-[22px]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M256 96L128 222V336L184 270L256 96Z" fill="currentColor" />
            <path d="M252 162L208 256L252 350V162Z" fill="currentColor" />
            <path d="M260 162V350L304 256L260 162Z" fill="currentColor" />
            <path d="M256 416L384 290V176L328 242L256 416Z" fill="currentColor" />
          </svg>
        </Link>

        {/* Primary Icon Stack */}
        <nav className="flex flex-col items-center gap-1 w-full px-1.5">
          {TOP_ICONS.map(({ label, icon: Icon, href }) => {
            const isActive =
              (label === "Vault" && pathname === "/vault") ||
              (label === "Terminal" && pathname === "/");
            return (
              <Link
                key={label}
                href={href}
                title={label}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                  isActive
                    ? "bg-[#dbdee3]/[0.09] text-[#dbdee3]"
                    : "text-[#dbdee3]/50 hover:text-[#dbdee3] hover:bg-[#dbdee3]/[0.05]"
                }`}
              >
                <Icon className="w-[16px] h-[16px] stroke-[1.75]" />
              </Link>
            );
          })}

          {/* More (Three Dots) with Social Popover */}
          <div ref={moreRef} className="relative">
            <button
              type="button"
              title="More"
              onClick={() => setMoreOpen((v) => !v)}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                moreOpen
                  ? "bg-[#dbdee3]/[0.09] text-[#dbdee3]"
                  : "text-[#dbdee3]/50 hover:text-[#dbdee3] hover:bg-[#dbdee3]/[0.05]"
              }`}
            >
              <MoreHorizontal className="w-[16px] h-[16px] stroke-[1.75]" />
            </button>

            {moreOpen && (
              <div className="absolute left-full top-0 ml-2.5 flex items-center gap-1 p-1.5 rounded-xl bg-[#1b1d21] border border-white/[0.08] shadow-xl z-50">
                <a
                  href="https://x.com/brokexfi"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Twitter / X"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#dbdee3]/65 hover:text-[#f1f3f5] hover:bg-white/[0.06] transition-colors"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a
                  href="https://t.me/brokexfi"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Telegram"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#dbdee3]/65 hover:text-[#f1f3f5] hover:bg-white/[0.06] transition-colors"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                  </svg>
                </a>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="GitHub"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#dbdee3]/65 hover:text-[#f1f3f5] hover:bg-white/[0.06] transition-colors"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                  </svg>
                </a>
              </div>
            )}
          </div>
        </nav>

        <div className="w-5 my-3 border-t border-[#dbdee3]/[0.08]" />

        {/* Secondary Icon Stack */}
        <nav className="flex flex-col items-center gap-1 w-full px-1.5">
          {MID_ICONS.map(({ label, icon: Icon, href }) =>
            href ? (
              <Link
                key={label}
                href={href}
                title={label}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#dbdee3]/50 hover:text-[#dbdee3] hover:bg-[#dbdee3]/[0.05] transition-colors"
              >
                <Icon className="w-[16px] h-[16px] stroke-[1.75]" />
              </Link>
            ) : (
              <button
                key={label}
                type="button"
                title={label}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#dbdee3]/50 hover:text-[#dbdee3] hover:bg-[#dbdee3]/[0.05] transition-colors cursor-pointer"
              >
                <Icon className="w-[16px] h-[16px] stroke-[1.75]" />
              </button>
            )
          )}
        </nav>
      </div>
    </aside>
  );
}
