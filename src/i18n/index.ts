import { getLocales } from "expo-localization";
import type { LanguagePref } from "@/types";
import { en, type TKey } from "./en";
import { nl } from "./nl";

export type Lang = "en" | "nl";
export type { TKey };

const dictionaries: Record<Lang, Record<TKey, string>> = { en, nl };

export function resolveLanguage(pref: LanguagePref): Lang {
  if (pref === "en" || pref === "nl") return pref;
  const device = getLocales()[0]?.languageCode;
  return device === "nl" ? "nl" : "en";
}

export function translate(lang: Lang, key: TKey, vars?: Record<string, string | number>): string {
  const raw = dictionaries[lang][key] ?? en[key] ?? key;
  return vars ? raw.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`)) : raw;
}
