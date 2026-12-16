import { Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn, useMediaQuery } from "@/shared/lib";

// Opened from the home screen, the app keeps working offline; in a browser
// tab that is less sure. Shown only in the browser.
export function InstallHint({ className }: { className?: string }) {
  const { t } = useTranslation();
  const installed = useMediaQuery("(display-mode: standalone)");
  if (installed) return null;
  return (
    <p
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border border-border bg-card px-4 py-3 text-sm text-foreground/75",
        className,
      )}
    >
      <Smartphone aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      {t("install.hint")}
    </p>
  );
}
