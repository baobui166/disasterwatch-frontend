import { Check, ChevronDown } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";
import { LANGUAGES } from "@/shared/i18n";

// A menu of the languages, each under its own name, the current one ticked.
// The button shows that name, so it needs no icon: that room goes to the app
// name on a 360px screen.
// Radix gives it the keyboard (arrows, Enter, Escape) and the screen-reader
// roles of a menu. The choice is remembered (see shared/i18n). `short` shows
// only the code (VI) on the button, for the map's floating bar where the app
// name needs the room, as a round pill (a lighter pane in the phone's clear
// glass bar, clear glass of its own on a wide screen). `className` replaces
// that look, for a bar of another kind.
export function LanguageSwitcher({
  short = false,
  className,
}: {
  short?: boolean;
  className?: string;
}) {
  const { t, i18n } = useTranslation();
  const current = i18n.resolvedLanguage ?? LANGUAGES[0];

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        // The name keeps the visible text, for voice control.
        aria-label={`${t("language.label")}: ${short ? current.toUpperCase() : t(`language.${current}`)}`}
        className={cn(
          "group flex shrink-0 items-center gap-1 rounded-full font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className ??
            (short
              ? "h-10 pr-2.5 pl-3.5 text-[13px] max-md:glass-clear-pane md:glass-clear md:h-11 md:pr-3 md:pl-4"
              : "h-11 border bg-card px-3 text-sm"),
        )}
      >
        {short ? current.toUpperCase() : t(`language.${current}`)}
        <ChevronDown
          aria-hidden
          className="size-3.5 text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
        />
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="glass z-[1100] min-w-48 rounded-2xl bg-[var(--glass-solid)] p-1.5 text-foreground outline-none"
        >
          <DropdownMenu.Label className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t("language.label")}
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            value={current}
            onValueChange={(lng) => void i18n.changeLanguage(lng)}
          >
            {LANGUAGES.map((lng) => (
              <DropdownMenu.RadioItem
                key={lng}
                value={lng}
                className="flex h-10 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-sm outline-none select-none data-[highlighted]:bg-muted data-[state=checked]:font-semibold"
              >
                <span
                  aria-hidden
                  className="grid h-6 w-8 place-items-center rounded-md bg-muted text-[11px] font-bold text-muted-foreground"
                >
                  {lng.toUpperCase()}
                </span>
                <span className="flex-1">{t(`language.${lng}`)}</span>
                <DropdownMenu.ItemIndicator>
                  <Check aria-hidden className="size-4 text-primary" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
