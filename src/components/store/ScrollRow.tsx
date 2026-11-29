"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "./ui";

/**
 * A row of chips that scrolls sideways - by swipe, trackpad, or the arrow buttons at each end. An arrow shows only
 * while there is more to see that way, over a fade so the chips beneath don't look cut off.
 */
export function ScrollRow({ className, label, children }: { className?: string; label?: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false });

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const check = () => setEdge({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    check();
    el.addEventListener("scroll", check, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(check);
    ro?.observe(el);
    if (el.firstElementChild) ro?.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", check);
      ro?.disconnect();
    };
  }, [children]);

  const go = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * Math.max(160, row.current.clientWidth * 0.7), behavior: "smooth" });

  const arrow = (dir: 1 | -1, on: boolean) => (
    <div
      className={cx(
        "pointer-events-none absolute inset-y-0 z-10 flex items-center transition-opacity duration-200",
        dir < 0 ? "left-0 bg-gradient-to-r pl-1 pr-6 sm:pl-2" : "right-0 bg-gradient-to-l pl-6 pr-1 sm:pr-2",
        "from-sea-cream via-sea-cream/90 to-transparent",
        on ? "opacity-100" : "opacity-0",
      )}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label={dir < 0 ? "Scroll left" : "Scroll right"}
        onClick={() => go(dir)}
        className={cx(
          "grid size-8 place-items-center rounded-full border border-sea-line bg-white text-sea-ink shadow-sm transition hover:border-sea-ink/30 active:scale-95",
          on ? "pointer-events-auto" : "pointer-events-none",
        )}
      >
        {dir < 0 ? <ChevronLeft className="size-4" strokeWidth={2.5} /> : <ChevronRight className="size-4" strokeWidth={2.5} />}
      </button>
    </div>
  );

  return (
    <div className={cx("relative -mx-4 sm:-mx-6", className)}>
      <div ref={row} aria-label={label} className="flex items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      {arrow(-1, edge.left)}
      {arrow(1, edge.right)}
    </div>
  );
}
