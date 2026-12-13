import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../anon/settings';
import { t } from '../i18n';
import { ClearButton } from './ClearButton';
import { LangToggle } from './LangToggle';

interface Props {
  lang: Lang;
  onLang: (lang: Lang) => void;
  onClear: () => void;
}

/**
 * One small menu on the writing screen with the language toggle and "Kosongkan catatan" (M1-T15, W2).
 * A disclosure button (aria-expanded + aria-controls) over plain buttons, not an ARIA menu:
 * no menuitem roles and no arrow keys (M1-T15b review point 2).
 */
export function Menu({ lang, onLang, onClear }: Props) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const inside = (target: EventTarget | null) =>
      target instanceof Node &&
      (panelRef.current?.contains(target) || buttonRef.current?.contains(target));
    const onPointerDown = (e: PointerEvent) => {
      if (inside(e.target)) return;
      const hadFocus = inside(document.activeElement);
      setOpen(false);
      if (hadFocus) buttonRef.current?.focus();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const chooseLang = (next: Lang) => {
    onLang(next);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const clear = () => {
    setOpen(false);
    // Clearing puts the cursor back in the field, as before T15.
    onClear();
  };

  return (
    <div className="menu">
      <button
        ref={buttonRef}
        type="button"
        className="button menu-button"
        aria-expanded={open}
        aria-controls="menu-panel"
        onClick={() => setOpen((o) => !o)}
      >
        {t('menu.label')}
      </button>
      {open && (
        <div ref={panelRef} id="menu-panel" className="menu-panel">
          <LangToggle lang={lang} onChange={chooseLang} />
          <ClearButton onClear={clear} />
        </div>
      )}
    </div>
  );
}
