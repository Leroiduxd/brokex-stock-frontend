import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Plus,
  CodeXml,
} from "lucide-react";
import { links } from "./config";
import { Logo } from "./common";

type Direction = {
  short: boolean;
  choose: (short: boolean) => void;
  paused: boolean;
};
const examples = [
  [
    {
      step: "Fund",
      amount: "$300",
      label: "in buying power",
      description:
        "Start with $100 in USDC. At 3× leverage, the Vault lends you another $200 to buy stock tokens.",
      calc: ["$100 margin", "+", "$200 loan"],
    },
    {
      step: "Buy",
      amount: "3 NVDAc",
      label: "in your position",
      description:
        "At $100 each, brokex protocol buys three NVIDIA tokens on Aerodrome. Its smart contract tracks them for your position.",
      calc: ["$300", "÷", "$100 per token"],
    },
    {
      step: "Close",
      amount: "$130",
      label: "back to you",
      description:
        "If the price rises to $110, selling the three tokens brings in $330. Repaying the loan leaves your $100 margin plus a $30 gain before costs.",
      calc: ["$330 sale", "−", "$200 loan"],
    },
  ],
  [
    {
      step: "Borrow",
      amount: "1 NVDAc",
      label: "on loan",
      description:
        "You deposit USDC as collateral. The protocol borrows one NVIDIA token from the pool of tokens held for long positions.",
      calc: ["USDC margin", "→", "1 token borrowed"],
    },
    {
      step: "Sell",
      amount: "$100",
      label: "in sale proceeds",
      description:
        "The protocol sells the borrowed token on Aerodrome. The USDC from the sale and your margin now secure the position.",
      calc: ["1 NVDAc", "×", "$100 per token"],
    },
    {
      step: "Close",
      amount: "$20",
      label: "gross profit",
      description:
        "If the price falls to $80, the protocol buys back one token and returns it. The $20 difference is your gain before costs.",
      calc: ["$100 sale", "−", "$80 buyback"],
    },
  ],
];
function SideSwitch({ short, choose }: Direction) {
  return (
    <div className="tradeToggle" role="group" aria-label="Position direction">
      <button aria-pressed={!short} onClick={() => choose(false)}>
        <ArrowUpRight size={17} />
        Long
      </button>
      <button aria-pressed={short} onClick={() => choose(true)}>
        <ArrowDownLeft size={17} />
        Short
      </button>
    </div>
  );
}
function TradeArt({
  frame,
  stop,
  wallet = false,
}: {
  frame: number;
  stop: boolean;
  wallet?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [model, set] =
    useState<Awaited<ReturnType<typeof import("./coins").createCoins>>>();
  useEffect(() => {
    const canvas = ref.current!;
    let gone = false,
      instance: typeof model;
    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        try {
          const create = wallet
            ? (await import("./wallet")).createWallet
            : (await import("./coins")).createCoins;
          if (gone) return;
          instance = await create(canvas);
          if (gone) instance.dispose();
          else set(instance);
        } catch {
          /* Keep the pre-rendered scene on devices without WebGL. */
        }
      },
      { rootMargin: "180px" },
    );
    io.observe(canvas);
    const lost = () => {
      instance?.dispose();
      instance = undefined;
      set(undefined);
    };
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      gone = true;
      io.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      instance?.dispose();
    };
  }, [wallet]);
  useEffect(() => model?.show(frame, stop), [frame, stop, model]);
  return (
    <div className={wallet ? "spotTrade" : "coinStudio"} aria-hidden="true">
      <div className="contactShadow" />
      {!model && (
        <img
          src={(wallet ? "/art/wallet-" : "/art/trade-") + frame + ".webp"}
          alt=""
          loading="lazy"
        />
      )}
      <canvas ref={ref} className={model ? "ready" : ""} />
    </div>
  );
}
const duration = 7800;
export function Walkthrough(props: Direction) {
  return (
    <section
      className="walk wrap section"
      id="positions"
      aria-labelledby="margin-title"
    >
      <div className="walkHead">
        <h2 id="margin-title">How spot margin works</h2>
        <SideSwitch {...props} />
      </div>
      <TradeSlides {...props} />
    </section>
  );
}
function TradeSlides({ short, paused }: Direction) {
  const [step, setStep] = useState(0),
    [stopped, stop] = useState(false);
  const container = useRef<HTMLDivElement>(null),
    progress = useRef<HTMLSpanElement>(null),
    touch = useRef<[number, number]>([0, 0]);
  const steps = examples[Number(short)],
    slide = steps[step];
  const freeze = paused || stopped;
  const time = useRef(0);
  const [previousShort, setPreviousShort] = useState(short);
  if (previousShort !== short) {
    setPreviousShort(short);
    setStep(0);
  }
  useEffect(() => {
    time.current = 0;
  }, [short]);
  function select(next: number) {
    time.current = 0;

    setStep((next + steps.length) % steps.length);
  }
  useEffect(() => {
    const bar = progress.current!;
    if (freeze) {
      bar.style.transform = "scaleX(1)";
      return;
    }
    let interval = 0,
      last = 0,
      visible = false;
    const tick = () => {
      const now = performance.now();
      time.current += Math.min(200, now - last);
      last = now;
      bar.style.transform =
        "scaleX(" + Math.min(1, time.current / duration) + ")";
      if (time.current >= duration) {
        clearInterval(interval);
        time.current = 0;
        setStep((step + 1) % steps.length);
      }
    };
    function toggle() {
      clearInterval(interval);
      if (visible && !document.hidden) {
        last = performance.now();
        interval = window.setInterval(tick, 32);
      }
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.35;
        toggle();
      },
      { threshold: [0, 0.35] },
    );
    io.observe(container.current!);
    document.addEventListener("visibilitychange", toggle);
    return () => {
      io.disconnect();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", toggle);
    };
  }, [step, freeze, steps.length, short]);
  return (
    <div
      ref={container}
      role="region"
      aria-label="NVIDIA trade example"
      aria-roledescription="carousel"
    >
      <div
        className="storyStage"
        data-paused={freeze}
        onTouchStart={(e) => {
          touch.current = [e.touches[0].clientX, e.touches[0].clientY];
        }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touch.current[0],
            dy = e.changedTouches[0].clientY - touch.current[1];
          if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy))
            select(step + (dx > 0 ? -1 : 1));
        }}
      >
        <div className="storyBackdrop" aria-hidden="true">
          <svg viewBox="0 0 760 470" preserveAspectRatio="none">
            {Array.from({ length: 39 }, (_, i) => {
              const y =
                (short ? 120 + i * 6 : 364 - i * 6) +
                31 * Math.sin(i * 0.72) +
                15 * Math.sin(i * 1.6);
              const h = 14 + Math.abs(46 * Math.sin(i * 2.7));
              return (
                <g
                  key={i}
                  style={{
                    animationDelay: -i * 0.43 + "s",
                    transformOrigin: "0px " + y + "px",
                  }}
                >
                  <path
                    d={"M" + i * 21 + " " + (y - h * 0.8) + "v" + h * 1.6}
                    stroke="currentColor"
                  />
                  <rect
                    x={i * 21 - 5}
                    y={y - h / 2}
                    width="10"
                    height={h}
                    rx="2"
                    fill="currentColor"
                    opacity={i % 3 === 0 ? 0.45 : 1}
                  />
                </g>
              );
            })}
          </svg>
        </div>
        <div className="storyContent" aria-live={freeze ? "polite" : "off"}>
          <div className="tradePair">
            <Logo ticker="NVDA" />
            NVDAc / USDC <span>Example</span>
          </div>
          <div key={slide.step + short} className="storyMessage">
            <h3>
              <b>{slide.amount}</b>
              {slide.label}
            </h3>
            <p>{slide.description}</p>
            <div className="equation">
              {slide.calc[0]} <span>{slide.calc[1]}</span> {slide.calc[2]}
            </div>
          </div>
        </div>
        <TradeArt frame={step + Number(short) * 3} stop={freeze} />
      </div>
      <div className="storyFooter">
        <div className="chapters">
          {steps.map((s, i) => (
            <button
              key={i}
              aria-current={i === step ? "step" : undefined}
              onClick={() => select(i)}
            >
              <span>0{i + 1}</span> {s.step}
              <i>{i === step && <span ref={progress} />}</i>
            </button>
          ))}
        </div>
        <div className="playback">
          <button aria-label="Previous step" onClick={() => select(step - 1)}>
            <ChevronLeft />
          </button>
          {!paused && (
            <button
              aria-label={stopped ? "Play example" : "Pause example"}
              onClick={() => stop(!stopped)}
            >
              {stopped ? <Play /> : <Pause />}
            </button>
          )}
          <button
            aria-label={step === 2 ? "Replay example" : "Next step"}
            onClick={() => select(step + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <small className="tradeCosts">
        Illustration before fees, interest and slippage. Leverage can amplify
        losses and lead to liquidation.
      </small>
    </div>
  );
}

const longCopy =
  "When you go long, brokex buys stock tokens on Aerodrome. Our smart contract on Base holds them in a shared pool and can lend some to short sellers.";
const shortCopy =
  "Brokex sells the borrowed tokens. Our smart contract on Base holds the proceeds and your USDC margin as collateral.";

export function Comparison(props: Direction) {
  const { short } = props;
  const manager = short ? "ShortManager" : "LongManager";
  return (
    <section
      id="compare"
      className="tradeNetwork"
      aria-labelledby="holder-title"
    >
      <div className="wrap">
        <div className="tradeGrid">
          <div className="tradeInfo">
            <SideSwitch {...props} />
            <div className="holder" aria-live="polite">
              <div key={manager}>
                <h2 id="holder-title">
                  {short ? (
                    <>
                      We hold the USDC <em>from your sale.</em>
                    </>
                  ) : (
                    <>
                      We buy and hold <em>the stock tokens.</em>
                    </>
                  )}
                </h2>
                <p data-size={short ? longCopy : shortCopy}>
                  <span>{short ? shortCopy : longCopy}</span>
                </p>
              </div>
            </div>
            <a
              target="_blank"
              rel="noreferrer"
              className="contractSource"
              href={links.GitHub + "/blob/main/src/" + manager + ".sol"}
            >
              <CodeXml size={18} />
              View {manager} source code <ArrowUpRight size={16} />
            </a>
          </div>
          <TradeArt wallet frame={Number(short)} stop={props.paused} />
        </div>
        <details className="compareTypes">
          <summary>
            How does this differ from CFDs and perpetuals?
            <Plus size={20} />
          </summary>
          <div className="instruments">
            <div>
              <h3>Spot margin</h3>
              <p>
                We exchange USDC and stock tokens on the spot market. You pay
                interest on what you borrow.
              </p>
            </div>
            <div>
              <h3>CFDs</h3>
              <p>
                You settle the price difference with a provider in cash. You
                receive no stock tokens.
              </p>
            </div>
            <div>
              <h3>Perpetual futures</h3>
              <p>
                You trade a contract that tracks the price. You may pay or
                receive funding.
              </p>
            </div>
          </div>
        </details>
        <p className="tokenRights">
          Trading a stock token doesn’t automatically make you a shareholder.
          Rights depend on the issuer.{" "}
          <a href="#risks">
            Token rights and risks <ArrowRight size={14} />
          </a>
        </p>
      </div>
    </section>
  );
}
