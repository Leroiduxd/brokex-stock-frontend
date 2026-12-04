"use client";

import { Info } from "lucide-react";

export function MetricTooltip({
  label,
  definition,
  source,
  unit,
}: {
  label: string;
  definition: string;
  source: string;
  unit?: string;
}) {
  return (
    <span className="group relative inline-flex items-center gap-1 cursor-help">
      <span>{label}</span>
      <Info className="w-3 h-3 text-[#e8e8e6]/35 group-hover:text-[#e8e8e6]/75 transition-colors shrink-0" />
      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-0 bottom-full mb-2 z-40 w-[260px] rounded-lg bg-[#101216] border border-white/[0.14] p-2.5 shadow-2xl text-left font-sans font-normal">
        <span className="block text-[11px] font-medium text-[#f1f3f5] mb-1">
          {label}
        </span>
        <span className="block text-[11px] leading-relaxed text-[#e8e8e6]/70">
          {definition}
        </span>
        <span className="mt-1.5 pt-1.5 border-t border-white/[0.08] flex items-center justify-between gap-2 text-[10px] font-mono-num text-[#e8e8e6]/45">
          <span className="truncate">{source}</span>
          {unit && <span className="shrink-0">{unit}</span>}
        </span>
      </span>
    </span>
  );
}

export function SourceBadge({
  kind,
}: {
  kind: "on-chain" | "calculated" | "indexer" | "not-deployed";
}) {
  const styles = {
    "on-chain": "bg-[#549e55]/12 text-[#549e55] border-[#549e55]/25",
    calculated: "bg-white/[0.05] text-[#e8e8e6]/70 border-white/[0.1]",
    indexer: "bg-amber-500/10 text-amber-300/85 border-amber-500/20",
    "not-deployed": "bg-white/[0.04] text-[#e8e8e6]/45 border-white/[0.08]",
  } as const;

  const labels = {
    "on-chain": "On-chain",
    calculated: "Calculated",
    indexer: "Indexer req.",
    "not-deployed": "Awaiting deploy",
  } as const;

  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border whitespace-nowrap ${styles[kind]}`}
    >
      {labels[kind]}
    </span>
  );
}

export function DataNoticeBanner({
  title,
  description,
  missingSource,
}: {
  title: string;
  description: string;
  missingSource: string;
}) {
  return (
    <div className="rounded-xl bg-[#1b1d21] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="space-y-0.5">
        <div className="text-[12.5px] font-medium text-[#e8e8e6]">{title}</div>
        <p className="text-[11.5px] text-[#e8e8e6]/55 leading-relaxed">
          {description}
        </p>
      </div>
      <div className="shrink-0 text-[11px] font-mono-num text-[#e8e8e6]/50 bg-[#15171b] border border-white/[0.07] rounded-lg px-2.5 py-1.5">
        {missingSource}
      </div>
    </div>
  );
}
