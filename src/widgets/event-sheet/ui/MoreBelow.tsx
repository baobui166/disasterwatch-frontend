import { type RefObject, useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";

// How many list rows are not fully in view below, in a scroll area whose
// scrollbar is hidden (index.css). 0 once scrolled to the end.
function useRowsBelow(ref: RefObject<HTMLElement | null>, watch: unknown): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      if (el.scrollTop >= el.scrollHeight - el.clientHeight - 2) return setCount(0);
      const bottom = el.getBoundingClientRect().bottom;
      let below = 0;
      for (const row of el.querySelectorAll("li")) {
        if (row.getBoundingClientRect().bottom > bottom + 1) below++;
      }
      setCount(below);
    };
    // After layout, and again whenever the area scrolls or changes size.
    const frame = requestAnimationFrame(update);
    el.addEventListener("scroll", update, { passive: true });
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    resize?.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", update);
      resize?.disconnect();
    };
  }, [ref, watch]);

  return count;
}

// "12 more events ▾" floating at the bottom of the list: says there is more
// (no scrollbar shows it) and scrolls down on tap. Gone at the end.
export function MoreBelow({
  scrollRef,
  watch,
}: {
  scrollRef: RefObject<HTMLElement | null>;
  // Recount when this changes (the listed events).
  watch: unknown;
}) {
  const { t } = useTranslation("map");
  const count = useRowsBelow(scrollRef, watch);
  if (count === 0) return null;

  const scrollDown = () => {
    const el = scrollRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ top: el.clientHeight * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <button
      type="button"
      onClick={scrollDown}
      aria-label={t("sheet.moreBelowLabel", { count })}
      className="absolute bottom-3 left-1/2 z-10 flex h-9 -translate-x-1/2 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-[12.5px] font-semibold whitespace-nowrap text-background shadow-[0_6px_16px_rgb(0_0_0/0.18)]"
    >
      {t("sheet.moreBelow", { count })}
      <ChevronDown aria-hidden className="size-3.5" strokeWidth={2.5} />
    </button>
  );
}
