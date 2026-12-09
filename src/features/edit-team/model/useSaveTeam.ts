import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTeam, putTeam, type TeamInput, updateTeam } from "@/entities/team";

// Adds a team (no id) or saves the changes to one, then puts it in the list.
export function useSaveTeam() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: TeamInput | Partial<TeamInput> }) =>
      id ? updateTeam(id, body) : createTeam(body as TeamInput),
    onSuccess: ({ team }) => putTeam(client, team),
  });
}
