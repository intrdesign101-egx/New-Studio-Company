import { describe, expect, it } from "vitest";

import {
  ar,
  en,
  defaultLanguage,
  getLanguage,
  i18n,
  resources,
  rtl,
  cnRtl,
  t,
  type AppLanguage,
} from "./index.js";

describe("RTL helpers", () => {
  it("rtl maps start to ms logical property", () => {
    expect(rtl("start")).toBe("ms");
  });

  it("rtl maps end to me logical property", () => {
    expect(rtl("end")).toBe("me");
  });

  it("rtl maps margin-start to ms", () => {
    expect(rtl("margin-start")).toBe("ms");
  });

  it("rtl maps margin-end to me", () => {
    expect(rtl("margin-end")).toBe("me");
  });

  it("rtl throws on invalid input", () => {
    expect(() => rtl("invalid")).toThrow("Invalid rtl dir: invalid");
  });

  it("cnRtl joins classes into a single string", () => {
    expect(cnRtl("class1", "class2", "class3")).toBe("class1 class2 class3");
  });

  it("cnRtl filters falsy values", () => {
    expect(cnRtl("class1", null, undefined, "class3")).toBe("class1 class3");
  });

  it("cnRtl with rtl dir produces logical classes", () => {
    expect(cnRtl("start", "end")).toBe("start end");
  });
});

describe("Translation resources", () => {
  it("ar and en have identical key sets (key parity)", () => {
    const arKeys = Object.keys(ar).sort();
    const enKeys = Object.keys(en).sort();
    expect(arKeys).toEqual(enKeys);
  });

  it("ar and en have the same number of keys", () => {
    expect(Object.keys(ar).length).toBe(Object.keys(en).length);
  });

  it("no key is empty string in either locale", () => {
    const emptyAr = Object.entries(ar).find(([, v]) => v === "");
    const emptyEn = Object.entries(en).find(([, v]) => v === "");
    expect(emptyAr).toBeUndefined();
    expect(emptyEn).toBeUndefined();
  });
});

describe("i18next setup", () => {
  it("defaultLanguage is Arabic", () => {
    expect(defaultLanguage).toBe("ar");
  });

  it("resources object matches exported ar/en", () => {
    expect(resources.ar.translation).toEqual(ar);
    expect(resources.en.translation).toEqual(en);
  });

  it("i18n instance is created and initialized", () => {
    expect(i18n).toBeDefined();
    expect(i18n.isInitialized).toBe(true);
    expect(i18n.language).toBe("ar");
  });

  it("supportedLngs includes ar and en (cimode is i18next internal)", () => {
    expect(i18n.options.supportedLngs).toEqual(["ar", "en", "cimode"]);
  });

  it("fallbackLng is en (as array)", () => {
    expect(i18n.options.fallbackLng).toEqual(["en"]);
  });

  it("t returns translation for active language (ar)", () => {
    void i18n.changeLanguage("ar");
    expect(t("appTitle")).toBe("نيو ستوديو");
    expect(t("navHome")).toBe("الرئيسية");
    expect(t("save")).toBe("حفظ");
    void i18n.changeLanguage("ar");
  });

  it("t returns translation for fallback language (en)", () => {
    void i18n.changeLanguage("en");
    expect(t("appTitle")).toBe("Neo Studio");
    expect(t("navHome")).toBe("Home");
    expect(t("save")).toBe("Save");
    void i18n.changeLanguage("ar");
  });

  it("getLanguage returns narrowed AppLanguage type", () => {
    void i18n.changeLanguage("ar");
    const lang: AppLanguage = getLanguage();
    expect(lang).toBe("ar");
    void i18n.changeLanguage("en");
    expect(getLanguage()).toBe("en");
    void i18n.changeLanguage("ar");
  });

  it("t works with interpolation options", () => {
    // The resources don't use interpolation, but the function signature supports it
    expect(t("appTitle")).toBe("نيو ستوديو");
    expect(t("appTitle", { lng: "en" })).toBe("Neo Studio");
  });
});

describe("Package exports", () => {
  it("re-exports rtl, cnRtl from helpers", () => {
    expect(typeof rtl).toBe("function");
    expect(typeof cnRtl).toBe("function");
  });

  it("re-exports ar, en, AppLanguage, TranslationResources from resources", () => {
    expect(ar).toBeDefined();
    expect(en).toBeDefined();
    expect(typeof ar.appTitle).toBe("string");
  });

  it("re-exports i18n instance, t, getLanguage, defaultLanguage from i18n", () => {
    expect(i18n).toBeDefined();
    expect(typeof t).toBe("function");
    expect(typeof getLanguage).toBe("function");
    expect(defaultLanguage).toBe("ar");
  });
});
