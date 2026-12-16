import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import type { QueryClient } from "@tanstack/react-query";
import {
  persistQueryClientRestore,
  persistQueryClientSubscribe,
} from "@tanstack/react-query-persist-client";
import { useEffect, useRef, useState } from "react";
import { STORAGE_KEYS } from "@/shared/config";
import {
  isAccountQuery,
  PERSIST_MAX_AGE,
  persistBuster,
  shouldPersistQuery,
} from "./persistQueries";

function deviceStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined; // refused (private mode): nothing is kept
  }
}

const persister = createSyncStoragePersister({
  storage: deviceStorage(),
  key: STORAGE_KEYS.queries,
});

// Keeps the last data of the queries in shouldPersistQuery on the device, and
// restores it on the next load, for the same build and account only (see
// persistBuster). Unlike PersistQueryClientProvider, which reads its options
// once, this restores and saves again whenever the account changes in this
// tab. Returns true until the first restore is done.
export function usePersistQueries(client: QueryClient, userId: string | null): boolean {
  const [isRestoring, setIsRestoring] = useState(true);
  const previousUser = useRef(userId);

  useEffect(() => {
    // The account changed (signed out, expired, another one signed in): what
    // memory holds of the old one must not be saved as the new one's.
    if (previousUser.current !== null && previousUser.current !== userId) {
      client.removeQueries({ predicate: (query) => isAccountQuery(query.queryKey) });
    }
    previousUser.current = userId;

    const options = {
      queryClient: client,
      persister,
      maxAge: PERSIST_MAX_AGE,
      buster: persistBuster(userId),
      dehydrateOptions: {
        // Whatever data a query holds, even after a refetch failed: offline,
        // every refetch fails, and the last good data is what the next load
        // needs (the account's name and phone for the SOS form).
        shouldDehydrateQuery: (query: { state: { data: unknown }; queryKey: readonly unknown[] }) =>
          query.state.data !== undefined && shouldPersistQuery(query.queryKey),
      },
    };
    let stopped = false;
    let unsubscribe = () => {};
    void persistQueryClientRestore(options).finally(() => {
      if (stopped) return;
      setIsRestoring(false);
      unsubscribe = persistQueryClientSubscribe(options);
    });
    return () => {
      stopped = true;
      unsubscribe();
    };
  }, [client, userId]);

  return isRestoring;
}
