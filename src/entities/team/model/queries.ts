import { type QueryClient, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { getSocket } from "@/shared/api";
import { getTeams } from "../api/teams";
import type { Team } from "./types";

export const teamKeys = {
  all: ["teams"] as const,
};

type Teams = Awaited<ReturnType<typeof getTeams>>;

export function useTeams() {
  return useQuery({ queryKey: teamKeys.all, queryFn: getTeams, select: (data) => data.teams });
}

// Puts a team as it now stands into the cached list.
export function putTeam(client: QueryClient, team: Team): void {
  client.setQueryData<Teams>(
    teamKeys.all,
    (data) =>
      data && {
        teams: data.teams.some((t) => t.id === team.id)
          ? data.teams.map((t) => (t.id === team.id ? team : t))
          : [...data.teams, team].sort((a, b) => a.name.localeCompare(b.name)),
      },
  );
}

// Teams added or edited by another admin show up here at once. On every
// connect the list is fetched again, for the changes made while offline.
export function useLiveTeams(client: QueryClient): void {
  useEffect(() => {
    const socket = getSocket();
    const update = (team: Team) => putTeam(client, team);
    const refetch = () => void client.invalidateQueries({ queryKey: teamKeys.all });
    socket.on("admin:team:updated", update);
    socket.on("connect", refetch);
    return () => {
      socket.off("admin:team:updated", update);
      socket.off("connect", refetch);
    };
  }, [client]);
}
