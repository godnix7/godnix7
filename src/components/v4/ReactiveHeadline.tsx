"use client";

import { useEffect, useRef } from "react";

/**
 * Headline whose letters react to the pointer: nearby glyphs lift, gain weight and warm to amber.
 * Letters are aria-hidden spans; the h1 carries the readable text via aria-label.
 */
export default function ReactiveHeadline({ lines, className }: { lines: { text: string; className?: string }[]; className?: string }) {
  const root = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const glyphs = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-g]"));
    let centres: { x: number; y: number }[] = [];
    const measure = () => {
      centres = glyphs.map((g) => {
        const r = g.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 + window.scrollY };
      });
    };
    measure();
    let px = -9999, py = -9999, raf = 0;
    const paint = () => {
      raf = 0;
      const sy = window.scrollY;
      glyphs.forEach((g, i) => {
        const c = centres[i];
        const d = Math.hypot(c.x - px, c.y - sy - py);
        const p = Math.max(0, 1 - d / 240);
        g.style.setProperty("--p", (p * p).toFixed(3));
      });
    };
    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onLeave = () => {
      px = py = -9999;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", measure);
    const fontsReady = (document as Document & { fonts?: FontFaceSet }).fonts?.ready;
    fontsReady?.then(measure);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", measure);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const label = lines.map((l) => l.text).join(" ");
  let n = 0;
  return (
    <h1 ref={root} className={className} aria-label={label}>
      {lines.map((line) => (
        <span key={line.text} className={`rh-line ${line.className ?? ""}`} aria-hidden>
          {[...line.text].map((ch, i) => (
            <span key={i} data-g className="rh-g" style={{ ["--i" as string]: n++ }}>
              {ch === " " ? " " : ch}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}
