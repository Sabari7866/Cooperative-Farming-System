import React from 'react';
import enYaml from '../i18n/en.yml?raw';
import hiYaml from '../i18n/hi.yml?raw';
import taYaml from '../i18n/ta.yml?raw';

type Translations = Record<string, string>;
type Locale = 'en' | 'ta' | 'hi';

function parseYaml(text: string): Translations {
  const lines = text.split(/\r?\n/);
  const map: Translations = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf(':');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed
      .slice(idx + 1)
      .trim()
      .replace(/^"|"$/g, '');
    if (key) map[key] = value;
  }
  return map;
}

const BUNDLED_TRANSLATIONS: Record<Locale, Translations> = {
  en: parseYaml(enYaml),
  hi: parseYaml(hiYaml),
  ta: parseYaml(taYaml),
};

export const I18nContext = React.createContext<{
  locale: Locale;
  t: (key: string) => string;
  setLocale: (l: Locale) => void;
}>({ locale: 'en', t: (k) => k, setLocale: () => {} });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = React.useState<Locale>(
    (localStorage.getItem('locale') as Locale) || 'en',
  );

  const setLocale = React.useCallback((l: Locale) => {
    localStorage.setItem('locale', l);
    setLocaleState(l);
  }, []);

  const dict = BUNDLED_TRANSLATIONS[locale] || BUNDLED_TRANSLATIONS.en;

  const t = React.useCallback(
    (key: string) => {
      return dict[key] || BUNDLED_TRANSLATIONS.en[key] || key;
    },
    [dict],
  );

  return <I18nContext.Provider value={{ locale, t, setLocale }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return React.useContext(I18nContext);
}
