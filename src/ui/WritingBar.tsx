import type { Lang } from '../anon/settings';
import { t } from '../i18n';
import { Menu } from './Menu';

interface Props {
  hidden: boolean;
  hasText: boolean;
  showHint: boolean;
  lang: Lang;
  onLang: (lang: Lang) => void;
  onClear: () => void;
  onPreview: () => void;
}

/** The quiet bar above the note: the menu and "Pratinjau & bagikan" (M1-T15, W1 and W2). */
export function WritingBar({ hidden, hasText, showHint, lang, onLang, onClear, onPreview }: Props) {
  return (
    <div className="writing-bar" hidden={hidden}>
      <div className="bar-actions">
        <Menu lang={lang} onLang={onLang} onClear={onClear} />
        <button
          type="button"
          className="button preview-button"
          aria-disabled={!hasText}
          onClick={onPreview}
        >
          {t('preview.open')}
        </button>
      </div>
      <p className="write-hint" role="status">
        {showHint ? t('share.empty') : ''}
      </p>
    </div>
  );
}
