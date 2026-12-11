import { useTranslation } from "react-i18next";
import { HELP_CATEGORIES, type HelpCategory } from "@/entities/help-request";
import { CATEGORY_COLOR } from "../lib/colors";

const SIZE = 150;
const RADIUS = 54;
const RING = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// White between neighbouring slices.
const GAP = 2;

// What people asked for (design C): a ring with the total in its middle, and
// beside it each need with its colour and count, most first. The list carries
// the numbers; the ring is a picture of it.
export function CategoryDonut({
  byCategory,
  total,
}: {
  byCategory: Record<HelpCategory, number>;
  total: number;
}) {
  const { t, i18n } = useTranslation("admin");
  // A stable sort: ties keep the usual order of the needs.
  const ranked = [...HELP_CATEGORIES].sort((a, b) => byCategory[b] - byCategory[a]);
  const shown = ranked.filter((category) => byCategory[category] > 0);
  const lengths = shown.map((category) =>
    total === 0 ? 0 : (byCategory[category] / total) * CIRCUMFERENCE,
  );
  const slices = shown.map((category, i) => ({
    category,
    // Each slice starts where the ones before it end.
    offset: -lengths.slice(0, i).reduce((sum, length) => sum + length, 0),
    dash: shown.length > 1 ? Math.max(0, lengths[i] - GAP) : lengths[i],
  }));

  return (
    <div className="grid grid-cols-[150px_1fr] items-center gap-4">
      <svg
        aria-hidden
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        width={SIZE}
        height={SIZE}
        className="block"
      >
        {slices.map(({ category, offset, dash }) => (
          <circle
            key={category}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={CATEGORY_COLOR[category]}
            strokeWidth={RING}
            strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        ))}
        <text
          x={SIZE / 2}
          y={74}
          textAnchor="middle"
          className="fill-foreground text-2xl font-semibold tabular-nums"
        >
          {total.toLocaleString(i18n.language)}
        </text>
        <text x={SIZE / 2} y={93} textAnchor="middle" className="fill-muted-foreground text-xs">
          {t("stats.donutUnit", { count: total })}
        </text>
      </svg>
      <ul className="grid gap-1.5 text-[13px]">
        {ranked.map((category) => (
          <li key={category} className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-[2px]"
              style={{ background: CATEGORY_COLOR[category] }}
            />
            {t(`request:category.${category}`)}
            <span className="ml-auto font-medium tabular-nums">{byCategory[category]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
