/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import dayjs from 'dayjs';
import 'dayjs/locale/de';
import en from './locales/en.json';
import de from './locales/de.json';

export type AppLanguage = 'de' | 'en';
export type LanguagePreference = AppLanguage | 'auto';

export const SUPPORTED_LANGUAGES: AppLanguage[] = ['de', 'en'];

const LANGUAGE_STORAGE_KEY = 'caramel_language';

/**
 * German if the browser / operating system prefers German, English otherwise.
 */
export const detectSystemLanguage = (): AppLanguage => {
  const langs =
    typeof navigator === 'undefined'
      ? []
      : [...(navigator.languages ?? []), navigator.language].filter(Boolean);
  return langs.some((l) => l.toLowerCase().startsWith('de')) ? 'de' : 'en';
};

export const getLanguagePreference = (): LanguagePreference => {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === 'de' || stored === 'en') return stored;
  } catch {
    // storage blocked: fall back to auto
  }
  return 'auto';
};

export const resolveLanguage = (pref: LanguagePreference): AppLanguage =>
  pref === 'auto' ? detectSystemLanguage() : pref;

const applyLanguage = (lang: AppLanguage) => {
  dayjs.locale(lang);
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
};

export const setLanguagePreference = (pref: LanguagePreference) => {
  try {
    if (pref === 'auto') localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    else localStorage.setItem(LANGUAGE_STORAGE_KEY, pref);
  } catch {
    // ignore, the choice then only lasts for this session
  }
  const lang = resolveLanguage(pref);
  if (lang === i18n.language) return;
  // Many labels are computed outside React render (menus, hooks, constants),
  // so a reload is the simplest way to switch every text at once.
  window.location.reload();
};

const initialLanguage = resolveLanguage(getLanguagePreference());
applyLanguage(initialLanguage);

i18n.use(initReactI18next).init({
  debug: false,
  resources: {
    en: { translation: en },
    de: { translation: de },
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  supportedLngs: SUPPORTED_LANGUAGES,
  // Keys are the English source texts, so English needs no dictionary and a
  // missing German text simply shows the English original.
  keySeparator: false,
  nsSeparator: false,
  interpolation: {
    escapeValue: false, // not needed for react as it escapes by default
  },
  returnNull: false,
  react: {
    useSuspense: false,
  },
});

export default i18n;

type TOptions = Record<string, unknown> & { count?: number };

/** Translate an English source text into the active language. */
export const t = (text: string, options?: TOptions): string =>
  i18n.t(text, options as never) as unknown as string;

export const getActiveLanguage = (): AppLanguage => (i18n.language === 'de' ? 'de' : 'en');
