import { VaultModel } from "./VaultModel";
import { useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  ChartCandlestick,
  Layers,
  Handshake,
  CircleDollarSign,
} from "lucide-react";
const paths = [
  {
    name: "Long financing",
    text: "The Vault lends USDC to traders opening long positions. Interest on those loans contributes to returns for liquidity providers.",
    source: "Available USDC",
    dest: "Long positions",
    last: "Borrowing interest",
    icon: ChartCandlestick,
  },
  {
    name: "Idle liquidity",
    text: "The Vault can supply available idle USDC to Aave after reserving funds for withdrawals and operations. Yield goes to LPs. The Vault can withdraw funds from Aave as needed.",
    source: "Available idle USDC",
    dest: "Aave",
    last: "Variable yield",
    icon: Layers,
  },
];
export function Vault({ paused }: { paused: boolean }) {
  const [tab, set] = useState(0),
    route = paths[tab];
  return (
    <section className="wrap section vault" id="vault">
      <div>
        <h2>
          Capital that works.
          <br />
          <em>Even when it’s not trading.</em>
        </h2>
        <p>
          Your capital doesn’t have to sit idle. Deposit USDC into the{" "}
          <span style={{ whiteSpace: "nowrap" }}>brokex protocol</span> ERC-4626
          Vault and receive shares representing your portion of the pool.
        </p>
        <div className="switch">
          {paths.map(({ name }, i) => (
            <button onClick={() => set(i)} key={name} aria-pressed={i === tab}>
              {name}
            </button>
          ))}
        </div>
        <p className="explain">{route.text}</p>
        <div className="route" key={tab} aria-live="polite">
          <div>
            <CircleDollarSign />
            {route.source}
          </div>
          <span className="rail">
            <i />
            <ChevronRight size={12} />
          </span>
          <div>
            <route.icon />
            {route.dest}
          </div>
          <span className="rail">
            <i />
            <ChevronRight size={12} />
          </span>
          <div>
            <Handshake />
            {route.last}
            <br />
            to Vault LPs
          </div>
        </div>
        <a className="link" href="#risks">
          Understand the risks <ArrowRight size={16} />
        </a>
      </div>
      <div className="vaultFigure">
        <VaultModel idle={!!tab} paused={paused} />
        <div className="vaultTop">
          <div>Illustrative Vault balance</div>
          <b>1,000 USDC</b>
        </div>
        <div className="allocation">
          <i />
          <i />
          <i />
        </div>
        <div className="legend">
          <span>Loans · 600</span>
          <span>{tab ? "Aave" : "Idle"} · 250</span>
          <span>Reserves · 150</span>
        </div>
        <small>
          Withdrawal and operating reserves stay available. Returns vary and
          deposits can lose value.
        </small>
      </div>
    </section>
  );
}
