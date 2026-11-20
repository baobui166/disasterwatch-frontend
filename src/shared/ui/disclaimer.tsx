import { Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EMERGENCY_NUMBERS, NCHMF_URL } from "@/shared/config";
import { cn } from "@/shared/lib/cn";

// The required disclaimer (project-spec 1.3): the data is for reference only,
// where the official forecasts are, and the emergency numbers, one tap away.
// `compact` keeps the note, the link and the numbers, for the map's sheet
// where room is short; the full text adds that the app replaces no hotline.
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

  return (
    <div className={cn("grid gap-3 text-sm", compact && "gap-2 text-xs", className)}>
      {compact ? (
        <p>
          {t("footer.reference")} {nchmf}
        </p>
      ) : (
        <>
          <p>{t("footer.reference")}</p>
          <p>
            {t("footer.official")} {nchmf}
          </p>
          <p className="font-medium">{t("footer.notReplace")}</p>
        </>
      )}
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
              {!compact && <span className="text-xs">{t(label)}</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
