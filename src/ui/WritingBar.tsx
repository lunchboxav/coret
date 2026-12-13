import type { Lang } from '../anon/settings';
import { pageCount as pageCountText, t } from '../i18n';
import { Menu } from './Menu';

interface Props {
  hidden: boolean;
  hasText: boolean;
  showHint: boolean;
  /** Pages in the latest layout; 0 shows no count. */
  pageCount: number;
  lang: Lang;
  onLang: (lang: Lang) => void;
  onClear: () => void;
  onPreview: () => void;
}

/** The quiet bar above the note: page count, menu and "Pratinjau & bagikan" (M1-T15, W1 to W3). */
export function WritingBar({
  hidden,
  hasText,
  showHint,
  pageCount,
  lang,
  onLang,
  onClear,
  onPreview,
}: Props) {
  const count = hasText && pageCount > 0 ? pageCountText(pageCount) : '';
  return (
    <div className="writing-bar" hidden={hidden}>
      <div className="bar-actions">
        <p className="page-count">{count}</p>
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
