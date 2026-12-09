import { useTranslation } from "react-i18next";
import { CATEGORY_ICON, HELP_CATEGORIES, type HelpCategory } from "@/entities/help-request";
import { ACCENT } from "../lib/colors";

// What people asked for, most first. Bars rather than a pie: lengths side by
// side are read more exactly than slices.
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
  return (
    <ul className="grid gap-3">
      {ranked.map((category) => {
        const Icon = CATEGORY_ICON[category];
        const count = byCategory[category];
        const share = total === 0 ? 0 : Math.round((count / total) * 100);
        return (
          <li key={category} className="grid gap-1.5">
            <div className="flex items-center gap-2 text-sm">
              <Icon aria-hidden className="size-4 text-muted-foreground" />
              <span>{t(`request:category.${category}`)}</span>
              <span className="ml-auto font-medium tabular-nums">{count}</span>
              <span className="w-10 text-right text-muted-foreground tabular-nums">{share}%</span>
            </div>
            <div className="h-2 rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{ width: `${share}%`, background: ACCENT, minWidth: count > 0 ? 4 : 0 }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
