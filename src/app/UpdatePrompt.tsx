import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useRegisterSW } from "virtual:pwa-register/react";

const TOAST_ID = "app-update";

// A new build is waiting in the service worker: offer to reload into it. It
// never reloads by itself, someone may be halfway through an SOS form.
export function UpdatePrompt(): null {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (!needRefresh) return;
    toast(t("update.available"), {
      id: TOAST_ID,
      duration: Infinity,
      action: { label: t("update.reload"), onClick: () => void updateServiceWorker(true) },
    });
  }, [needRefresh, t, updateServiceWorker]);

  return null;
}
