import { useEffect, useRef, useState } from "react";

/** Frame times on the visitor's own device. Hidden unless the address ends in ?stats. */
export function Readout() {
  const el = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(new URLSearchParams(window.location.search).has("stats")), []);
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    let before = performance.now();
    let [total, count, worst] = [0, 0, 0];
    const tick = (now: number) => {
      const gap = now - before;
      before = now;
      total += gap;
      count += 1;
      worst = Math.max(worst, gap);
      if (total > 500 && el.current) {
        el.current.textContent = `${Math.round((count * 1000) / total)} fps, worst frame ${Math.round(worst)} ms`;
        total = count = worst = 0;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [open]);
  if (!open) return null;
  return (
    <p
      ref={el}
      className="pointer-events-none fixed top-20 left-3 z-50 rounded-md bg-night px-3 py-1.5 font-mono text-xs text-on-night"
    />
  );
}
