import { useTranslation } from "react-i18next";
import { CATEGORY_ICON, HELP_CATEGORIES, type HelpCategory } from "@/entities/help-request";
import { FOREST } from "../lib/colors";

// What people asked for, most first, one row each as in the design: the need,
// a bar as long as its count against the largest, the count and its share.
// Bars rather than the spec's pie: lengths side by side read more exactly.
export function CategoryBars({
  byCategory,
  total,
}: {
  byCategory: Record<HelpCategory, number>;
  total: number;
}) {
  const { t } = useTranslation("admin");
  // A stable sort: ties keep the usual order of the needs.
  const ranked = [...HELP_CATEGORIES].sort((a, b) => byCategory[b] - byCategory[a]);
  const most = Math.max(1, ...ranked.map((category) => byCategory[category]));
  return (
    // Next to the taller median chart on a computer, the rows spread over the
    // card's height rather than leave its lower half empty.
    <ul className="grid gap-2.5 md:h-full md:content-evenly">
      {ranked.map((category) => {
        const Icon = CATEGORY_ICON[category];
        const count = byCategory[category];
        const share = total === 0 ? 0 : Math.round((count / total) * 100);
        return (
          <li
            key={category}
            className="grid grid-cols-[96px_1fr_auto] items-center gap-2 text-[13px] md:grid-cols-[128px_1fr_64px] md:gap-3 md:text-sm"
          >
            <span className="inline-flex items-center gap-2">
              <Icon aria-hidden className="size-4 text-muted-foreground" />
              {t(`request:category.${category}`)}
            </span>
            <span className="h-2.5 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full"
                style={{ width: `${(count / most) * 100}%`, background: FOREST }}
              />
            </span>
            <span className="text-right font-medium tabular-nums">
              {count} <span className="text-xs font-normal text-muted-foreground">{share}%</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
