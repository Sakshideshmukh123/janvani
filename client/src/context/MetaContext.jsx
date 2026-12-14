import { createContext, useContext, useMemo } from 'react';
import { metaApi } from '../api/endpoints.js';
import { useAsync } from '../hooks/useAsync.js';
import { useI18n } from '../i18n/LanguageContext.jsx';

const MetaContext = createContext(null);

/** Loads reference data (departments, categories, localities, rules) once from the API. */
export function MetaProvider({ children }) {
  const { data, error, loading, reload } = useAsync(() => metaApi.get(), []);
  return <MetaContext.Provider value={{ meta: data, error, loading, reload }}>{children}</MetaContext.Provider>;
}

export function useMeta() {
  return useContext(MetaContext);
}

const humanize = (code) => (code ? code.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '');

/** Language-aware label helpers for codes coming from the API. */
export function useLabels() {
  const { meta } = useMeta();
  const { lang, t } = useI18n();
  return useMemo(() => {
    const categories = Object.fromEntries((meta?.categories ?? []).map((c) => [c.code, c]));
    const departments = Object.fromEntries((meta?.departments ?? []).map((d) => [d.code, d]));
    return {
      category: (code) => categories[code]?.label?.[lang] ?? humanize(code),
      department: (code) => (code ? departments[code]?.label?.[lang] ?? humanize(code) : '—'),
      status: (code) => t(`status.${code}`),
      priority: (code) => t(`priority.${code}`),
      level: (code) => t(`levels.${code}`),
      language: (code) => t(`languageName.${code}`),
    };
  }, [meta, lang, t]);
}
