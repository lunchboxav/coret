import { useState } from 'react';
import { fitAlt } from '../alt/fitAlt';
import { t } from '../i18n';

type Status = 'idle' | 'copied' | 'cut' | 'error';

interface Props {
  text: string;
  /** 1-based page number, for the button's accessible name. */
  pageNumber: number;
}

/** Copies one page's text as alt text, shortened to X's limit when needed. */
export function CopyAltButton({ text, pageNumber }: Props) {
  const [status, setStatus] = useState<Status>('idle');

  async function copy() {
    const fitted = fitAlt(text);
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(fitted.text);
      setStatus(fitted.cut ? 'cut' : 'copied');
    } catch {
      setStatus('error');
    }
  }

  const message =
    status === 'copied'
      ? t('alt.copied')
      : status === 'cut'
        ? t('alt.cut')
        : status === 'error'
          ? t('alt.error')
          : '';

  return (
    <div className="copy-alt">
      <button
        type="button"
        className="copy-alt-button"
        aria-label={`${t('alt.copy')} (${t('alt.page')} ${pageNumber})`}
        onClick={() => void copy()}
      >
        {t('alt.copy')}
      </button>
      <p
        className={`copy-alt-status copy-alt-${status}`}
        role={status === 'error' ? 'alert' : 'status'}
      >
        {message}
      </p>
    </div>
  );
}
