// TearTicket: confirm by tearing the stub off a paper ticket. The stub is a real button,
// so a click, Enter or Space does the same. No dependencies besides react.
// Style with --ticket, --ticket-ink, --stub, --stub-ink.
import { useRef, useState, type PointerEvent, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** What the stub says, e.g. "Pull to order". */
  action: string;
  /** Shown where the stub was. */
  done: ReactNode;
  torn: boolean;
  onTear: () => void;
};
const PULL = 64;

export function TearTicket({ children, action, done, torn, onTear }: Props) {
  const [at, setAt] = useState({ x: 0, y: 0 });
  const [falling, setFalling] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  const tear = () => {
    if (falling || torn) return;
    dragged.current = false; // or the next keyboard press would be ignored
    start.current = null;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setAt({ x: 0, y: 0 }); onTear(); return; }
    setFalling(true);
    setTimeout(() => { setFalling(false); setAt({ x: 0, y: 0 }); onTear(); }, 480);
  };
  const down = (e: PointerEvent<HTMLElement>) => {
    dragged.current = false;
    start.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!start.current) return;
    const x = e.clientX - start.current.x, y = Math.max(0, e.clientY - start.current.y);
    if (Math.hypot(x, y) > 6) dragged.current = true;
    setAt({ x: x * 0.35, y: y * 0.6 });
    if (y * 0.6 > PULL) tear();
  };
  const up = () => { if (start.current) { start.current = null; setAt({ x: 0, y: 0 }); } };

  const hole = "radial-gradient(circle at 50% 0,#0000 5px,#000 5.5px)";
  return (
    <div style={{ filter: "drop-shadow(0 10px 14px rgb(0 0 0/.16))" }}>
      <div style={{ background: "var(--ticket,#fff)", color: "var(--ticket-ink,#111)", padding: "20px 20px 22px", borderRadius: "6px 6px 0 0" }}>{children}</div>
      {torn ? (
        <div role="status" style={{ background: "var(--ticket,#fff)", color: "var(--ticket-ink,#111)", padding: "14px 20px 20px",
          mask: "conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/14px 100%",
          WebkitMask: "conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/14px 100%" }}>{done}</div>
      ) : (
        <button type="button" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          onClick={() => { if (!dragged.current) tear(); dragged.current = false; }}
          style={{ display: "block", width: "100%", minHeight: 64, border: 0, padding: "18px 20px", font: "inherit", fontWeight: 700,
            background: "var(--stub,#111)", color: "var(--stub-ink,#fff)", cursor: "grab", touchAction: "none",
            borderRadius: "0 0 6px 6px", transformOrigin: "0 0",
            mask: `${hole} 50% 0/16px 100%`, WebkitMask: `${hole} 50% 0/16px 100%`,
            transform: falling ? `translate(${at.x + 30}px,${at.y + 420}px) rotate(24deg)` : `translate(${at.x}px,${at.y}px) rotate(${at.y * 0.09}deg)`,
            opacity: falling ? 0 : 1,
            transition: falling ? "transform .48s cubic-bezier(.5,0,.9,.6),opacity .48s ease-in" : start.current ? "none" : "transform .25s cubic-bezier(.2,1.4,.4,1)" }}>
          {action}
        </button>
      )}
    </div>
  );
}
