import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import type { AlertLevel, DisasterEvent } from "@/entities/event";
import { cn } from "@/shared/lib";
import mapImage from "./vietnam-map-dark.jpg";
import { HOANG_SA, MAP_SIZE, project, TRUONG_SA } from "../lib/projection";

const { width: W, height: H } = MAP_SIZE;

const LEVEL_FILL: Record<Exclude<AlertLevel, "unknown">, string> = {
  green: "var(--alert-green)",
  orange: "var(--alert-orange)",
  red: "var(--alert-red)",
};

// The land that the image cuts off at its left and top edges fades into the
// panel; the sea is already the panel's colour.
const FADE: CSSProperties = {
  maskImage:
    "linear-gradient(to right, transparent, #000 9%), linear-gradient(to bottom, transparent, #000 7%)",
  maskComposite: "intersect",
  WebkitMaskImage:
    "linear-gradient(to right, transparent, #000 9%), linear-gradient(to bottom, transparent, #000 7%)",
  WebkitMaskComposite: "source-in",
};

const point = (lat: number, lng: number) => {
  const { x, y } = project(lat, lng);
  return { cx: x * W, cy: y * H };
};
const place = (lat: number, lng: number): CSSProperties => {
  const { x, y } = project(lat, lng);
  return { left: `${x * 100}%`, top: `${y * 100}%` };
};

// A dashed frame around an archipelago's islands, in image pixels.
function Frame({ islands, pad }: { islands: readonly [number, number][]; pad: number }) {
  const pts = islands.map(([lat, lng]) => point(lat, lng));
  const x0 = Math.min(...pts.map((p) => p.cx)) - pad;
  const y0 = Math.min(...pts.map((p) => p.cy)) - pad;
  const x1 = Math.max(...pts.map((p) => p.cx)) + pad;
  const y1 = Math.max(...pts.map((p) => p.cy)) + pad;
  return (
    <>
      <rect
        x={x0}
        y={y0}
        width={x1 - x0}
        height={y1 - y0}
        rx={pad * 1.4}
        fill="rgb(8 222 91 / 0.04)"
        stroke="rgb(255 255 255 / 0.38)"
        strokeWidth={3}
        strokeDasharray="10 9"
      />
      {pts.map((p, i) => (
        <circle key={i} {...p} r={7} fill="#e9ebe7" />
      ))}
    </>
  );
}

// "Quần đảo Hoàng Sa (Việt Nam)": the name, then "(Việt Nam)" on a line of its own.
const splitCountry = (label: string) => {
  const match = /^(.*?)\s*(\(.*\))$/.exec(label);
  return match ? [match[1], match[2]] : [label, ""];
};

function Label({
  at,
  className,
  children,
}: {
  at: [number, number];
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      style={place(...at)}
      className={cn(
        "absolute -translate-x-1/2 -translate-y-1/2 text-center text-[9px] leading-tight whitespace-nowrap text-white/50 md:text-[10.5px]",
        className,
      )}
    >
      {children}
    </span>
  );
}

function Archipelago({ at, label }: { at: [number, number]; label: string }) {
  const [name, country] = splitCountry(label);
  return (
    <Label at={at} className="text-[8px] font-bold tracking-wide text-white md:text-[10.5px]">
      {name}
      <small className="block text-[0.85em] font-medium tracking-normal text-white/70">
        {country}
      </small>
    </Label>
  );
}

// Viet Nam with the Hoang Sa and Truong Sa archipelagos, its islands dotted
// and framed, the names in the reader's language, and the events of the week
// as dots in their alert colour. One image for screen readers: what it shows.
export function VietnamMap({ events, className }: { events: DisasterEvent[]; className?: string }) {
  const { t } = useTranslation("auth");
  const { t: tm } = useTranslation("map");
  const cities: [string, number, number][] = [
    [t("panel.hanoi"), 21.03, 105.85],
    [t("panel.danang"), 16.05, 108.2],
    [t("panel.hcmc"), 10.78, 106.7],
  ];

  return (
    <div
      role="img"
      aria-label={t("panel.mapLabel")}
      style={FADE}
      className={cn("relative aspect-[1547/1658] select-none", className)}
    >
      <img src={mapImage} alt="" className="absolute inset-0 size-full" draggable={false} />
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full">
        <Frame islands={HOANG_SA} pad={34} />
        <Frame islands={TRUONG_SA} pad={38} />
        {cities.map(([name, lat, lng]) => (
          <circle
            key={name}
            {...point(lat, lng)}
            r={7}
            fill="none"
            stroke="rgb(255 255 255 / 0.8)"
            strokeWidth={3}
          />
        ))}
        {events.map((e) => {
          if (e.alertLevel === "unknown") return null;
          const [lng, lat] = e.location.coordinates;
          const p = point(lat, lng);
          const fill = { fill: LEVEL_FILL[e.alertLevel] };
          return (
            <g key={e.id}>
              <circle
                {...p}
                r={24}
                style={fill}
                className="origin-center opacity-35 [transform-box:fill-box] motion-safe:animate-map-pulse"
              />
              <circle {...p} r={17} style={fill} stroke="#101115" strokeWidth={5} />
            </g>
          );
        })}
      </svg>

      <Label
        at={[14.4, 108]}
        className="text-[8.5px] font-bold tracking-[0.12em] text-white/90 md:text-xs"
      >
        {t("panel.vietnam")}
      </Label>
      <Archipelago at={[18.05, 111.9]} label={tm("sovereignty.hoangsa")} />
      <Archipelago at={[12.45, 114]} label={tm("sovereignty.truongsa")} />
      <Label at={[14.5, 113.4]} className="text-white/40 italic">
        {tm("sovereignty.bienDong")}
      </Label>
      <Label at={[19.7, 107.7]} className="text-white/40 italic">
        {t("panel.gulf")}
      </Label>
      {/* Neighbours and cities only where the map is big enough to read them. */}
      <Label at={[19.6, 103.2]} className="max-md:hidden">
        {t("panel.laos")}
      </Label>
      <Label at={[12.7, 104.6]} className="max-md:hidden">
        {t("panel.cambodia")}
      </Label>
      <Label at={[15.4, 102.6]} className="max-md:hidden">
        {t("panel.thailand")}
      </Label>
      {cities.map(([name, lat, lng]) => (
        <Label
          key={name}
          at={[lat, lng]}
          className="translate-x-[7px] text-left text-white/75 max-md:hidden"
        >
          {name}
        </Label>
      ))}
    </div>
  );
}
