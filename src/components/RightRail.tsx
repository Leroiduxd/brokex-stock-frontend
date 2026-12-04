"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import {
  ANALYST_CONSENSUS,
  COMPANY_PROFILE,
  EARNINGS_HISTORY,
  PEERS,
  PREDICTION_MARKETS,
} from "../data/aaplData";

export function RightRail() {
  const [earningsTab, setEarningsTab] = useState<"BPA" | "Revenus">("BPA");
  const [expandedBio, setExpandedBio] = useState(false);

  const rangeMin = ANALYST_CONSENSUS.low;
  const rangeMax = ANALYST_CONSENSUS.high;
  const pct = (v: number) => ((v - rangeMin) / (rangeMax - rangeMin)) * 100;

  return (
    <aside className="space-y-5">
      {/* Company Profile Card */}
      <section className="rounded-xl bg-[#202222] border border-white/[0.08] p-4">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-[12.5px]">
          {COMPANY_PROFILE.fields.map((f) => (
            <div key={f.label}>
              <div className="text-[#9a9f9f] text-[11.5px]">{f.label}</div>
              <div className="text-[#ececec] font-medium mt-0.5">{f.value}</div>
            </div>
          ))}
        </div>

        <p
          className={`mt-4 text-[12.5px] leading-relaxed text-[#b4b9b9] ${
            expandedBio ? "" : "line-clamp-3"
          }`}
        >
          {COMPANY_PROFILE.description}
        </p>
        <button
          type="button"
          onClick={() => setExpandedBio((v) => !v)}
          className="mt-1.5 text-[12px] font-medium text-[#20b8cd] hover:underline cursor-pointer"
        >
          {expandedBio ? "Voir moins" : "Voir plus"}
        </button>
      </section>

      {/* Consensus des analystes */}
      <section className="rounded-xl bg-[#202222] border border-white/[0.08] p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[14.5px] font-semibold text-[#ececec]">
            Consensus des analystes
          </h3>
          <button
            type="button"
            className="text-[12px] text-[#9a9f9f] hover:text-[#ececec] cursor-pointer"
          >
            Tout voir
          </button>
        </div>

        <div className="flex items-baseline justify-between mb-3">
          <span className="text-[20px] font-semibold text-[#549e55]">
            {ANALYST_CONSENSUS.rating}
          </span>
          <span className="text-[12px] text-[#9a9f9f]">
            {ANALYST_CONSENSUS.totalAnalysts} analystes
          </span>
        </div>

        {/* Stacked distribution bar */}
        <div className="flex h-2 rounded-full overflow-hidden gap-0.5 mb-2.5">
          <div
            style={{ width: `${(ANALYST_CONSENSUS.bearish / 28) * 100}%` }}
            className="bg-[#db6973]"
          />
          <div
            style={{ width: `${(ANALYST_CONSENSUS.neutral / 28) * 100}%` }}
            className="bg-[#9a9f9f]"
          />
          <div
            style={{ width: `${(ANALYST_CONSENSUS.bullish / 28) * 100}%` }}
            className="bg-[#549e55]"
          />
        </div>

        <div className="flex items-center justify-between text-[12px] mb-5">
          <div>
            <span className="font-semibold text-[#db6973] mr-1">
              {ANALYST_CONSENSUS.bearish}
            </span>
            <span className="text-[#9a9f9f]">Baissier</span>
          </div>
          <div>
            <span className="font-semibold text-[#ececec] mr-1">
              {ANALYST_CONSENSUS.neutral}
            </span>
            <span className="text-[#9a9f9f]">Neutre</span>
          </div>
          <div>
            <span className="font-semibold text-[#549e55] mr-1">
              {ANALYST_CONSENSUS.bullish}
            </span>
            <span className="text-[#9a9f9f]">Haussier</span>
          </div>
        </div>

        {/* Price Target Range */}
        <div className="relative pt-2 pb-1">
          <div className="h-1.5 rounded-full bg-white/[0.1] relative">
            <div
              className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#9a9f9f] border-2 border-[#202222]"
              style={{ left: `${pct(ANALYST_CONSENSUS.mean)}%` }}
              title="Moyenne : 344,32 $US"
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#20b8cd] border-2 border-[#202222]"
              style={{ left: `${pct(ANALYST_CONSENSUS.current)}%` }}
              title="Actuel : 351,19 $US"
            />
          </div>

          <div className="grid grid-cols-4 gap-1 mt-3 text-[11px] font-mono-num">
            <div>
              <div className="text-[#ececec] font-medium">250 $US</div>
              <div className="text-[#6f7474]">Faible</div>
            </div>
            <div className="text-center">
              <div className="text-[#ececec] font-medium">344,32 $US</div>
              <div className="text-[#6f7474]">Moyenne</div>
            </div>
            <div className="text-center">
              <div className="text-[#20b8cd] font-medium">351,19 $US</div>
              <div className="text-[#6f7474]">Actuel</div>
            </div>
            <div className="text-right">
              <div className="text-[#ececec] font-medium">425 $US</div>
              <div className="text-[#6f7474]">Plus haut</div>
            </div>
          </div>
        </div>
      </section>

      {/* Historique des bénéfices */}
      <section className="rounded-xl bg-[#202222] border border-white/[0.08] p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[14.5px] font-semibold text-[#ececec]">
            Historique des bénéfices
          </h3>
          <div className="flex items-center bg-[#191a1a] rounded-md p-0.5 border border-white/[0.07]">
            {(["BPA", "Revenus"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setEarningsTab(t)}
                className={`px-2 py-0.5 text-[11.5px] rounded cursor-pointer transition-colors ${
                  earningsTab === t
                    ? "bg-white/[0.12] text-[#ececec] font-medium"
                    : "text-[#9a9f9f] hover:text-[#ececec]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#9a9f9f] mb-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full border border-[#9a9f9f]" />
            Estimation
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#549e55]" />
            Supérieur aux prévisions
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#db6973]" />
            Raté
          </span>
        </div>

        {/* Dot chart */}
        <div className="relative h-[130px] flex items-end justify-between px-2 pt-4 pb-6 border-b border-white/[0.06]">
          {EARNINGS_HISTORY.map((e) => {
            const estBottom = ((e.est - 1) / 2) * 85;
            const actBottom = e.actual ? ((e.actual - 1) / 2) * 85 : null;
            return (
              <div
                key={e.quarter}
                className="relative flex flex-col items-center h-full justify-end w-10"
              >
                <div
                  className="absolute w-2.5 h-2.5 rounded-full border border-[#9a9f9f] bg-[#202222]"
                  style={{ bottom: `${estBottom + 18}px` }}
                  title={`Estimation: ${e.est.toFixed(2)} $US`}
                />
                {actBottom !== null && (
                  <div
                    className="absolute w-2.5 h-2.5 rounded-full bg-[#549e55]"
                    style={{ bottom: `${actBottom + 18}px` }}
                    title={`Réel: ${e.actual?.toFixed(2)} $US`}
                  />
                )}
                <span className="text-[10.5px] text-[#6f7474] absolute -bottom-5 whitespace-nowrap">
                  {e.quarter}
                </span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className="mt-4 w-full text-center text-[12px] text-[#9a9f9f] hover:text-[#ececec] cursor-pointer"
        >
          Afficher plus
        </button>
      </section>

      {/* Marchés de prédiction associés (Polymarket) */}
      <section className="rounded-xl bg-[#202222] border border-white/[0.08] p-4">
        <h3 className="text-[14.5px] font-semibold text-[#ececec] mb-3">
          Marchés de prédiction associés
        </h3>

        <div className="space-y-4">
          {PREDICTION_MARKETS.map((m) => (
            <div
              key={m.question}
              className="pb-3.5 border-b border-white/[0.06] last:border-b-0 last:pb-0"
            >
              <p className="text-[13px] font-medium text-[#ececec] leading-snug mb-2">
                {m.question}
              </p>
              <div className="space-y-1.5">
                {m.outcomes.map((o) => (
                  <div
                    key={o.label}
                    className="flex items-center justify-between text-[12px]"
                  >
                    <span className="text-[#b4b9b9]">{o.label}</span>
                    <div className="flex items-center gap-2 font-mono-num">
                      <span className="text-[#ececec] font-medium">{o.prob}</span>
                      <span
                        className={`text-[11px] ${
                          o.up === true
                            ? "text-[#549e55]"
                            : o.up === false
                            ? "text-[#db6973]"
                            : "text-[#6f7474]"
                        }`}
                      >
                        {o.delta}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-[#6f7474]">
                <span>{m.volume}</span>
                <span>{m.extra}</span>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="mt-3 text-[12px] text-[#9a9f9f] hover:text-[#ececec] cursor-pointer"
        >
          Voir 5 de plus
        </button>
      </section>

      {/* Pairs */}
      <section className="rounded-xl bg-[#202222] border border-white/[0.08] p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[14.5px] font-semibold text-[#ececec]">Pairs</h3>
          <button
            type="button"
            className="text-[12px] text-[#9a9f9f] hover:text-[#ececec] cursor-pointer"
          >
            Tout voir
          </button>
        </div>

        <div className="space-y-2.5">
          {PEERS.map((peer) => (
            <div
              key={peer.symbol}
              className="flex items-center justify-between py-1.5 px-2 -mx-2 rounded-lg hover:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-[#ececec] truncate">
                  {peer.name}
                </div>
                <div className="text-[11.5px] text-[#9a9f9f]">
                  {peer.symbol} · {peer.exchange}
                </div>
              </div>
              <div className="text-right font-mono-num shrink-0 ml-3">
                <div className="text-[13px] font-medium text-[#ececec]">
                  {peer.price}
                </div>
                <div
                  className={`text-[11.5px] ${
                    peer.positive ? "text-[#549e55]" : "text-[#db6973]"
                  }`}
                >
                  {peer.change}
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="mt-2 inline-flex items-center gap-1 text-[12px] text-[#9a9f9f] hover:text-[#ececec] cursor-pointer"
        >
          <span>Comparer les pairs</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </section>
    </aside>
  );
}
