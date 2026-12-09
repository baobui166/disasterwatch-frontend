import { api } from "@/shared/api";
import type { HelpCategory, RejectReason, RequestStatus } from "../model/types";

// What was sent in a range, for the admins' stats page (GET /admin/stats).

export type StatsRange = "24h" | "7d" | "30d";

export interface StatsBucket {
  start: string;
  completed: number;
  // Refused or cancelled.
  closedOther: number;
  open: number;
  // null when fewer than 3 requests in the bucket were verified.
  medianToVerifiedMs: number | null;
}

export interface AdminStats {
  range: StatsRange;
  bucket: "hour" | "day";
  from: string;
  to: string;
  total: number;
  previousTotal: number;
  byStatus: Record<RequestStatus, number>;
  byCategory: Record<HelpCategory, number>;
  rejectedByReason: Record<RejectReason, number>;
  medians: { toVerifiedMs: number | null; toCompletedMs: number | null };
  // One per hour or day of the range, oldest first, in Vietnam's time.
  series: StatsBucket[];
}

export const getStats = (range: StatsRange) =>
  api.get<AdminStats>("/admin/stats", { params: { range } });
