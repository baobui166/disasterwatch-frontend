import type { CSSProperties } from "react";
import { cn } from "@/shared/lib";

// The red map pin; its tip is the place, with a shadow on the ground. It sits
// over a map (z-index above Leaflet's panes) and lets clicks through.
export function PlacePin({ style, className }: { style?: CSSProperties; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-[700] -translate-x-1/2 -translate-y-full",
        className,
      )}
      style={style}
    >
      <svg
        viewBox="0 0 32 42"
        className="block h-[42px] w-8 drop-shadow-[0_2px_3px_rgb(0_0_0/0.25)]"
      >
        <path
          d="M16 1C7.7 1 1 7.6 1 15.8 1 26.9 16 41 16 41s15-14.1 15-25.2C31 7.6 24.3 1 16 1z"
          fill="var(--sos)"
          stroke="#fff"
          strokeWidth="2"
        />
        <circle cx="16" cy="15.5" r="5.5" fill="#fff" />
      </svg>
      <span className="absolute -bottom-1 left-1/2 h-1.5 w-3 -translate-x-1/2 rounded-full bg-black/25" />
    </div>
  );
}
