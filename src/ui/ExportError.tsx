import { t, type MessageKey } from '../i18n';

interface Props {
  onRetry: () => void;
  /** What went wrong. Defaults to the export failure message. */
  message?: MessageKey;
}

/** Shown when making or sharing the images failed. The note and preview are left as they are. */
export function ExportError({ onRetry, message = 'export.error' }: Props) {
  return (
    <div className="export-error" role="alert">
      <p>{t(message)}</p>
      <button type="button" className="button export-retry" onClick={onRetry}>
        {t('export.retry')}
      </button>
    </div>
  );
}
