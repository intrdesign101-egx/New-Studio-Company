/**
 * i18next setup: Arabic is the default language, English is the fallback.
 *
 * The instance is created with inline resources and `initImmediate: false`, so
 * translation is available synchronously on import — safe for both the Next.js
 * server/client bundles and Expo, which load this package at module scope.
 */
import i18next from "i18next";
import { ar, en, type AppLanguage, type TranslationResources } from "./resources.js";

export const defaultLanguage: AppLanguage = "ar";

export const resources: TranslationResources = {
  ar: { translation: ar },
  en: { translation: en },
};

import type { i18n as I18nType } from "i18next";

export const i18n: I18nType = i18next.createInstance();

void i18n.init({
  resources,
  lng: defaultLanguage,
  fallbackLng: "en",
  supportedLngs: ["ar", "en"],
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
});

/** Translate a key in the active language, with interpolation options. */
export function t(key: string, options?: Record<string, unknown>): string {
  return i18n.t(key, { ...options }) as string;
}

/** The active language, narrowed to a supported language. */
export function getLanguage(): AppLanguage {
  const language = i18n.language;
  if (language === "ar") {
    return "ar";
  }
  if (language === "en") {
    return "en";
  }
  return defaultLanguage;
}
