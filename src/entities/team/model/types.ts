import type { HelpCategory } from "@/entities/help-request/@x/team";

// A relief team the admins send to requests (GET /admin/teams). A team does
// one request at a time: `openCount` is 1 while it is on one, 0 when free.
export interface Team {
  id: string;
  name: string;
  leaderPhone: string;
  base: { lat: number; lng: number };
  radiusKm: number;
  categories: HelpCategory[];
  active: boolean;
  openCount: number;
}

export type TeamInput = Omit<Team, "id" | "openCount">;

export const isBusy = (team: Pick<Team, "openCount">) => team.openCount > 0;

// Same bounds as the backend (model/team.model.ts).
export const TEAM_RADIUS_KM = { min: 0.5, max: 200 } as const;
