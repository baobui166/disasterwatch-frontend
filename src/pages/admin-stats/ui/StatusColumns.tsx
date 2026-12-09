import { useTranslation } from "react-i18next";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  type RectangleProps,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { StatsBucket } from "@/entities/help-request";
import { AXIS_INK, GRID, STATUS_COLOR, STATUS_KEYS } from "../lib/colors";
import { bucketLabel } from "../lib/format";

type StatusKey = (typeof STATUS_KEYS)[number];
type Row = Record<StatusKey, number> & { label: string };

// Narrower than this, a column's label crowds its neighbours': past it the chart scrolls.
const MIN_COLUMN_PX = 22;
const GAP = 2;

// A segment's shape: the top one in its column gets the rounded data end, and
// every one above the lowest leaves a 2px gap of card under it.
const segment = (key: StatusKey) =>
  function Segment(props: RectangleProps & { payload?: Row }) {
    const row = props.payload;
    const drawn = STATUS_KEYS.filter((k) => row && row[k] > 0);
    const top = drawn.at(-1) === key;
    const lowest = drawn[0] === key;
    const height = Math.max(0, (props.height ?? 0) - (lowest ? 0 : GAP));
    return <Rectangle {...props} height={height} radius={top ? [4, 4, 0, 0] : 0} />;
  };

// The parts of Recharts' tooltip props the readout uses.
type ReadoutProps = {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
  label?: string | number;
};

function Readout({ active, payload, label }: ReadoutProps) {
  const { t } = useTranslation("admin");
  if (!active || !payload?.length) return null;
  const row = payload[0].payload as Row;
  return (
    <div className="grid gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{label}</p>
      {[...STATUS_KEYS].reverse().map((key) => (
        <p key={key} className="flex items-center gap-2">
          <span
            aria-hidden
            className="h-0.5 w-3 rounded-full"
            style={{ background: STATUS_COLOR[key] }}
          />
          <strong className="tabular-nums">{row[key]}</strong>
          <span className="text-muted-foreground">{t(`stats.status.${key}`)}</span>
        </p>
      ))}
    </div>
  );
}

// Requests sent in each hour or day, stacked by where they stand now.
export function StatusColumns({
  series,
  bucket,
}: {
  series: StatsBucket[];
  bucket: "hour" | "day";
}) {
  const { t, i18n } = useTranslation("admin");
  const rows: Row[] = series.map((s) => ({
    label: bucketLabel(s.start, bucket, i18n.language),
    completed: s.completed,
    open: s.open,
    closedOther: s.closedOther,
  }));
  return (
    <div className="grid gap-3">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {STATUS_KEYS.map((key) => (
          <li key={key} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="size-2.5 rounded-sm"
              style={{ background: STATUS_COLOR[key] }}
            />
            {t(`stats.status.${key}`)}
          </li>
        ))}
      </ul>
      <div className="-mx-1 overflow-x-auto px-1">
        <div style={{ minWidth: rows.length * MIN_COLUMN_PX }} className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={{ stroke: GRID }}
                tick={{ fontSize: 12, fill: AXIS_INK }}
                interval="preserveStartEnd"
                minTickGap={12}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: AXIS_INK }}
                width={40}
              />
              <Tooltip content={Readout} cursor={{ fill: "#f3f4f6" }} />
              {STATUS_KEYS.map((key) => (
                <Bar
                  key={key}
                  dataKey={key}
                  stackId="status"
                  fill={STATUS_COLOR[key]}
                  maxBarSize={24}
                  shape={segment(key)}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
