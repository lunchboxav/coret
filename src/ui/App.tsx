import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { loadSettings, saveSettings, type Lang, type PageSize } from '../anon/settings';
import { setLocale, t } from '../i18n';
import { LangToggle } from './LangToggle';
import { Preview } from './Preview';
import { SizePicker } from './SizePicker';
import { applyStaticStrings } from './staticStrings';

function applyLang(lang: Lang) {
  setLocale(lang);
  document.documentElement.lang = lang;
  applyStaticStrings();
}

const initialSettings = loadSettings();
const initialLang = initialSettings.lang;
applyLang(initialLang);

// The note field is plain HTML in index.html so typing works before this
// script loads. React never renders or controls it, so switching language
// only re-renders labels and the typed text stays put.
export function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [size, setSize] = useState<PageSize>(initialSettings.size);

  useLayoutEffect(() => {
    applyLang(lang);
  }, [lang]);

  const changeLang = (next: Lang) => {
    saveSettings({ lang: next });
    // t() must see the new language before React re-renders the labels.
    setLocale(next);
    setLang(next);
  };

  const changeSize = (next: PageSize) => {
    saveSettings({ size: next });
    setSize(next);
  };

  const langRoot = document.getElementById('lang-root');

  return (
    <>
      {langRoot && createPortal(<LangToggle lang={lang} onChange={changeLang} />, langRoot)}
      <SizePicker size={size} onChange={changeSize} />
      <Preview size={size} lang={lang} />
      <p className="privacy">{t('app.privacy')}</p>
    </>
  );
}
