// TurnDial: pick a number by turning a knob. Mouse, touch and keyboard. No dependencies besides react.
// Style with --dial (knob), --dial-ink (marks, number), --dial-size.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

type Props = {
  value: number; min: number; max: number;
  onChange: (n: number) => void;
  label: string;
  /** Small word under the number. */
  unit?: string;
  /** Degrees of turn per step. */
  step?: number;
};

export function TurnDial({ value, min, max, onChange, label, unit, step = 14 }: Props) {
  const [turn, setTurn] = useState(0);
  const drag = useRef<{ angle: number; sum: number; from: number } | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const angleOf = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
  };
  const set = (n: number) => {
    if (n === value) return;
    navigator.vibrate?.(5);
    onChange(n);
  };
  const down = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { angle: angleOf(e), sum: 0, from: value };
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const a = angleOf(e);
    d.sum += ((a - d.angle + 540) % 360) - 180;
    d.angle = a;
    // Stop dead at the ends, so turning back responds at once.
    d.sum = Math.min((max - d.from) * step, Math.max((min - d.from) * step, d.sum));
    setTurn(d.sum);
    set(clamp(d.from + Math.round(d.sum / step)));
  };
  const end = () => { drag.current = null; setTurn(0); };
  const key = (e: KeyboardEvent) => {
    const to = { ArrowUp: value + 1, ArrowRight: value + 1, ArrowDown: value - 1, ArrowLeft: value - 1,
      PageUp: value + 5, PageDown: value - 5, Home: min, End: max }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    set(clamp(to));
  };
  const base = drag.current ? drag.current.from : value;
  return (
    <div role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max}
      aria-valuenow={value} aria-valuetext={unit ? `${value} ${unit}` : undefined}
      onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onKeyDown={key}
      style={{ position: "relative", width: "var(--dial-size,168px)", aspectRatio: "1", borderRadius: "50%",
        touchAction: "none", cursor: "grab", userSelect: "none", WebkitUserSelect: "none",
        background: "var(--dial,#fff)", color: "var(--dial-ink,#111)" }}>
      <svg viewBox="-100 -100 200 200" aria-hidden="true" style={{ position: "absolute", inset: 0,
        transform: `rotate(${(base - min) * step + turn}deg)`, transition: drag.current ? "none" : "transform .18s ease-out" }}>
        {Array.from({ length: 36 }, (_, i) => (
          <line key={i} y1={-92} y2={i ? -82 : -62} stroke="currentColor" strokeWidth={i ? 2.5 : 9}
            strokeLinecap="round" opacity={i ? 0.45 : 1} transform={`rotate(${i * 10})`} />
        ))}
      </svg>
      <span style={{ position: "absolute", inset: 0, display: "grid", placeContent: "center", textAlign: "center", lineHeight: 1 }}>
        <b style={{ font: "inherit", fontFamily: "var(--dial-font,inherit)", fontSize: "calc(var(--dial-size,168px)*.34)", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{value}</b>
        {unit && <span style={{ fontSize: 14, marginTop: 4 }}>{unit}</span>}
      </span>
    </div>
  );
}
