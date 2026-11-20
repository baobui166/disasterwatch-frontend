import { LocateFixed } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { LocationStatus } from "../model/useUserLocation";

interface Props {
  status: LocationStatus;
  onLocate: () => void;
}

// Asks for the location again after it was refused or could not be had.
// Nothing to show while it works or before it was tried.
export function LocateButton({ status, onLocate }: Props) {
  const { t } = useTranslation("map");
  if (status !== "denied" && status !== "unavailable" && status !== "locating") return null;

  const locating = status === "locating";
  return (
    <button
      type="button"
      onClick={onLocate}
      disabled={locating}
      className="glass flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium disabled:opacity-70"
    >
      <LocateFixed aria-hidden className={locating ? "size-4 animate-pulse" : "size-4"} />
      {locating ? t("locate.locating") : t("locate.button")}
    </button>
  );
}
