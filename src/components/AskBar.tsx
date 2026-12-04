"use client";

import { useState } from "react";
import { ArrowUp, Globe, Cpu, Sparkles, Folder, Puzzle } from "lucide-react";

export function AskBar() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"Recherche" | "Computer">("Recherche");

  return (
    <div className="sticky bottom-4 z-30 mt-8">
      <div className="max-w-3xl mx-auto rounded-2xl bg-[#202222]/95 backdrop-blur-md border border-white/[0.12] shadow-2xl px-4 py-3">
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Demandez tout sur Apple Inc."
            className="w-full bg-transparent text-[14.5px] text-[#ececec] placeholder:text-[#7c8282] focus:outline-none"
          />
          <button
            type="button"
            aria-label="Envoyer"
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              query.trim()
                ? "bg-[#20b8cd] text-[#111]"
                : "bg-white/[0.08] text-[#6f7474]"
            }`}
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-white/[0.06] text-[12px] text-[#9a9f9f]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode("Recherche")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
                mode === "Recherche"
                  ? "bg-[#20b8cd]/15 text-[#20b8cd]"
                  : "hover:bg-white/[0.05] text-[#9a9f9f]"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Recherche</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("Computer")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
                mode === "Computer"
                  ? "bg-[#20b8cd]/15 text-[#20b8cd]"
                  : "hover:bg-white/[0.05] text-[#9a9f9f]"
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Computer</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex items-center gap-1 hover:text-[#ececec] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Modèle</span>
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1 hover:text-[#ececec] cursor-pointer"
            >
              <Folder className="w-3.5 h-3.5" />
              <span>Choisir un projet</span>
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1 hover:text-[#ececec] cursor-pointer"
            >
              <Puzzle className="w-3.5 h-3.5" />
              <span>Plugins</span>
              <span className="px-1.5 py-0.2 rounded bg-white/[0.08] text-[11px] text-[#ececec]">
                19
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
