import { useTranslation } from "react-i18next";
import { LANGUAGES } from "@/shared/i18n";

// A native select: on a phone it opens the system picker, which is easier to
// use than a custom menu. It shows the language's own name, so it needs no
// icon (that room goes to the app name on a 360px screen). The choice is
// remembered (see shared/i18n). `short` shows only the codes (VI, EN), for the
// map's floating bar where the app name needs the room, as a round pill
// (white in the phone's glass bar, glass of its own on a wide screen).
export function LanguageSwitcher({ short = false }: { short?: boolean }) {
  const { t, i18n } = useTranslation();
  return (
    <label className="flex min-h-11 shrink-0 items-center">
      <span className="sr-only">{t("language.label")}</span>
      <select
        className={
          short
            ? "h-10 appearance-none rounded-full px-3 text-center text-[13px] font-semibold max-md:border max-md:bg-card md:glass md:h-11 md:px-4"
            : "h-11 rounded-md border bg-background px-2 text-sm"
        }
        value={i18n.resolvedLanguage}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
      >
        {LANGUAGES.map((lng) => (
          <option key={lng} value={lng}>
            {short ? lng.toUpperCase() : t(`language.${lng}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
