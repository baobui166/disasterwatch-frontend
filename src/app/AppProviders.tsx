import { IsRestoringProvider, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";
import "@/shared/i18n"; // sets up the languages before anything renders
import { LogoutConfirm } from "@/features/logout";
import { useUserId } from "@/shared/session";
import { Toaster } from "@/shared/ui";
import { queryClient } from "./queryClient";
import { UpdatePrompt } from "./UpdatePrompt";
import { usePersistQueries } from "./usePersistQueries";

export function AppProviders({ children }: { children: ReactNode }) {
  const isRestoring = usePersistQueries(queryClient, useUserId());
  return (
    <QueryClientProvider client={queryClient}>
      {/* Queries wait for the saved data before they fetch. */}
      <IsRestoringProvider value={isRestoring}>{children}</IsRestoringProvider>
      <Toaster />
      <UpdatePrompt />
      <LogoutConfirm />
      {import.meta.env.DEV && <ReactQueryDevtools buttonPosition="bottom-left" />}
    </QueryClientProvider>
  );
}
