import type { Lang } from '../anon/settings';
import { t } from '../i18n';

interface Props {
  lang: Lang;
  onChange: (lang: Lang) => void;
}

const OPTIONS: {
  lang: Lang;
  short: 'lang.id' | 'lang.en';
  name: 'lang.id.name' | 'lang.en.name';
}[] = [
  { lang: 'id', short: 'lang.id', name: 'lang.id.name' },
  { lang: 'en', short: 'lang.en', name: 'lang.en.name' },
];

export function LangToggle({ lang, onChange }: Props) {
  return (
    <div className="lang-toggle" role="group" aria-label={t('lang.label')}>
      {OPTIONS.map((option) => (
        <button
          key={option.lang}
          type="button"
          lang={option.lang}
          className="lang-option"
          aria-pressed={lang === option.lang}
          aria-label={t(option.name)}
          onClick={() => onChange(option.lang)}
        >
          {t(option.short)}
        </button>
      ))}
    </div>
  );
}
