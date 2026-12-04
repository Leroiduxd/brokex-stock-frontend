"use client";

import { useEffect, useId, useRef } from "react";

const SHAPES = {
  left: {
    from: [
      [252, 162],
      [224, 224],
      [224, 288],
      [252, 350],
    ],
    to: [
      [256, 96],
      [128, 222],
      [128, 336],
      [184, 270],
    ],
  },
  cleft: {
    from: [
      [256, 214],
      [256, 256],
      [256, 298],
    ],
    to: [
      [252, 162],
      [208, 256],
      [252, 350],
    ],
  },
  cright: {
    from: [
      [256, 214],
      [256, 298],
      [256, 256],
    ],
    to: [
      [260, 162],
      [260, 350],
      [304, 256],
    ],
  },
  right: {
    from: [
      [260, 350],
      [288, 288],
      [288, 224],
      [260, 162],
    ],
    to: [
      [256, 416],
      [384, 290],
      [384, 176],
      [328, 242],
    ],
  },
} as const;

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function easeOutBack(t: number) {
  const c1 = 1.35;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutQuart(t: number) {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function buildPath(
  fromPts: readonly (readonly [number, number])[],
  toPts: readonly (readonly [number, number])[],
  t: number
) {
  return (
    "M" +
    fromPts
      .map((p, i) => {
        const x = lerp(p[0], toPts[i][0], t);
        const y = lerp(p[1], toPts[i][1], t);
        return `${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join("L") +
    "Z"
  );
}

export function BrokexLoader({ size = 68 }: { size?: number }) {
  const uid = useId().replace(/:/g, "");
  const clipId = `brokex-clip-${uid}`;
  const gradId = `brokex-glint-${uid}`;

  const pLeftRef = useRef<SVGPathElement>(null);
  const pCLeftRef = useRef<SVGPathElement>(null);
  const pCRightRef = useRef<SVGPathElement>(null);
  const pRightRef = useRef<SVGPathElement>(null);

  const cLeftRef = useRef<SVGPathElement>(null);
  const cCLeftRef = useRef<SVGPathElement>(null);
  const cCRightRef = useRef<SVGPathElement>(null);
  const cRightRef = useRef<SVGPathElement>(null);
  const glintRef = useRef<SVGRectElement>(null);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const setFacet = (
      pEl: SVGPathElement | null,
      cEl: SVGPathElement | null,
      d: string,
      opacity: number
    ) => {
      if (pEl) {
        pEl.setAttribute("d", d);
        pEl.setAttribute("opacity", opacity.toFixed(3));
      }
      if (cEl) {
        cEl.setAttribute("d", d);
      }
    };

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      const cycle = (elapsed % 2.8) / 2.8;

      let coreT = 0;
      if (cycle >= 0.04 && cycle < 0.34) {
        coreT = easeOutBack((cycle - 0.04) / 0.3);
      } else if (cycle >= 0.34 && cycle < 0.72) {
        coreT = 1;
      } else if (cycle >= 0.72 && cycle < 0.94) {
        coreT = 1 - easeInOutQuart((cycle - 0.72) / 0.22);
      }

      let bladeT = 0;
      if (cycle >= 0.14 && cycle < 0.46) {
        bladeT = easeOutBack((cycle - 0.14) / 0.32);
      } else if (cycle >= 0.46 && cycle < 0.7) {
        bladeT = 1;
      } else if (cycle >= 0.7 && cycle < 0.9) {
        bladeT = 1 - easeInOutQuart((cycle - 0.7) / 0.2);
      }

      let alpha = 1;
      if (cycle < 0.06) alpha = cycle / 0.06;
      else if (cycle > 0.92) alpha = Math.max(0, (1 - cycle) / 0.08);

      setFacet(
        pCLeftRef.current,
        cCLeftRef.current,
        buildPath(SHAPES.cleft.from, SHAPES.cleft.to, coreT),
        alpha
      );
      setFacet(
        pCRightRef.current,
        cCRightRef.current,
        buildPath(SHAPES.cright.from, SHAPES.cright.to, coreT),
        alpha
      );
      setFacet(
        pLeftRef.current,
        cLeftRef.current,
        buildPath(SHAPES.left.from, SHAPES.left.to, bladeT),
        alpha * Math.min(1, bladeT * 2.5 + 0.1)
      );
      setFacet(
        pRightRef.current,
        cRightRef.current,
        buildPath(SHAPES.right.from, SHAPES.right.to, bladeT),
        alpha * Math.min(1, bladeT * 2.5 + 0.1)
      );

      if (glintRef.current) {
        if (cycle >= 0.45 && cycle <= 0.72) {
          const g = (cycle - 0.45) / 0.27;
          const pos = lerp(-240, 480, easeInOutQuart(g));
          glintRef.current.setAttribute("y", pos.toFixed(1));
          glintRef.current.setAttribute(
            "opacity",
            Math.sin(g * Math.PI).toFixed(3)
          );
        } else {
          glintRef.current.setAttribute("opacity", "0");
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <svg
      width={size}
      height={size}
      viewBox="80 80 352 352"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="overflow-visible"
      aria-label="Loading chart"
    >
      <defs>
        <clipPath id={clipId}>
          <path ref={cLeftRef} />
          <path ref={cCLeftRef} />
          <path ref={cCRightRef} />
          <path ref={cRightRef} />
        </clipPath>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      <path ref={pLeftRef} fill="#E4E7EB" />
      <path ref={pCLeftRef} fill="#E4E7EB" />
      <path ref={pCRightRef} fill="#E4E7EB" />
      <path ref={pRightRef} fill="#E4E7EB" />

      <g clipPath={`url(#${clipId})`}>
        <rect
          ref={glintRef}
          x="-200"
          y="-100"
          width="900"
          height="85"
          transform="rotate(-35 256 256)"
          fill={`url(#${gradId})`}
          opacity="0"
        />
      </g>
    </svg>
  );
}
