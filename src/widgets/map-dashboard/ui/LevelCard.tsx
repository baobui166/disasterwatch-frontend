import { LocateFixed } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type AlertLevel, LEVEL_ORDER } from "@/entities/event";
import { Card, StatRow } from "./Card";

// The alert-level colours, as in index.css (--alert-*).
const LEVEL_DOT: Record<AlertLevel, string> = {
  red: "var(--alert-red)",
  orange: "var(--alert-orange)",
  green: "var(--alert-green)",
  unknown: "var(--muted-foreground)",
};

interface Props {
  // Events per level, whatever the level filter, so hidden ones are counted too.
  counts: Record<AlertLevel, number>;
  shownLevels: AlertLevel[];
  near: { count: number; radiusKm: number } | null;
  locating: boolean;
  onLocate: () => void;
}

// Events per alert level, then the one number in the dark card: how many are
// around the person (the reference's "events tracked" card).
export function LevelCard({ counts, shownLevels, near, locating, onLocate }: Props) {
  const { t } = useTranslation("map");
  return (
    <Card>
      <h3 className="text-sm font-semibold">{t("dash.byLevel")}</h3>
      <ul className="grid gap-[7px] text-[13px]">
        {LEVEL_ORDER.map((level) => {
          const hidden = !shownLevels.includes(level);
          return (
            <StatRow
              key={level}
              color={LEVEL_DOT[level]}
              muted={hidden}
              label={
                <>
                  {t(`level.${level}`)}
                  {hidden && ` (${t("dash.levelHidden")})`}
                </>
              }
              count={counts[level]}
            />
          );
        })}
      </ul>

      <div className="mt-auto flex items-center gap-3 rounded-[18px] bg-foreground px-3.5 py-3 text-background">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#1c2a20] text-highlight">
          <LocateFixed aria-hidden className="size-[18px]" />
        </span>
        {near ? (
          <div>
            <p className="text-xs text-[#b9bdb6]">{t("dash.near", { radius: near.radiusKm })}</p>
            <p className="text-2xl leading-tight font-bold tracking-tight text-highlight tabular-nums">
              {near.count}{" "}
              <span className="text-[13px] font-medium text-background">{t("dash.nearUnit")}</span>
            </p>
          </div>
        ) : (
          <div>
            <p className="text-xs text-[#b9bdb6]">{t("dash.nearPrompt")}</p>
            <button
              type="button"
              onClick={onLocate}
              disabled={locating}
              className="min-h-7 text-[15px] font-bold text-highlight underline-offset-4 hover:underline disabled:opacity-70"
            >
              {locating ? t("locate.locating") : t("locate.button")}
            </button>
          </div>
        )}
      </div>
    </Card>
  );
}
