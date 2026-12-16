import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";
import "@/shared/i18n"; // sets up the languages before anything renders
import { Toaster } from "@/shared/ui";
import { queryClient } from "./queryClient";
import { UpdatePrompt } from "./UpdatePrompt";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster />
      <UpdatePrompt />
      {import.meta.env.DEV && <ReactQueryDevtools buttonPosition="bottom-left" />}
    </QueryClientProvider>
  );
}
