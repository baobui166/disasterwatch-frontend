import type { ComponentType } from "react";

export interface BarRow {
  key: string;
  label: string;
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  count: number;
  color: string;
}

// Rows of a label, a bar as long as its count against the largest, and the
// count (design A, on a phone): the statuses and the needs.
export function BarList({ rows }: { rows: BarRow[] }) {
  const most = Math.max(1, ...rows.map((row) => row.count));
  return (
    <ul className="grid gap-2.5">
      {rows.map(({ key, label, icon: Icon, count, color }) => (
        <li key={key} className="grid grid-cols-[96px_1fr_36px] items-center gap-2 text-[13px]">
          <span className="inline-flex items-center gap-2">
            {Icon && <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
            {label}
          </span>
          <span className="h-2.5 overflow-hidden rounded-[5px] bg-[#f4f5f2]">
            <span
              className="block h-full rounded-[5px]"
              style={{ width: `${(count / most) * 100}%`, background: color }}
            />
          </span>
          <span className="text-right font-medium tabular-nums">{count}</span>
        </li>
      ))}
    </ul>
  );
}
