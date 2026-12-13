import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clearDraft, loadDraft, saveDraft } from '../anon/draft';
import {
  capName,
  loadSettings,
  saveSettings,
  type Lang,
  type Look,
  type PageSize,
} from '../anon/settings';
import { setLocale } from '../i18n';
import { PreviewView } from './PreviewView';
import { applyStaticStrings } from './staticStrings';
import { WritingBar } from './WritingBar';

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

type View = 'write' | 'preview';

const hasText = (value: string) => value.trim() !== '';

// The view is never saved: a reload, even with the preview open, starts on the writing view.
if (history.state !== null) history.replaceState(null, '');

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

  // M1-T15: two views in one page (decisions/2026-12-13-writing-preview-views.md).
  const [view, setView] = useState<View>('write');
  const [noteHasText, setNoteHasText] = useState(() => hasText(noteField()?.value ?? ''));
  const [showHint, setShowHint] = useState(false);
  const backRef = useRef<HTMLButtonElement>(null);
  const selection = useRef<{ start: number; end: number } | null>(null);

  // Registered before the draft restore below, so a restored draft also enables the button.
  useEffect(() => {
    const note = noteField();
    if (!note) return;
    const onInput = () => {
      setNoteHasText(hasText(note.value));
      setShowHint(false);
    };
    note.addEventListener('input', onInput);
    return () => note.removeEventListener('input', onInput);
  }, []);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const state = e.state as { view?: View } | null;
      setView(state?.view === 'preview' ? 'preview' : 'write');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const shown = useRef<View>('write');
  useLayoutEffect(() => {
    const note = noteField();
    if (note) note.hidden = view !== 'write';
    if (shown.current === view) return;
    shown.current = view;
    if (view === 'preview') {
      window.scrollTo(0, 0);
      backRef.current?.focus();
    } else if (note) {
      note.focus();
      const saved = selection.current;
      if (saved) note.setSelectionRange(saved.start, saved.end);
    }
  }, [view]);

  const openPreview = () => {
    const note = noteField();
    if (!note || !hasText(note.value)) {
      setShowHint(true);
      note?.focus();
      return;
    }
    if (view === 'preview') return;
    selection.current = { start: note.selectionStart, end: note.selectionEnd };
    history.pushState({ view: 'preview' }, '');
    setView('preview');
  };

  // Back pops the entry opening pushed, so the phone's back gesture does the same.
  const backToWriting = () => {
    if ((history.state as { view?: View } | null)?.view === 'preview') history.back();
    else setView('write');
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

  return (
    <>
      <WritingBar
        hidden={view !== 'write'}
        hasText={noteHasText}
        showHint={showHint}
        lang={lang}
        onLang={changeLang}
        onClear={clearNote}
        onPreview={openPreview}
      />
      <PreviewView
        hidden={view !== 'preview'}
        backRef={backRef}
        onBack={backToWriting}
        lang={lang}
        size={size}
        onSize={changeSize}
        look={look}
        onLook={changeLook}
        name={name}
        onName={changeName}
      />
    </>
  );
}
