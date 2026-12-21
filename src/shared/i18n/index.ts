import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import enAdmin from "./locales/en/admin.json";
import enAuth from "./locales/en/auth.json";
import enCommon from "./locales/en/common.json";
import enErrors from "./locales/en/errors.json";
import enMap from "./locales/en/map.json";
import enRequest from "./locales/en/request.json";
import viAdmin from "./locales/vi/admin.json";
import viAuth from "./locales/vi/auth.json";
import viCommon from "./locales/vi/common.json";
import viErrors from "./locales/vi/errors.json";
import viMap from "./locales/vi/map.json";
import viRequest from "./locales/vi/request.json";

export const LANGUAGES = ["vi", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

// Every user-visible text comes from here; a module adds its own namespace
// (a JSON file per language) instead of writing text in a component.
// Language: the one the person picked (remembered as `dw.lang`), else the
// browser's, else Vietnamese.
void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      vi: {
        common: viCommon,
        auth: viAuth,
        errors: viErrors,
        map: viMap,
        request: viRequest,
        admin: viAdmin,
      },
      en: {
        common: enCommon,
        auth: enAuth,
        errors: enErrors,
        map: enMap,
        request: enRequest,
        admin: enAdmin,
      },
    },
    supportedLngs: LANGUAGES,
    nonExplicitSupportedLngs: true,
    fallbackLng: "vi",
    ns: ["common", "auth", "errors", "map", "request", "admin"],
    defaultNS: "common",
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "dw.lang",
      caches: ["localStorage"],
    },
    interpolation: { escapeValue: false }, // React already escapes
    initAsync: false,
  });

// Screen readers and the browser's own translation follow <html lang>.
const syncHtmlLang = (lng: string) => {
  if (typeof document !== "undefined") document.documentElement.lang = lng;
};
syncHtmlLang(i18n.resolvedLanguage ?? "vi");
i18n.on("languageChanged", syncHtmlLang);

export { i18n };
export { errorMessage } from "./errorMessage";
