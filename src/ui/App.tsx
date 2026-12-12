import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { clearDraft, loadDraft, saveDraft } from '../anon/draft';
import {
  capName,
  loadSettings,
  saveSettings,
  type Lang,
  type Look,
  type PageSize,
} from '../anon/settings';
import { setLocale, t } from '../i18n';
import { ClearButton } from './ClearButton';
import { LangToggle } from './LangToggle';
import { LookPicker } from './LookPicker';
import { NameField } from './NameField';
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

const SAVE_DELAY_MS = 300;

function noteField(): HTMLTextAreaElement | null {
  return document.getElementById('note') as HTMLTextAreaElement | null;
}
applyLang(initialLang);

// The note field is plain HTML in index.html so typing works before this
// script loads. React never renders or controls it, so switching language
// only re-renders labels and the typed text stays put.
export function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [size, setSize] = useState<PageSize>(initialSettings.size);
  const [name, setName] = useState<string>(initialSettings.name);
  const [look, setLook] = useState<Look>(initialSettings.look);

  useLayoutEffect(() => {
    applyLang(lang);
  }, [lang]);

  const changeLang = (next: Lang) => {
    saveSettings({ lang: next });
    // t() must see the new language before React re-renders the labels.
    setLocale(next);
    setLang(next);
  };

  const changeName = (next: string) => {
    const capped = capName(next);
    saveSettings({ name: capped });
    setName(capped);
  };

  const changeLook = (next: Look) => {
    saveSettings({ look: next });
    setLook(next);
  };

  const changeSize = (next: PageSize) => {
    saveSettings({ size: next });
    setSize(next);
  };

  const saveTimer = useRef<number | undefined>(undefined);

  const saveNow = useCallback(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = undefined;
    const note = noteField();
    if (note) saveDraft(note.value);
  }, []);

  // Restore the draft, then save 300 ms after typing stops, and right away when
  // the page is hidden or closed so a quick close still keeps the text.
  useEffect(() => {
    const note = noteField();
    if (!note) return;
    // Text typed before this script loaded wins over the saved draft.
    if (note.value === '') {
      const saved = loadDraft();
      if (saved !== '') {
        note.value = saved;
        note.dispatchEvent(new Event('input', { bubbles: true }));
      }
    } else {
      // Typed before the script loaded: no input listener saw it, so save it now.
      saveTimer.current = window.setTimeout(saveNow, SAVE_DELAY_MS);
    }

    const onInput = () => {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(saveNow, SAVE_DELAY_MS);
    };
    const onHidden = () => {
      if (document.visibilityState === 'hidden') saveNow();
    };
    note.addEventListener('input', onInput);
    window.addEventListener('pagehide', saveNow);
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      window.clearTimeout(saveTimer.current);
      note.removeEventListener('input', onInput);
      window.removeEventListener('pagehide', saveNow);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [saveNow]);

  const clearNote = () => {
    const note = noteField();
    window.clearTimeout(saveTimer.current);
    clearDraft();
    if (!note) return;
    note.value = '';
    note.dispatchEvent(new Event('input', { bubbles: true }));
    note.focus();
  };

  const langRoot = document.getElementById('lang-root');

  return (
    <>
      {langRoot && createPortal(<LangToggle lang={lang} onChange={changeLang} />, langRoot)}
      <div className="note-actions">
        <ClearButton onClear={clearNote} />
      </div>
      <SizePicker size={size} onChange={changeSize} />
      <LookPicker look={look} onChange={changeLook} />
      <NameField name={name} onChange={changeName} />
      <Preview size={size} lang={lang} name={name} look={look} />
      <p className="privacy">{t('app.privacy')}</p>
    </>
  );
}
