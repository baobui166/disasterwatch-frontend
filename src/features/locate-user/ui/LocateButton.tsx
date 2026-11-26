import { LocateFixed } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";
import type { LocationStatus } from "../model/useUserLocation";

interface Props {
  status: LocationStatus;
  onLocate: () => void;
  className?: string;
}

// Asks for the location again after it was refused or could not be had.
// Nothing to show while it works or before it was tried. A round glass icon
// button, so it does not take a row of its own over the map.
export function LocateButton({ status, onLocate, className }: Props) {
  const { t } = useTranslation("map");
  if (status !== "denied" && status !== "unavailable" && status !== "locating") return null;

  const locating = status === "locating";
  const label = locating ? t("locate.locating") : t("locate.button");
  return (
    <button
      type="button"
      onClick={onLocate}
      disabled={locating}
      aria-label={label}
      title={label}
      className={cn(
        "glass grid size-10 place-items-center rounded-full text-foreground disabled:opacity-70",
        className,
      )}
    >
      <LocateFixed aria-hidden className={locating ? "size-5 animate-pulse" : "size-5"} />
    </button>
  );
}
