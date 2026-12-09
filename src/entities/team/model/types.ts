import type { HelpCategory } from "@/entities/help-request/@x/team";

// A relief team the admins send to requests (GET /admin/teams). `openCount`
// is how many open requests it has now.
export interface Team {
  id: string;
  name: string;
  leaderPhone: string;
  base: { lat: number; lng: number };
  radiusKm: number;
  categories: HelpCategory[];
  capacity: number;
  active: boolean;
  openCount: number;
}

export type TeamInput = Omit<Team, "id" | "openCount">;

export const isFull = (team: Pick<Team, "openCount" | "capacity">) => team.openCount >= team.capacity;

// Same bounds as the backend (model/team.model.ts).
export const TEAM_RADIUS_KM = { min: 0.5, max: 200 } as const;
export const TEAM_CAPACITY = { min: 1, max: 50 } as const;
