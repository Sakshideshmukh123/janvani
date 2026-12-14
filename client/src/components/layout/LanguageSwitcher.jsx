import { Languages } from 'lucide-react';
import { authApi } from '../../api/endpoints.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { LANGUAGES, useI18n } from '../../i18n/LanguageContext.jsx';

/** Segmented language control. Also saves the choice to the citizen's profile. */
export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  const { user } = useAuth();

  const choose = (next) => {
    setLang(next);
    if (user?.role === 'citizen') authApi.updatePreferences({ preferredLanguage: next }).catch(() => {});
  };

  return (
    <div className="flex items-center gap-1.5">
      <Languages className="size-4 text-muted" aria-hidden />
      <div role="group" aria-label="Language" className="flex rounded-lg border border-line bg-surface p-0.5">
        {LANGUAGES.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => choose(code)}
            aria-pressed={lang === code}
            className={`rounded-md px-2 py-1 text-[13px] leading-none transition-colors ${
              lang === code ? 'bg-brand-600 text-white' : 'text-ink-soft hover:bg-canvas'
            }`}
          >
            {t(`languageName.${code}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
