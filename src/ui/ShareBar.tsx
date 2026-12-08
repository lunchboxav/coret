import { useState } from 'react';
import { t } from '../i18n';
import { canShareFiles, download, fitsOnePost, share } from '../share/share';
import { ExportError } from './ExportError';

interface Props {
  pageCount: number;
  /** The page images in order, or null while they're being made or when making them failed. */
  blobs: Blob[] | null;
}

type Mode = 'share' | 'too-many' | 'no-share';

/** Share all page images through the share sheet, or download them where that's not possible. */
export function ShareBar({ pageCount, blobs }: Props) {
  const [shareable] = useState(() => canShareFiles());
  // The images a share failed for. A fresh set of images clears the error.
  const [failedFor, setFailedFor] = useState<Blob[] | null>(null);
  // True while a share sheet is open or files are downloading, so a second tap does nothing.
  const [busy, setBusy] = useState(false);

  const empty = pageCount === 0;
  const mode: Mode = !shareable
    ? 'no-share'
    : !empty && !fitsOnePost(pageCount)
      ? 'too-many'
      : 'share';
  const ready = !empty && blobs !== null;

  const onShare = () => {
    if (!blobs || busy) return;
    setFailedFor(null);
    setBusy(true);
    // share() calls navigator.share synchronously, inside this tap.
    share(blobs)
      .then(
        () => undefined,
        () => setFailedFor(blobs),
      )
      .finally(() => setBusy(false));
  };

  const onDownload = () => {
    if (!blobs || busy) return;
    setBusy(true);
    void download(blobs).finally(() => setBusy(false));
  };

  const note = empty
    ? t('share.empty')
    : mode === 'too-many'
      ? t('share.tooMany')
      : mode === 'no-share'
        ? t('share.unsupported')
        : null;

  return (
    <div className="share-bar" data-share-mode={mode}>
      {failedFor !== null && failedFor === blobs && (
        <ExportError onRetry={onShare} message="share.error" />
      )}
      {mode === 'share' ? (
        <button
          type="button"
          className="button share-action"
          disabled={!ready || busy}
          onClick={onShare}
        >
          {t('share.share')}
        </button>
      ) : (
        <button
          type="button"
          className="button download-action"
          disabled={!ready || busy}
          onClick={onDownload}
        >
          {t('share.download')}
        </button>
      )}
      {note && <p className="share-note">{note}</p>}
    </div>
  );
}
