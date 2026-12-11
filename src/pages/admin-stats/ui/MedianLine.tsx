import { useTranslation } from "react-i18next";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { StatsBucket } from "@/entities/help-request";
import { AXIS_INK, FOREST, GRID } from "../lib/colors";
import { bucketLabel, formatDuration, roundTicks, shortBucketLabel } from "../lib/format";

type Row = { label: string; tick: string; minutes: number | null; ms: number | null };


// The parts of Recharts' tooltip props the readout uses.
type ReadoutProps = {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
  label?: string | number;
};

function Readout({ active, payload }: ReadoutProps) {
  const { t } = useTranslation("admin");
  if (!active || !payload?.length) return null;
  const row = payload[0].payload as Row;
  return (
    <div className="grid gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{row.label}</p>
      <p>
        <strong className="tabular-nums">{formatDuration(row.ms, t)}</strong>{" "}
        <span className="text-muted-foreground">{t("stats.median")}</span>
      </p>
    </div>
  );
}

// The median time from sent to verified, per hour or day. A bucket with too few
// verified requests has none, and the line breaks there rather than guess.
export function MedianLine({ series, bucket }: { series: StatsBucket[]; bucket: "hour" | "day" }) {
  const { i18n } = useTranslation("admin");
  const rows: Row[] = series.map((s) => ({
    label: bucketLabel(s.start, bucket, i18n.language),
    tick: shortBucketLabel(s.start, bucket, series.length, i18n.language),
    ms: s.medianToVerifiedMs,
    minutes: s.medianToVerifiedMs === null ? null : Math.round(s.medianToVerifiedMs / 60_000),
  }));
  const ticks = roundTicks(Math.max(0, ...rows.map((row) => row.minutes ?? 0)), 3);
  return (
    <div className="h-[150px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis
            dataKey="tick"
            tickLine={false}
            axisLine={{ stroke: GRID }}
            tick={{ fontSize: 11, fill: AXIS_INK }}
            interval="preserveStartEnd"
            minTickGap={16}
            // Room for the first and last labels, which are centred on the ends.
            padding={{ left: 16, right: 16 }}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: AXIS_INK }}
            width={40}
            ticks={ticks}
            domain={[0, ticks.at(-1) ?? 0]}
            tickFormatter={(minutes: number) => `${minutes}'`}
          />
          <Tooltip content={Readout} cursor={{ stroke: GRID }} />
          <Line
            dataKey="minutes"
            stroke={FOREST}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            connectNulls={false}
            dot={{ r: 3.5, fill: "#ffffff", stroke: FOREST, strokeWidth: 2 }}
            activeDot={{ r: 5, fill: FOREST, stroke: "#ffffff", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
