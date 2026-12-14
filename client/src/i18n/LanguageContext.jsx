import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import en from './en.js';
import hi from './hi.js';
import mr from './mr.js';

const DICTIONARIES = { en, mr, hi };
export const LANGUAGES = ['en', 'mr', 'hi'];
const STORAGE_KEY = 'civicsense.lang';

const LanguageContext = createContext(null);

function lookup(dictionary, key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dictionary);
}

function interpolate(template, params) {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) => (params[name] ?? match).toString());
}

function initialLanguage() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (LANGUAGES.includes(stored)) return stored;
  const browser = navigator.language?.slice(0, 2);
  return LANGUAGES.includes(browser) ? browser : 'en';
}

function buildValue(lang, setLang) {
  const translate = (key, params) => {
    const value = lookup(DICTIONARIES[lang], key) ?? lookup(en, key);
    if (typeof value !== 'string') return value ?? key;
    return interpolate(value, params);
  };
  return { lang, setLang, t: translate };
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(initialLanguage);

  const setLang = useCallback((next) => {
    if (!LANGUAGES.includes(next)) return;
    localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.lang = next;
    setLangState(next);
  }, []);

  const value = useMemo(() => buildValue(lang, setLang), [lang, setLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

/** Forces a fixed language for a subtree (the admin console is English-only). */
export function LanguageScope({ lang, children }) {
  const parent = useContext(LanguageContext);
  const value = useMemo(() => buildValue(lang, parent.setLang), [lang, parent.setLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useI18n must be used inside LanguageProvider');
  return context;
}
