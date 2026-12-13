import { useRef } from "react";

type DialProps = {
  label: string;
  value: number;
  stops: number;
  readout: string;
  tune: (n: number) => void;
};

export function TVDial({ label, value, stops, readout, tune }: DialProps) {
  const gesture = useRef<{
    x: number;
    y: number;
    start: number;
    moved: boolean;
  } | null>(null);
  const tick = (n: number) => -135 + (270 * n) / (stops - 1);
  const move = (next: number) => tune(Math.max(0, Math.min(stops - 1, next)));
  const channel = label === "Channel";
  return (
    <div className="tuner">
      <div className="dialCaption">{label}</div>
      <button
        type="button"
        className="rotary"
        aria-label={label + " dial, " + readout}
        title={label + " · " + readout + " · Click, drag or use arrow keys"}
        onClick={(e) => {
          if (!e.detail || !gesture.current?.moved) tune((value + 1) % stops);
          gesture.current = null;
        }}
        onKeyDown={(e) => {
          const keys: Record<string, number> = {
            ArrowDown: value - 1,
            ArrowUp: value + 1,
            ArrowLeft: value - 1,
            ArrowRight: value + 1,
            Home: 0,
            End: stops - 1,
          };
          if (e.key in keys) {
            e.preventDefault();
            move(keys[e.key]);
          }
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          gesture.current = {
            x: e.clientX,
            y: e.clientY,
            start: value,
            moved: false,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const g = gesture.current;
          if (!g || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const delta = e.clientX - g.x + g.y - e.clientY;
          if (Math.abs(delta) > 4) g.moved = true;
          if (g.moved) move(g.start + Math.round(delta / (channel ? 15 : 6)));
        }}
        onPointerCancel={() => (gesture.current = null)}
      >
        <svg aria-hidden="true" viewBox="0 0 120 120">
          {Array.from({ length: stops }, (_, i) => (
            <path
              key={i}
              d={channel || i % 5 === 4 ? "M60 15v6" : "M60 17v4"}
              stroke="currentColor"
              strokeWidth={channel ? 1.8 : 1.1}
              transform={"rotate(" + tick(i) + " 60 60)"}
            />
          ))}
          {(channel ? [1, 2, 3, 4, 5, 6, 7] : [1.1, 2, 3]).map((n, i) => {
            const a =
              ((channel ? tick(i) : tick([0, 9, 19][i])) * Math.PI) / 180;
            return (
              <text
                key={n}
                x={60 + 51 * Math.sin(a)}
                y={60 - 51 * Math.cos(a) + 3.6}
                textAnchor="middle"
                fill="currentColor"
              >
                {n}
              </text>
            );
          })}
        </svg>
        <span className="dialOuter">
          <span
            className="dialInner"
            style={{ transform: "rotate(" + tick(value) + "deg)" }}
          >
            <i />
          </span>
        </span>
      </button>
      <output className="dialValue">{readout}</output>
    </div>
  );
}
