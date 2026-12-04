import { Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EMERGENCY_NUMBERS } from "@/shared/config";
import { cn } from "@/shared/lib";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/shared/ui";

// The SOS button. Until requests can be sent from the app (Module C) it does
// the one useful thing it can: put the emergency numbers one tap away. It
// must never lead to a dead end for someone in danger.
export function SosButton({ className }: { className?: string }) {
  const { t } = useTranslation("map");
  const { t: tc } = useTranslation();
  return (
    <Dialog>
      <DialogTrigger
        className={cn(
          "relative isolate grid size-[68px] place-items-center rounded-full bg-sos text-[19px] font-extrabold tracking-wide text-sos-foreground shadow-[0_0_0_6px_rgb(217_56_30/0.18),0_8px_20px_rgb(217_56_30/0.35)]",
          className,
        )}
      >
        {/* Two staggered rings pulse out so the button reads as live. Only
            for users who have not asked their system for reduced motion. */}
        <span
          aria-hidden
          className="absolute inset-0 -z-10 rounded-full bg-sos motion-safe:animate-sos-ripple"
        />
        <span
          aria-hidden
          className="absolute inset-0 -z-10 rounded-full bg-sos motion-safe:animate-sos-ripple motion-safe:[animation-delay:1s]"
        />
        {t("sos.button")}
      </DialogTrigger>
      <DialogContent closeLabel={t("sos.close")}>
        <DialogTitle>{t("sos.title")}</DialogTitle>
        <DialogDescription>{t("sos.description")}</DialogDescription>
        <ul className="grid gap-2">
          {EMERGENCY_NUMBERS.map(({ number, label }) => (
            <li key={number}>
              <a
                href={`tel:${number}`}
                className="flex min-h-14 items-center gap-3 rounded-2xl bg-sos px-4 text-sos-foreground"
              >
                <Phone aria-hidden className="size-5" />
                <span className="text-xl font-bold">{number}</span>
                <span className="text-base">{tc(label)}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">{t("sos.comingSoon")}</p>
      </DialogContent>
    </Dialog>
  );
}
