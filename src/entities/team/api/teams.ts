import { api } from "@/shared/api";
import type { Team, TeamInput } from "../model/types";

export const getTeams = () => api.get<{ teams: Team[] }>("/admin/teams");

export const createTeam = (body: TeamInput) => api.post<{ team: Team }>("/admin/teams", body);

export const updateTeam = (id: string, body: Partial<TeamInput>) =>
  api.patch<{ team: Team }>(`/admin/teams/${id}`, body);
