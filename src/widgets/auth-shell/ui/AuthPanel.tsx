import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { countByLevel, useEvents } from "@/entities/event";
import { ROUTES } from "@/shared/config";
import { inBounds } from "../lib/projection";
import { VietnamMap } from "./VietnamMap";

// The dark half of the sign-in and sign-up pages (docs/design/login-options.html,
// 2B): what the app does, the week's numbers, and Viet Nam with both
// archipelagos. On a phone a band above the form; on a wide screen the left
// half, which stays put while the form scrolls. The background is the map's
// sea colour, so the image has no visible edge.
export function AuthPanel() {
  const { t } = useTranslation("auth");
  // The map page's default view: events with a known alert level, past week.
  const { data, isSuccess } = useEvents("7d");
  const events = (data?.events ?? []).filter((e) => e.alertLevel !== "unknown");
  const { red, orange, green } = countByLevel(events, null);
  const onMap = events.filter((e) =>
    inBounds(e.location.coordinates[1], e.location.coordinates[0]),
  );

  return (
    <aside className="grid grid-cols-[1fr_176px] gap-x-1 gap-y-1.5 bg-[#101115] px-4 pt-3.5 pb-[34px] text-white md:sticky md:top-0 md:h-dvh md:grid-cols-1 md:grid-rows-[auto_minmax(0,1fr)_auto] md:gap-3 md:px-9 md:pt-7 md:pb-8">
      <div className="col-span-full flex items-center justify-between">
        <Link to={ROUTES.home} className="text-xl font-extrabold tracking-tight">
          Disaster<span className="text-highlight">Watch</span>
        </Link>
        <Link
          to={ROUTES.home}
          className="flex h-10 items-center gap-1.5 rounded-full bg-white/12 px-3.5 text-[13.5px] font-semibold hover:bg-white/20"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {t("panel.back")}
        </Link>
      </div>

      <div className="col-start-1 row-start-2 self-center md:row-start-3 md:self-end">
        <p className="text-[17px] leading-snug font-bold tracking-tight md:max-w-[520px] md:text-[28px]">
          {t("panel.pitch")}
        </p>
        <dl className="mt-5 hidden gap-7 md:flex">
          <div className="flex flex-col-reverse">
            <dt className="text-[11.5px] tracking-wider text-white/60 uppercase">
              {t("panel.events")}
            </dt>
            <dd className="text-[28px] font-bold tracking-tight">
              {isSuccess ? red + orange + green : "–"}
            </dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-[11.5px] tracking-wider text-white/60 uppercase">
              {t("panel.sources")}
            </dt>
            <dd className="text-[28px] font-bold tracking-tight">2</dd>
          </div>
        </dl>
      </div>

      {/* On a wide screen the map fills its cell like `contain`: as big as the
          cell allows in either direction, never stretched. */}
      <div className="col-start-2 row-start-2 self-center md:col-start-1 md:row-start-2 md:grid md:size-full md:place-items-center md:[container-type:size]">
        <VietnamMap events={onMap} className="w-full md:w-[min(100cqw,calc(100cqh*1547/1658))]" />
      </div>
    </aside>
  );
}

// The title block of an auth page: a short greeting, the title, and why.
export function AuthHeading({
  greeting,
  title,
  subtitle,
}: {
  greeting: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase">
        {greeting}
      </p>
      <h1 className="text-[26px] leading-tight font-bold tracking-tight">{title}</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}
