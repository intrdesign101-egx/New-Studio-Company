/**
 * Translation resources for Arabic (default) and English.
 *
 * These objects are the runtime source of truth consumed by `createI18n` in
 * `./i18n.js`. The JSON files in `../locales/` are the static exports
 * (`@neo-studio/i18n/ar` and `@neo-studio/i18n/en`); `index.test.ts` asserts
 * they deep-equal these objects so the two cannot drift.
 */
export const ar: Record<string, string> = {
  appTitle: "نيو ستوديو",
  appSubtitle: "منصة إنهاء وتشطيب الداخلي",
  navHome: "الرئيسية",
  navProfile: "الملف الشخصي",
  navSettings: "الإعدادات",
  login: "تسجيل الدخول",
  logout: "تسجيل الخروج",
  errorUnknown: "حدث خطأ غير معروف",
  loading: "جاري التحميل",
  save: "حفظ",
  cancel: "إلغاء",
  requiredField: "هذا الحقل مطلوب",
  invalidInput: "إدخال غير صالح",
  saveSuccess: "تم الحفظ بنجاح",
  deleteSuccess: "تم الحذف بنجاح",
  copiedToClipboard: "تم نسخ النص إلى الحافظة",
};

export const en: Record<string, string> = {
  appTitle: "Neo Studio",
  appSubtitle: "Finishing & Interior Fit-Out Platform",
  navHome: "Home",
  navProfile: "Profile",
  navSettings: "Settings",
  login: "Login",
  logout: "Logout",
  errorUnknown: "An unknown error occurred",
  loading: "Loading",
  save: "Save",
  cancel: "Cancel",
  requiredField: "This field is required",
  invalidInput: "Invalid input",
  saveSuccess: "Changes saved successfully",
  deleteSuccess: "Item deleted successfully",
  copiedToClipboard: "Copied to clipboard",
};

export type AppLanguage = "ar" | "en";

export type TranslationResources = Record<
  AppLanguage,
  { readonly translation: Record<string, string> }
>;
