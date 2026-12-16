import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { helpRequestKeys, useOutbox } from "@/entities/help-request";
import { userKeys } from "@/entities/user";
import { ROUTES } from "@/shared/config";
import { useUserId } from "@/shared/session";
import { flushOutbox, subscribeSendResults } from "./sendOutbox";

const FIRST_WAIT_MS = 15_000;
const LONGEST_WAIT_MS = 5 * 60_000;

// Sends the signed-in account's outbox whenever there is a chance it goes
// through: on start, when the network comes back, when the app comes back to
// the front, and on a timer while items wait (15 s, doubling, at most 5 min,
// back to 15 s when the network returns). Mounted once, for the whole app.
export function useOutboxRunner(): void {
  const userId = useUserId();
  const waiting = useOutbox(userId).length > 0;
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation("request");

  useEffect(() => {
    if (!userId) return;
    const flush = () => void flushOutbox(userId);
    const onVisible = () => {
      if (document.visibilityState === "visible") flush();
    };
    flush();
    window.addEventListener("online", flush);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", flush);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || !waiting) return;
    let wait = FIRST_WAIT_MS;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const schedule = () => {
      timer = setTimeout(() => {
        void flushOutbox(userId).finally(() => {
          if (stopped) return;
          wait = Math.min(wait * 2, LONGEST_WAIT_MS);
          schedule();
        });
      }, wait);
    };
    const restart = () => {
      clearTimeout(timer);
      wait = FIRST_WAIT_MS;
      schedule();
    };
    schedule();
    window.addEventListener("online", restart);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("online", restart);
    };
  }, [userId, waiting]);

  useEffect(
    () =>
      subscribeSendResults((_userId, item, result) => {
        if (result.kind !== "sent") return;
        void queryClient.invalidateQueries({ queryKey: helpRequestKeys.mine });
        // The account keeps the phone number of its first request.
        void queryClient.invalidateQueries({ queryKey: userKeys.me });
        // The send page shows the outcome itself.
        if (window.location.pathname === ROUTES.newRequest) return;
        const time = new Date(item.queuedAt).toLocaleTimeString(i18n.language, {
          hour: "2-digit",
          minute: "2-digit",
        });
        toast.success(t("outbox.sentToast", { time }));
      }),
    [queryClient, t, i18n],
  );
}
