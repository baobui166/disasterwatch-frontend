// Every localStorage key the offline features use, in one place. The two
// per-account keys carry the user id, so one account never reads another's.
export const STORAGE_KEYS = {
  queries: "dw.queries",
  outbox: (userId: string) => `dw.outbox.${userId}`,
  draft: (userId: string) => `dw.sosDraft.${userId}`,
} as const;
