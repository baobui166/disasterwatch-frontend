import type { QueryKey } from "@tanstack/react-query";

// What is kept on the device for offline use: the account, its own requests,
// and the disaster map's list and sync time. Not event details (opened one
// at a time) and nothing of the admin screens.
export function shouldPersistQuery(queryKey: QueryKey): boolean {
  const [root, kind] = queryKey;
  if (queryKey.length === 2 && root === "user" && kind === "me") return true;
  if (queryKey.length === 2 && root === "help-requests" && kind === "mine") return true;
  if (root === "events" && kind === "list") return queryKey.length === 3;
  if (root === "events" && kind === "last-sync") return queryKey.length === 2;
  return false;
}

// Queries that belong to the signed-in account. Dropped from memory when the
// account changes, so they are never saved under the next account's name.
export const isAccountQuery = (queryKey: QueryKey): boolean =>
  queryKey[0] === "user" || queryKey[0] === "help-requests";

// Saved data is only restored for the same build and the same account.
export const persistBuster = (userId: string | null) => `${__BUILD_ID__}:${userId ?? "guest"}`;

export const PERSIST_MAX_AGE = 7 * 24 * 3600 * 1000;
