import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Menu,
  X,
  Pause,
  Play,
} from "lucide-react";
import { Brand, Launch, Logo } from "./common";
import { markets, links, DOCS } from "./config";
import { Vault } from "./Product";
import { Walkthrough, Comparison } from "./TradeStory";
import { Simulator } from "./Simulator";
import "@fontsource-variable/figtree";
import "@fontsource-variable/dm-sans";
import { Layers } from "./Layers";
import { Orders } from "./Orders";
import { animateHarbor } from "./harbor";
import "./style.css";
import "./interactive.css";
import "./story.css";
import "./television.css";

const menu = [
  ["Markets", "markets"],
  ["How it works", "mechanics"],
  ["Vault", "vault"],
  ["Simulator", "simulator"],
  ["Layers", "layers"],
];
function Header() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    function outside(e: PointerEvent) {
      if (!(e.target as Element).closest("header")) setOpen(false);
    }
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  return (
    <header
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) setOpen(false);
      }}
    >
      <div className="wrap mast">
        <Brand />
        <button
          id="menu"
          aria-label={open ? "Close navigation" : "Open navigation"}
          ref={trigger}
          aria-controls="nav"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="nav" aria-label="Main" className={open ? "open" : ""}>
          {menu.map(([n, id]) => (
            <a href={"#" + id} key={id}>
              {n}
            </a>
          ))}
          <a href={DOCS} target="_blank" rel="noreferrer">
            Docs <ArrowUpRight size={15} />
          </a>
        </nav>
        <Launch />
      </div>
    </header>
  );
}
function Hero({ paused }: { paused: boolean }) {
  const art = useRef<HTMLImageElement>(null);
  const scene = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!paused && art.current && scene.current) {
      return animateHarbor(art.current, scene.current);
    }
  }, [paused]);
  return (
    <section className="hero">
      <picture>
        <source media="(max-width: 700px)" srcSet="/art/portrait.webp" />
        <img
          ref={art}
          className="panorama"
          alt=""
          fetchPriority="high"
          src="/art/bridge.webp"
        />
      </picture>
      <canvas ref={scene} className="harbor" aria-hidden="true" />
      <div className="wrap">
        <div className="lead">
          <h1>
            Trade tokenized stocks
            <br />
            with margin on Base.
          </h1>
          <p>
            Spot margin trading for tokenized U.S. stocks, powered by onchain
            finance.
          </p>
          <div className="actions">
            <Launch />
            <a className="btn secondary" href="#mechanics">
              How it works <ArrowDown size={16} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
function Markets({ select }: { select: (i: number) => void }) {
  return (
    <section className="stocks" id="markets" aria-labelledby="seven">
      <div className="wrap">
        <h2 id="seven">The Magnificent Seven</h2>
        <div className="stockRow">
          {markets.map(([t, c], i) => (
            <a
              key={t}
              href="#simulator"
              onClick={() => select(i)}
              aria-label={"Simulate " + c + " (" + t + ")"}
              title={"Open " + c + " in the simulator"}
            >
              <Logo ticker={t} />
              <div>
                <b>{t}</b>
                <span>{c}</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
const features = [
  [
    "Go long",
    "Borrow USDC from the Vault to buy stock tokens on Aerodrome. A rise in price benefits your position.",
    "See a long example",
  ],
  [
    "Go short",
    "Borrow stock tokens, sell them for USDC and buy them back later. A lower price reduces the buyback cost.",
    "See a short example",
  ],
  [
    "Supply USDC",
    "Deposit USDC into the brokex protocol Vault. Your capital can finance long positions or earn variable yield on Aave.",
    "Explore the Vault",
  ],
];
function Overview({
  choose,
  paused,
}: {
  choose: (s: boolean) => void;
  paused: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const view = canvas.current;
    if (paused || !view) return;
    const controller = new AbortController();
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        try {
          const { animateCards } = await import("./cardScene");
          if (!controller.signal.aborted)
            await animateCards(view, controller.signal);
        } catch {
          // Keep the original Cycles artwork on devices without WebGL 2.
          controller.abort();
        }
      },
      { rootMargin: "80px" },
    );
    observer.observe(view);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [paused]);
  return (
    <section className="section wrap overview" id="mechanics">
      <div className="center">
        <h2>
          Your stocks. Your capital. <em>Your leverage.</em>
        </h2>
      </div>
      <div className="plates">
        {features.map(([heading, copy, cta], i) => (
          <a
            key={heading}
            href={i === 2 ? "#vault" : "#positions"}
            onClick={() => {
              if (i !== 2) choose(!!i);
            }}
          >
            <div className="print">
              <img
                src={"/art/" + ["long", "short", "vault"][i] + ".webp"}
                loading="lazy"
                width="1100"
                height="1100"
                alt=""
              />
            </div>
            <h3>{heading}</h3>
            <p>{copy}</p>
            <span className="link">
              {cta} <ArrowRight size={16} />
            </span>
          </a>
        ))}
        <canvas aria-hidden="true" ref={canvas} className="cardModels" />
      </div>
    </section>
  );
}
function Sound() {
  const audio = useRef<AudioContext | null>(null);
  const [on, set] = useState(false);
  async function toggle() {
    if (audio.current) {
      await audio.current.close();
      audio.current = null;
      set(false);
      return;
    }
    const ctx = (audio.current = new AudioContext());
    await ctx.resume();
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.gain.linearRampToValueAtTime(0.034, ctx.currentTime + 1.6);
    bus.connect(ctx.destination);
    [55, 82.41, 110, 164.81, 220.3, 246.94, 329.63].forEach((freq, i) => {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain(),
        lfo = ctx.createOscillator(),
        depth = ctx.createGain();
      tone.frequency.value = freq;
      gain.gain.value = 1 / (1 + i * 0.7);
      lfo.frequency.value = 0.035 + i * 0.011;
      depth.gain.value = gain.gain.value * 0.75;
      lfo.connect(depth).connect(gain.gain);
      tone.connect(gain).connect(bus);
      tone.start();
      lfo.start();
    });
    set(true);
  }
  return (
    <button className="sound" onClick={toggle} aria-pressed={on}>
      <span>
        {[5, 10, 16, 8, 13, 6].map((h, i) => (
          <i key={i} style={{ height: h, animationDelay: -i * 0.18 + "s" }} />
        ))}
      </span>
      Sound {on ? "on" : "off"}
    </button>
  );
}
const questions = [
  [
    "Who holds the stock tokens?",
    "For a long, the LongManager smart contract buys and holds stock tokens on Base. It can lend a portion of the pool to short sellers, who must return the same quantity. For a short, the protocol manages your USDC collateral and the sale proceeds.",
  ],
  [
    "What am I trading?",
    "You trade tokens linked to U.S. stocks. Issuer terms, custody, backing and redemption arrangements affect their value. Holding a token does not necessarily give you legal ownership of a share, voting rights or dividends.",
  ],
  [
    "How does a spot swap work?",
    "A swap exchanges USDC and stock tokens onchain. brokex protocol uses spot transactions when opening and closing positions. Liquidity and slippage affect execution. The token can trade away from the underlying share price, particularly outside market hours.",
  ],
  [
    "Which costs affect my return?",
    "Borrowing interest accrues on the USDC or tokens you borrow. Fees, interest and slippage reduce the amount you receive when you close. Check current terms in the app before opening a position.",
  ],
  [
    "Can I lose my margin?",
    "Yes. Your USDC serves as collateral. Leverage magnifies gains and losses. A price drop hurts longs and a price rise hurts shorts. Volatility can leave your collateral insufficient, forcing liquidation and potentially consuming your entire margin.",
  ],
  [
    "How do take profit and stop loss work?",
    "Take profit requests closure after a favorable move. Stop loss requests closure after an adverse move. Neither guarantees a fill or a price. Slippage, low liquidity or network delays can prevent execution before liquidation.",
  ],
  [
    "What risks do Vault depositors take?",
    "Borrower losses, smart contract failures and liquidity shortages can cause losses or delay withdrawals. Aave rates vary with demand and using Aave adds protocol risk. Neither returns nor recovery of your deposit is guaranteed.",
  ],
];
function Network() {
  return (
    <section id="network" className="wrap network">
      <h2>Built on Base</h2>
      <div className="logos">
        <Brand />
        {[
          "base.png",
          "aerodrome.png",
          "aave.svg",
          "chainlink.png",
          "spicenet.svg",
        ].map((file, i) => (
          <span key={file}>
            <img
              loading="lazy"
              src={"/logos/" + file}
              alt={["Base", "Aerodrome", "Aave", "Chainlink", ""][i]}
            />
            {i === 4 && "SpiceNet"}
          </span>
        ))}
      </div>
    </section>
  );
}
function FAQ() {
  return (
    <section id="risks" className="section wrap faq">
      <div>
        <h2>Before you trade</h2>
        <p>
          Understand the risks of leveraged positions and providing liquidity.
        </p>
        <a className="link" href={DOCS} target="_blank" rel="noreferrer">
          Read the docs <ArrowUpRight size={16} />
        </a>
      </div>
      <div>
        {questions.map(([q, a], i) => (
          <details key={q} open={i === 0}>
            <summary>
              {q}
              <Plus size={18} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
function End({ paused, toggle }: { paused: boolean; toggle: () => void }) {
  return (
    <>
      <section id="final" className="end">
        <img alt="" loading="lazy" src="/art/harbor.webp" />
        <div className="wrap">
          <h2>
            Your stocks. Your capital.
            <br />
            Your leverage.
          </h2>
          <Launch>Start trading with brokex protocol</Launch>
        </div>
      </section>
      <footer className="wrap">
        <div>
          <Brand />
          <small>© 2026 brokex protocol</small>
        </div>
        <div>
          <strong>Product</strong>
          {menu.map(([text, id]) => (
            <a href={"#" + id} key={text}>
              {text}
            </a>
          ))}
        </div>
        <div>
          <strong>Resources</strong>
          <a href="#compare">Spot vs derivatives</a>
          <a href="#orders">Onchain orders</a>
          <a href="#risks">Risks and FAQ</a>
          <a href={DOCS}>Documentation</a>
        </div>
        <div>
          <strong>Community</strong>
          {Object.entries(links)
            .slice(1)
            .map(([label, url]) => (
              <a key={label} href={url} target="_blank" rel="noreferrer">
                {label}
                <ArrowUpRight size={13} />
              </a>
            ))}
        </div>
        <div className="footline">
          <Sound />
          <button onClick={toggle}>
            {paused ? <Play size={14} /> : <Pause size={14} />}
            {paused ? "Play" : "Pause"} motion
          </button>
          <a href="#top">
            Back to top <ArrowUp size={14} />
          </a>
        </div>
      </footer>
    </>
  );
}
const motion = matchMedia("(prefers-reduced-motion: reduce)");
function App() {
  // The fragment target may not exist until React mounts the page.
  useEffect(() => {
    if (location.hash === "#costs") history.replaceState(null, "", "#orders");
    if (location.hash && !window.scrollY) {
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ behavior: "instant" });
    }
  }, []);
  const [asset, setAsset] = useState(0),
    [powered, power] = useState(true),
    [short, setShort] = useState(false),
    [paused, pause] = useState(motion.matches);
  useEffect(() => {
    const update = () => pause(motion.matches);
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("still", paused);
    if (paused) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px 60px 0px" },
    );
    const blocks = document.querySelectorAll(
      ".plates,.walk,.vaultFigure,.tradeInfo,.city",
    );
    blocks.forEach((el) => {
      el.classList.add("reveal");
      io.observe(el);
    });
    const rows = document.querySelectorAll(".stockRow, .logos");
    const waves = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        entry.target.classList.toggle("inView", entry.isIntersecting);
      }
    });
    rows.forEach((row) => {
      Array.from(row.children).forEach((item, index) => {
        (item as HTMLElement).style.setProperty("--order", String(index));
      });
      waves.observe(row);
    });
    return () => {
      waves.disconnect();
      rows.forEach((row) => row.classList.remove("inView"));
      io.disconnect();
      blocks.forEach((el) => el.classList.remove("reveal", "visible"));
    };
  }, [paused]);
  return (
    <div id="top">
      <a href="#mechanics" className="skip">
        Skip to content
      </a>
      <Header />
      <main>
        <Hero paused={paused} />
        <Markets
          select={(i) => {
            setAsset(i);
            power(true);
          }}
        />
        <Overview choose={setShort} paused={paused} />
        <Walkthrough short={short} choose={setShort} paused={paused} />
        <Comparison short={short} choose={setShort} paused={paused} />
        <Vault paused={paused} />
        <Simulator
          powered={powered}
          power={power}
          asset={asset}
          change={setAsset}
        />
        <Orders asset={asset} />
        <Layers paused={paused} />
        <Network />
        <FAQ />
      </main>
      <End paused={paused} toggle={() => pause(!paused)} />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
