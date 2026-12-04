import { Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EMERGENCY_NUMBERS, NCHMF_URL } from "@/shared/config";
import { cn } from "@/shared/lib/cn";

// The required disclaimer (project-spec 1.3): the data is for reference only,
// where the official forecasts are, and the emergency numbers, one tap away.
// `compact` keeps the note, the link and the numbers in one line, for the
// map's sheet where room is short; the full text adds that the app replaces
// no hotline, with the numbers as big buttons.
export function Disclaimer({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const nchmf = (
    <a
      href={NCHMF_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium underline underline-offset-2"
    >
      nchmf.gov.vn
    </a>
  );

  // The short form for the map: a few words each for the note, the official
  // source and the numbers. The numbers are red words in the sentence, so the
  // SOS button stays the only loud thing on the screen.
  if (compact) {
    return (
      <p className={cn("text-[11px] leading-relaxed text-muted-foreground", className)}>
        {t("footer.short")} {t("footer.officialShort")} {nchmf}. {t("footer.callNow")}{" "}
        {EMERGENCY_NUMBERS.map(({ number, label }, i) => (
          <span key={number}>
            {i > 0 && " · "}
            <a
              href={`tel:${number}`}
              aria-label={`${number} (${t(label)})`}
              className="inline-block py-1 font-bold text-sos"
            >
              {number}
            </a>
          </span>
        ))}
      </p>
    );
  }

  return (
    <div className={cn("grid gap-3 text-sm", className)}>
      <p>{t("footer.reference")}</p>
      <p>
        {t("footer.official")} {nchmf}
      </p>
      <p className="font-medium">{t("footer.notReplace")}</p>
      <ul className="grid grid-cols-3 gap-2">
        {EMERGENCY_NUMBERS.map(({ number, label }) => (
          <li key={number}>
            <a
              href={`tel:${number}`}
              className="flex min-h-11 flex-col items-center justify-center rounded-xl bg-sos px-2 py-1 text-sos-foreground"
            >
              <span className="flex items-center gap-1 text-base font-bold">
                <Phone aria-hidden className="size-4" />
                {number}
              </span>
              <span className="text-xs">{t(label)}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
