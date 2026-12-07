import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { loadSettings, saveSettings, type Lang } from '../anon/settings';
import { setLocale, t } from '../i18n';
import { LangToggle } from './LangToggle';
import { applyStaticStrings } from './staticStrings';

function applyLang(lang: Lang) {
  setLocale(lang);
  document.documentElement.lang = lang;
  applyStaticStrings();
}

const initialLang = loadSettings().lang;
applyLang(initialLang);

// The note field is plain HTML in index.html so typing works before this
// script loads. React never renders or controls it, so switching language
// only re-renders labels and the typed text stays put.
export function App() {
  const [lang, setLang] = useState<Lang>(initialLang);

  useLayoutEffect(() => {
    applyLang(lang);
  }, [lang]);

  const changeLang = (next: Lang) => {
    saveSettings({ lang: next });
    // t() must see the new language before React re-renders the labels.
    setLocale(next);
    setLang(next);
  };

  const langRoot = document.getElementById('lang-root');

  return (
    <>
      {langRoot && createPortal(<LangToggle lang={lang} onChange={changeLang} />, langRoot)}
      <p className="privacy">{t('app.privacy')}</p>
    </>
  );
}
