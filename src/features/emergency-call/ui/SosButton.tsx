import { LifeBuoy, Phone, Siren } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { EMERGENCY_NUMBERS, ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib";
import {
  buttonVariants,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui";

// The SOS button: the emergency numbers one tap away first, since the app
// replaces no hotline, then the way to send a help request (project-spec C1).
// A guest who takes it is asked to sign in and comes back to the form.
// `pill`: a small quiet pill for a page's top bar, where the map's big round
// button would shout over the page.
export function SosButton({ className, pill = false }: { className?: string; pill?: boolean }) {
  const { t } = useTranslation("map");
  const { t: tc } = useTranslation();
  return (
    <Dialog>
      {pill ? (
        <DialogTrigger
          className={cn(
            "flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-sos px-3 text-[13px] font-medium text-sos-foreground outline-none focus-visible:ring-2 focus-visible:ring-sos/40 focus-visible:ring-offset-2",
            className,
          )}
        >
          <Siren aria-hidden className="size-4" strokeWidth={1.5} />
          {t("sos.button")}
        </DialogTrigger>
      ) : (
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
      )}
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
        <div className="grid gap-3 border-t pt-4">
          <p className="text-sm text-muted-foreground">{t("sos.requestHint")}</p>
          <Link
            to={ROUTES.newRequest}
            className={cn(buttonVariants(), "h-12 rounded-2xl text-base font-medium")}
          >
            <LifeBuoy aria-hidden className="size-5" />
            {t("sos.request")}
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
