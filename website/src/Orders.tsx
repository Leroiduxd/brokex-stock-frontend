import { useState } from "react";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import { Logo } from "./common";
import { links, markets } from "./config";
import "./orders.css";

const examples = [
  {
    name: "Limit entry",
    label: "Buy limit",
    price: 95,
    text: "The token trades at $100. Set a buy limit of $95, and Brokex can only open your long at $95 or below.",
    path: "M0 33 12 27 21 32 32 22 44 31 51 27 63 42 74 40 85 51 96 47 104 54 117 45 127 48 137 37 148 45 161 40 175 54 184 52 195 69 207 64 216 72 226 63 241 76 251 71 260 82 269 77 284 96",
    y: 96,
  },
  {
    name: "Take profit",
    label: "Take-profit trigger",
    price: 120,
    text: "You opened a long at $100. If the reference price reaches $120 or more, Brokex can sell the tokens to take profit.",
    path: "M0 92 11 84 19 88 34 71 43 75 54 69 65 78 79 58 92 65 104 52 117 56 127 46 139 60 148 55 158 61 171 47 184 49 194 37 207 32 218 41 231 35 246 39 259 27 269 32 284 16",
    y: 16,
  },
  {
    name: "Stop loss",
    label: "Stop-loss trigger",
    price: 90,
    text: "You opened a long at $100. If the reference price falls to $90 or less, Brokex can sell the tokens to limit your loss.",
    path: "M0 30 12 38 25 27 37 31 49 15 62 25 72 20 86 37 96 31 108 47 119 51 133 44 144 64 155 58 165 73 176 70 189 76 202 63 212 66 225 55 236 68 247 64 259 83 271 78 284 100",
    y: 100,
  },
] as const;

export function Orders({ asset }: { asset: number }) {
  const [active, select] = useState(0);
  const [replay, repeat] = useState(0);
  const order = examples[active];
  const [ticker] = markets[asset];
  return (
    <section
      id="orders"
      className="wrap section orders"
      aria-labelledby="orders-title"
    >
      <div className="city">
        <div className="orderCopy">
          <div className="orderKicker">Onchain orders</div>
          <h2 id="orders-title">
            Plan your entry
            <br />
            <em>and your exit.</em>
          </h2>
          <div
            className="orderChoices"
            role="group"
            aria-label="Order examples"
          >
            {examples.map(({ name }, i) => (
              <button
                key={name}
                aria-pressed={i === active}
                onClick={() => select(i)}
              >
                {name}
              </button>
            ))}
            <i
              aria-hidden="true"
              style={{ transform: "translateX(" + active * 100 + "%)" }}
            />
          </div>
          <p aria-live="polite">
            {examples.map(({ name, text }, i) => (
              <span key={name} aria-hidden={i !== active}>
                {text}
              </span>
            ))}
          </p>
          <small>
            Examples only. Orders may go unfilled. Stop-loss and take-profit
            orders can fill at a different price from the trigger.
          </small>
          <a
            className="link"
            href={links.GitHub + "/blob/main/src/BrokexRouter.sol"}
            target="_blank"
            rel="noreferrer"
          >
            View order logic <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="orderPaper">
          <div className="orderTicket" key={active}>
            <div className="orderHead">
              <strong>
                <Logo ticker={ticker} />
                {ticker} / USDC
              </strong>
              <span>Long example</span>
            </div>
            <div className="orderAmount">
              <div>
                {order.label}
                <b>${order.price}.00</b>
              </div>
              <button
                type="button"
                className="replayOrder"
                onClick={() => repeat((n) => n + 1)}
                aria-label="Replay price example"
              >
                <RotateCcw size={17} />
              </button>
            </div>
            <svg
              key={replay}
              className="orderPlot"
              viewBox="0 0 300 116"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="ticketFill" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#5c9aea" stopOpacity=".4" />
                  <stop offset="1" stopColor="#5c9aea" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d={"M0 " + order.y + "H300"}
                stroke="#5079b0"
                strokeDasharray="4 4"
              />
              <path
                className="orderWash"
                d={order.path + " V116 H0Z"}
                fill="url(#ticketFill)"
              />
              <path
                className="orderTrace"
                d={order.path}
                stroke="#144ba4"
                fill="none"
                strokeWidth="2.6"
                strokeLinejoin="round"
                strokeLinecap="round"
                pathLength="1"
              />
              <g className="orderPoint">
                <circle
                  cx="284"
                  cy={order.y}
                  r="11"
                  fill="#438af9"
                  opacity=".22"
                />
                <circle
                  cx="284"
                  cy={order.y}
                  r="5"
                  fill="#124ba9"
                  stroke="#fff"
                  strokeWidth="2"
                />
              </g>
            </svg>
            <div className="orderLegend">
              <span>Start · $100</span>
              <span>
                {order.name} · ${order.price}
              </span>
            </div>
            <div className="orderStub">
              <strong>
                <i className="ink" />
                brokex protocol
              </strong>
              <i aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
