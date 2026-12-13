import { useState, useRef } from "react";
import {
  RotateCcw,
  ArrowDown,
  Power,
  SlidersHorizontal,
  ChartLine,
  GripVertical,
} from "lucide-react";
import { TVDial } from "./TVDial";
import { Costs } from "./Costs";
import { position } from "./math";
import { markets } from "./config";
import { Logo } from "./common";
const money = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });
const units = (n: number) =>
  n.toLocaleString("en-US", { maximumSignificantDigits: 9 });
const defaults = {
  margin: "100",
  entry: "100",
  exit: "110",
  tp: "120",
  sl: "90",
};
function Chart({
  entry,
  exit,
  tp,
  sl,
  move,
}: {
  move: (price: number) => void;
  entry: number;
  exit: number;
  tp: number;
  sl: number;
}) {
  const drag = useRef({ y: 0, price: 0, scale: 0 });
  const levels = [entry, exit, ...[tp, sl].filter((n) => n > 0)];
  const lo = Math.min(...levels),
    hi = Math.max(...levels),
    range = Math.max(hi - lo, entry * 0.05);
  const y = (n: number) => 110 - ((n - (hi + lo) / 2) * 152) / range;
  const points = Array.from({ length: 65 }, (_, i) => {
    const t = i / 64;
    const n =
      entry +
      (exit - entry) * t +
      Math.min(range, Math.min(entry, exit)) *
        0.048 *
        Math.sin(Math.PI * t) *
        (Math.sin(i * 0.62) + Math.sin(i * 2.9) * 0.69 + Math.sin(i * 0.24));
    return t * 584 + 8 + "," + y(n);
  }).join(" ");
  return (
    <svg
      className="chart"
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {
          y: e.clientY,
          price: exit,
          scale:
            (Math.max(range, entry * 0.35) * 220) /
            (152 * e.currentTarget.getBoundingClientRect().height),
        };
      }}
      onPointerMove={(e) => {
        if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId)) {
          const d = drag.current;
          move(
            Math.min(
              1e8,
              Math.max(
                0.01,
                Math.round((d.price + (d.y - e.clientY) * d.scale) * 100) / 100,
              ),
            ),
          );
        }
      }}
      role="img"
      aria-label="Illustrative token price path from entry to the simulated exit"
      viewBox="0 0 600 220"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#92c5ff" stopOpacity=".25" />
          <stop offset="1" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[
        [entry, "#a2b9db"],
        [tp, "#e3efff"],
        [sl, "#79abff"],
      ].map(
        ([n, color]) =>
          Number(n) > 0 && (
            <path
              key={color}
              stroke={String(color)}
              d={"M0 " + y(+n) + "h600"}
              strokeDasharray={n === sl ? "2 4" : "6 6"}
            />
          ),
      )}
      <polygon points={"8,220 " + points + " 592,220"} fill="url(#wash)" />
      <polyline
        points={points}
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx="589" cy={y(exit)} r="11" fill="#ffffff" opacity=".17" />
      <circle
        cx="589"
        cy={y(exit)}
        r="6"
        stroke="white"
        strokeWidth="2"
        fill="#3873cd"
      />
    </svg>
  );
}
export function Simulator({
  asset,
  change,
  powered,
  power,
}: {
  powered: boolean;
  power: (value: boolean) => void;
  asset: number;
  change: (a: number) => void;
}) {
  const [fields, set] = useState(defaults),
    [lev, leverage] = useState(3),
    [short, side] = useState(false);
  const [ticker, company] = markets[asset];
  const [editing, edit] = useState(false);
  const channel = String(asset + 1).padStart(2, "0");
  const { entry, exit, tp, sl, margin } = fields;
  const calc = position(
    +margin,
    lev,
    +entry,
    +exit,
    short,
    tp ? +tp : undefined,
    sl ? +sl : undefined,
  );
  function changeExit(price: number) {
    set({ ...fields, exit: String(price) });
  }
  function flip(s: boolean) {
    if (short !== s) {
      side(s);
      set({ ...fields, tp: sl, sl: tp });
    }
  }
  function field(key: keyof typeof fields, title: string) {
    return (
      <label>
        {title}
        <input
          type="number"
          step="any"
          min=".01"
          max="100000000"
          placeholder={key === "sl" || key === "tp" ? "Optional" : "Required"}
          value={fields[key]}
          onChange={(e) => set({ ...fields, [key]: e.target.value })}
        />
      </label>
    );
  }
  return (
    <section id="simulator" className="sim section">
      <div className="wrap">
        <div className="center">
          <h2>
            Trading <em>simulator</em>
          </h2>
          <p>
            Change the channel to switch stocks. Drag the chart to test an exit
            price.
          </p>
        </div>
        <div
          className="machine"
          data-power={powered ? "on" : "off"}
          data-edit={editing}
        >
          <div className="cabinet">
            <div className="bezel">
              <div className="screen">
                <div className="broadcast" inert={!powered}>
                  <div className="screenBar">
                    <span className="channelID">CH {channel}</span>
                    <span className="stationID">Market TV</span>
                    <small>Simulation only</small>
                  </div>
                  <div className="terminal">
                    <div className="controls">
                      <div className="tool">
                        <Logo ticker={ticker} />
                        <select
                          aria-label="Stock"
                          value={asset}
                          onChange={(e) => change(+e.target.value)}
                        >
                          {markets.map(([t, c], i) => (
                            <option key={t} value={i}>
                              {c} · {t}
                            </option>
                          ))}
                        </select>
                        <button
                          title="Reset simulator"
                          aria-label="Reset simulator"
                          onClick={() => {
                            set(defaults);
                            side(false);
                            leverage(3);
                            change(0);
                          }}
                        >
                          <RotateCcw size={17} />
                        </button>
                      </div>
                      <div className="switch">
                        <button
                          aria-pressed={!short}
                          onClick={() => flip(false)}
                        >
                          Long
                        </button>
                        <button aria-pressed={short} onClick={() => flip(true)}>
                          Short
                        </button>
                      </div>
                      <button
                        className="editTV"
                        aria-expanded={editing}
                        onClick={() => edit(!editing)}
                      >
                        {editing ? (
                          <>
                            <ChartLine size={16} />
                            Back to chart
                          </>
                        ) : (
                          <>
                            <SlidersHorizontal size={16} />
                            Edit trade
                          </>
                        )}
                      </button>
                      <div className="funds">
                        {field("margin", "Margin (USDC)")}
                        <label>
                          Leverage <b>{lev}×</b>
                          <input
                            type="range"
                            min="1.1"
                            max="3"
                            step="0.1"
                            value={lev}
                            onChange={(e) => leverage(+e.target.value)}
                          />
                        </label>
                      </div>
                      <div className="pair">
                        {field("entry", "Entry price ($)")}
                        {field("exit", "Simulated price ($)")}
                        {field("tp", "Take profit ($)")}
                        {field("sl", "Stop loss ($)")}
                      </div>
                    </div>
                    <div className="results">
                      {!calc ? (
                        <p role="alert">
                          Enter a margin, entry and simulated price between 0.01
                          and 100,000,000.
                        </p>
                      ) : (
                        <>
                          <div className="resultHead">
                            <div>
                              <small>{company} / Gross P&amp;L</small>
                              <h3
                                className={
                                  calc.pnl < 0
                                    ? "negative"
                                    : calc.pnl > 0
                                      ? "positive"
                                      : ""
                                }
                                aria-live="polite"
                              >
                                {money(calc.pnl)}
                              </h3>
                            </div>
                            <div>
                              Return on margin
                              <strong>{calc.roi.toFixed(2)}%</strong>
                            </div>
                          </div>
                          <div className="plot">
                            <Chart
                              move={changeExit}
                              entry={+entry}
                              exit={+exit}
                              tp={calc.validTP ? +tp : 0}
                              sl={calc.validSL ? +sl : 0}
                            />
                            <span>
                              <GripVertical size={13} /> Drag up or down
                            </span>
                          </div>
                          <div className="levels">
                            {[-10, -5, 0, 5, 10].map((n) => (
                              <button
                                type="button"
                                key={n}
                                onClick={() =>
                                  changeExit(
                                    Math.max(
                                      0.01,
                                      Math.min(
                                        1e8,
                                        Math.round(+entry * (100 + n)) / 100,
                                      ),
                                    ),
                                  )
                                }
                              >
                                {n === 0
                                  ? "Entry"
                                  : (n > 0 ? "+" : "") + n + "%"}
                              </button>
                            ))}
                            {tp && calc.validTP && (
                              <button
                                className="positive"
                                onClick={() => changeExit(+tp)}
                              >
                                TP {money(+tp)}
                              </button>
                            )}
                            {sl && calc.validSL && (
                              <button
                                className="negative"
                                onClick={() => changeExit(+sl)}
                              >
                                SL {money(+sl)}
                              </button>
                            )}
                          </div>
                          <div className="summary">
                            {[
                              ["Margin", units(+margin) + " USDC"],
                              ["Gross exposure", money(calc.exposure)],
                              [
                                "Token quantity",
                                units(calc.quantity) + " " + ticker,
                              ],
                              [
                                short ? "Borrowed tokens" : "Borrowed USDC",
                                units(calc.borrowed) +
                                  " " +
                                  (short ? ticker : "USDC"),
                              ],
                            ].map(([k, v]) => (
                              <div key={k}>
                                {k}
                                <strong>{v}</strong>
                              </div>
                            ))}
                          </div>
                          <div className="notes" role="status">
                            {!calc.validTP || !calc.validSL
                              ? "Set TP " +
                                (short ? "below" : "above") +
                                " entry and SL " +
                                (short ? "above" : "below") +
                                " entry, or leave them blank."
                              : calc.trigger
                                ? calc.trigger +
                                  " level reached. P&L still uses the simulated exit."
                                : "The simulated price sets your exit. TP and SL are reference levels."}{" "}
                            {calc.roi <= -100 &&
                              "This scenario exhausts the initial margin. Liquidation could occur earlier."}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="readout">
                    <span>
                      {short
                        ? "Short · Stock tokens borrowed"
                        : "Long · USDC borrowed"}
                    </span>
                    <a href="#orders">
                      Onchain orders <ArrowDown size={14} />
                    </a>
                  </div>
                </div>
                {powered ? (
                  <div className="staticBurst" key={asset} aria-hidden="true" />
                ) : (
                  <button className="wake" onClick={() => power(true)}>
                    <Power size={26} />
                    Turn on TV
                  </button>
                )}
              </div>
            </div>
            <div className="hardware">
              <div className="radioName" aria-label="brokex protocol">
                <span
                  className="ink"
                  style={{ maskImage: "url(/logos/brokex.svg)" }}
                />
                <span>brokex protocol</span>
              </div>
              <div className="dialBank">
                <TVDial
                  label="Channel"
                  value={asset}
                  stops={markets.length}
                  readout={channel + " · " + ticker}
                  tune={(n) => {
                    power(true);
                    change(n);
                  }}
                />
                <TVDial
                  label="Leverage"
                  value={Math.round(lev * 10) - 11}
                  stops={20}
                  readout={lev.toFixed(1) + "×"}
                  tune={(n) => {
                    power(true);
                    leverage((n + 11) / 10);
                  }}
                />
              </div>
              <div className="vents" aria-hidden="true" />
              <div className="powerPanel">
                <button
                  type="button"
                  className="tvPower"
                  aria-label="TV power"
                  aria-pressed={powered}
                  onClick={() => power(!powered)}
                >
                  <Power size={18} />
                </button>
                <span className="powerLabel">Power</span>
                <i aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
        <p className="fine">
          Illustrative simulation — not live market data or an actual trade.{" "}
          Gross results exclude fees, borrowing interest and slippage. Net
          proceeds are not estimated. Liquidation is not modeled. Illustrative
          leverage may differ from app limits.
        </p>
        <details>
          <summary>
            How the calculation works <span>+</span>
          </summary>
          <p>
            Gross exposure = margin × leverage. Token quantity = exposure ÷
            entry price. Return on margin = gross P&amp;L ÷ margin × 100%.
          </p>
          <p>
            <b>Long</b> · Borrowed USDC = exposure − margin. Gross P&amp;L =
            quantity × (exit − entry).
          </p>
          <p>
            <b>Short</b> · Borrowed tokens = exposure ÷ entry price. Gross
            P&amp;L = quantity × (entry − exit).
          </p>
          {!short && <Costs borrowed={calc?.borrowed} />}
        </details>
      </div>
    </section>
  );
}
