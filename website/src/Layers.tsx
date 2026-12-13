import { type CSSProperties, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Mouse,
  Layers3,
  Files,
  Landmark,
} from "lucide-react";
const layers = [
  [
    "brokex protocol",
    "Trading interface",
    "Choose a stock, post USDC and go long or short. Set a take profit or stop loss, then review the position before you sign.",
    "brokex.svg",
  ],
  [
    "SpiceNet",
    "Funding",
    "Spice Flow can route deposits from supported blockchains. Where card funding is available, a debit or credit card can be another way in. Check the app for routes in your region.",
    "spicenet.svg",
  ],
  [
    "USDC Vault",
    "Long financing",
    "Liquidity providers deposit USDC into a shared pool. When you go long, the Vault lends the extra USDC you need to buy stock tokens. Borrowing interest goes to the pool.",
  ],
  [
    "LongManager",
    "Short inventory",
    "To open a short, you borrow stock tokens from available inventory managed by LongManager. When you close, the protocol buys back and returns the same number of tokens.",
  ],
  [
    "Aerodrome",
    "Spot execution",
    "Aerodrome pools swap USDC for stock tokens, or stock tokens for USDC. A long buys first. A short sells first. Closing the position reverses the swap.",
    "aerodrome.png",
  ],
  [
    "Chainlink",
    "Price checks",
    "Chainlink supplies an independent price reference. The protocol can check a swap quote against that reference to flag large price gaps. The pool still determines the execution price.",
    "chainlink.png",
  ],
  [
    "Aave",
    "Idle liquidity",
    "The Vault can supply unused USDC to Aave after setting aside reserves. This portion can earn variable yield for depositors until the Vault needs the funds again.",
    "aave.svg",
  ],
  [
    "Tokenized stocks",
    "Asset issuance",
    "Issuers create the stock tokens traded on Base. For example, Coinbase issues B20 stock tokens linked to U.S. shares. Rights and eligibility depend on the issuer and the token.",
  ],
  [
    "Base",
    "Settlement",
    "Base is the blockchain where brokex protocol runs. Its ledger records swaps, loans and Vault deposits, bringing the contracts and stock tokens together on one network.",
    "base.png",
  ],
] as const;
const last = layers.length - 1;
export function Layers({ paused }: { paused: boolean }) {
  const gesture = useRef<number | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (paused) return;
    const view = canvas.current!;
    const controller = new AbortController();
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        try {
          const { playTower } = await import("./towerScene");
          if (!controller.signal.aborted)
            await playTower(view, controller.signal);
        } catch {
          // Keep the original Cycles images if the 3D assets or WebGL are unavailable.
        }
      },
      { rootMargin: "550px" },
    );
    observer.observe(view);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [paused]);
  const track = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const [index, show] = useState(0);
  const [visible, setVisible] = useState(false);
  const active = useRef(0);
  const previous = useRef(0);
  const [title, role, copy, logo] = layers[index];

  function measure() {
    const block = track.current!,
      panel = pane.current!;
    const start =
      window.scrollY +
      block.getBoundingClientRect().top -
      parseFloat(getComputedStyle(panel).top);
    return { start, span: block.offsetHeight - panel.offsetHeight };
  }
  function select(next: number) {
    active.current = next;
    show(next);
  }
  function jump(y: number) {
    window.scrollTo({ top: y, behavior: "instant" });
    previous.current = window.scrollY;
  }
  function go(i: number) {
    const next = Math.max(0, Math.min(last, i));
    const { start, span } = measure();
    pane.current?.style.removeProperty("--exit");
    if (span > 1) jump(start + (span * next) / last);
    select(next);
  }

  useEffect(() => {
    const panel = pane.current!;
    let followingLink = false;
    let inRange = false;
    const visibility = new IntersectionObserver(([entry]) => {
      inRange = entry.isIntersecting;
      setVisible(inRange);
      if (!inRange && entry.boundingClientRect.top > 0) {
        panel.style.removeProperty("--exit");
        select(0);
      }
    });
    visibility.observe(panel);
    previous.current = window.scrollY;

    // Leave smooth navigation to another section alone while it crosses the tower.
    function navigate(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      followingLink = true;
      if (link.getAttribute("href") === "#layers") select(0);
    }
    function resume() {
      followingLink = false;
    }
    function read() {
      const y = window.scrollY,
        before = previous.current;
      previous.current = y;
      if (followingLink || y === before || !inRange) return;
      const { start, span } = measure();
      if (span <= 1) return;
      const end = start + span;
      // The final gallery has no successor to push it out of frame.
      if (y > end || before > end) {
        const exit = Math.max(
          0,
          Math.min(1, (y - end) / (panel.offsetHeight * 0.52)),
        );
        panel.style.setProperty("--exit", -43 * exit + "%");
      }
      if (y < before) {
        // Skip just the pinned distance. Keep the current picture and the
        // upward movement, including when returning from below the last floor.
        if (y >= start && y < end) jump(start - (Math.min(before, end) - y));
        return;
      }
      if (y < start || before > end) return;
      // If the visitor changes direction again while the tower is still
      // visible, resume at that floor rather than replaying earlier ones.
      let position = y - start;
      if (before <= start + 1 && active.current > 0) {
        position += (span * active.current) / last;
        jump(start + position);
      }
      const next = Math.min(last, Math.round((position * last) / span));
      if (next !== active.current) select(next);
    }
    window.addEventListener("scroll", read, { passive: true });
    document.addEventListener("click", navigate);
    document.addEventListener("scrollend", resume);
    window.addEventListener("wheel", resume, { passive: true });
    window.addEventListener("touchstart", resume, { passive: true });
    return () => {
      visibility.disconnect();
      window.removeEventListener("scroll", read);
      document.removeEventListener("click", navigate);
      document.removeEventListener("scrollend", resume);
      window.removeEventListener("wheel", resume);
      window.removeEventListener("touchstart", resume);
    };
  }, []);
  const Icon = index === 2 ? Landmark : index === 3 ? Files : Layers3;
  return (
    <section id="layers" aria-label="Protocol layers">
      <div className="wrap center layerHeading">
        <h2>
          Behind <em>every trade</em>
        </h2>
        <p>
          Follow a position through nine layers, from your first click to
          settlement on Base.
        </p>
      </div>
      <div ref={track} className={paused ? "flight manual" : "flight"}>
        <div
          ref={pane}
          className="observatory"
          onKeyDown={(e) => {
            if (
              [
                "ArrowRight",
                "ArrowDown",
                "ArrowLeft",
                "ArrowUp",
                "Home",
                "End",
              ].includes(e.key)
            ) {
              e.preventDefault();
              go(
                e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? last
                    : index +
                      (["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : -1),
              );
            }
          }}
        >
          <div className="wrap floors">
            <div className="story">
              <div aria-live="polite" aria-atomic="true">
                <div key={index} className="storyText">
                  <small>
                    {String(index + 1).padStart(2, "0")} / 09 <i /> {role}
                  </small>
                  <h3>
                    {logo && [4, 5, 6, 8].includes(index) ? (
                      <img
                        className="floorWord"
                        src={"/logos/" + logo}
                        alt={title}
                      />
                    ) : (
                      <>
                        {logo ? (
                          <img src={"/logos/" + logo} alt="" />
                        ) : (
                          <Icon size={28} />
                        )}
                        {title}
                      </>
                    )}
                  </h3>
                  <p>{copy}</p>
                </div>
              </div>
              <div className="travelTools">
                <button
                  type="button"
                  disabled={!index}
                  aria-label="Previous layer"
                  onClick={() => go(index - 1)}
                >
                  <ArrowUp size={18} />
                </button>
                <button
                  type="button"
                  disabled={index === last}
                  aria-label="Next layer"
                  onClick={() => go(index + 1)}
                >
                  <ArrowDown size={18} />
                </button>
                <span>
                  <Mouse size={16} /> Scroll to explore
                </span>
                <a href="#risks">Skip layers</a>
              </div>
            </div>
            <div
              className={visible && !paused ? "shaft playing" : "shaft"}
              aria-hidden="true"
              onPointerDown={(e) => {
                if (e.isPrimary && e.button === 0) {
                  gesture.current = e.clientX;
                  e.currentTarget.setPointerCapture(e.pointerId);
                }
              }}
              onPointerCancel={() => (gesture.current = null)}
              onPointerUp={(e) => {
                if (e.isPrimary && gesture.current !== null) {
                  const distance = e.clientX - gesture.current;
                  gesture.current = null;
                  if (Math.abs(distance) > 45)
                    go(index + (distance < 0 ? 1 : -1));
                }
              }}
            >
              {layers.map(([name], i) => {
                const src = "/art/tower/" + (i + 1) + ".webp";
                return (
                  <div
                    key={name}
                    className="elevation"
                    style={
                      {
                        "--silhouette": "url(" + src + ")",
                        zIndex: layers.length - i,
                      } as CSSProperties
                    }
                  >
                    <div className="miniature">
                      <img
                        data-pos={
                          i === index ? "here" : i < index ? "above" : "below"
                        }
                        src={src}
                        width={980}
                        height={1400}
                        loading="lazy"
                        decoding="async"
                        alt=""
                      />
                    </div>
                  </div>
                );
              })}
              <canvas ref={canvas} />
            </div>
            <div className="floorKeys" role="group" aria-label="Select a layer">
              {layers.map(([name], i) => (
                <button
                  type="button"
                  key={name}
                  onClick={() => go(i)}
                  aria-label={name}
                  aria-pressed={i === index}
                  title={name}
                >
                  <span />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
