import { useEffect } from "react";
import { useTranslation } from "react-i18next";

// The browser tab's title, "Page · DisasterWatch": the page first, so a tab
// squeezed among many still shows which page it is. With no page, the app's
// name alone, which is also what the tab goes back to when the page closes.
export function useDocumentTitle(page?: string) {
  const { t } = useTranslation();
  const app = t("common:appName");
  useEffect(() => {
    document.title = page ? `${page} · ${app}` : app;
    return () => {
      document.title = app;
    };
  }, [page, app]);
}
