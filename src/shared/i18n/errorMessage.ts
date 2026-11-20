import i18n from "i18next";
import { ApiError } from "@/shared/api";

// The text to show a person for a failed request, in the current language:
// the backend's `code` when it has a translation, else the HTTP status
// (0 = no connection), else a generic sentence. The backend's own `message`
// is English for developers and is never shown.
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code && i18n.exists(`errors:code.${error.code}`)) {
      return i18n.t(`errors:code.${error.code}`);
    }
    if (i18n.exists(`errors:status.${error.status}`)) {
      return i18n.t(`errors:status.${error.status}`);
    }
  }
  return i18n.t("errors:status.unknown");
}
