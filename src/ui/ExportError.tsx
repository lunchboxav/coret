import { t } from '../i18n';

interface Props {
  onRetry: () => void;
}

/** Shown when making the images failed. The note and preview are left as they are. */
export function ExportError({ onRetry }: Props) {
  return (
    <div className="export-error" role="alert">
      <p>{t('export.error')}</p>
      <button type="button" className="button export-retry" onClick={onRetry}>
        {t('export.retry')}
      </button>
    </div>
  );
}
