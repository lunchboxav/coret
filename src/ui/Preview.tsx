import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Lang, PageSize } from '../anon/settings';
import { t } from '../i18n';
import { layout, type Page } from '../layout/layout';
import { PAGE_METRICS } from '../layout/metrics';
import { drawPage } from '../render/drawPage';
import { exportPages } from '../render/exportPng';
import { fontsReady, measureText } from '../render/fonts';
import { CopyAltButton } from './CopyAltButton';
import { ExportError } from './ExportError';
import { ShareBar } from './ShareBar';

const PREVIEW_DELAY_MS = 150;

function noteValue(): string {
  return (document.getElementById('note') as HTMLTextAreaElement | null)?.value ?? '';
}

interface Props {
  size: PageSize;
  lang: Lang;
}

interface LayoutResult {
  pages: Page[];
  size: PageSize;
}

/** The images made for one layout, language and attempt. */
interface Exported {
  from: LayoutResult;
  lang: Lang;
  attempt: number;
  /** The PNGs and their object URLs, in page order, or null when making them failed. */
  images: { blobs: Blob[]; urls: string[] } | null;
}

/** Follows the note field and shows every page, drawn at full size and shrunk with CSS. */
export function Preview({ size, lang }: Props) {
  const [text, setText] = useState(noteValue);
  // Pages and the size they were laid out for change together, so a page is never drawn at a size it wasn't split for.
  const [result, setResult] = useState<LayoutResult>({ pages: [], size });
  const { pages } = result;
  const [attempt, setAttempt] = useState(0);
  const [exported, setExported] = useState<Exported | null>(null);

  useEffect(() => {
    const note = document.getElementById('note');
    if (!note) return;
    let timer: number | undefined;
    const onInput = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setText(noteValue()), PREVIEW_DELAY_MS);
    };
    note.addEventListener('input', onInput);
    // Pick up text typed between the first render and now.
    onInput();
    return () => {
      window.clearTimeout(timer);
      note.removeEventListener('input', onInput);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    // Layout waits for the font, or line breaks would use the fallback's widths.
    void fontsReady(text).then(() => {
      if (!cancelled) setResult({ pages: layout(text, size, measureText), size });
    });
    return () => {
      cancelled = true;
    };
  }, [text, size]);

  // Make the images right after each layout, one page at a time, so they're ready
  // before anyone taps share (which must happen inside the tap).
  useEffect(() => {
    if (result.pages.length === 0) return;
    let cancelled = false;
    let urls: string[] = [];
    exportPages(result.pages, result.size, lang, () => cancelled).then(
      (blobs) => {
        if (cancelled || !blobs) return;
        urls = blobs.map((blob) => URL.createObjectURL(blob));
        setExported({ from: result, lang, attempt, images: { blobs, urls } });
      },
      () => {
        if (!cancelled) setExported({ from: result, lang, attempt, images: null });
      },
    );
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [result, lang, attempt]);

  const current =
    exported && exported.from === result && exported.lang === lang && exported.attempt === attempt
      ? exported
      : null;
  const exportState =
    pages.length === 0 ? 'empty' : !current ? 'working' : current.images ? 'ready' : 'error';

  return (
    <section
      className="preview"
      aria-label={t('preview.label')}
      data-page-count={pages.length}
      data-export={exportState}
    >
      <ShareBar pageCount={pages.length} blobs={current?.images?.blobs ?? null} />
      {exportState === 'error' && <ExportError onRetry={() => setAttempt((n) => n + 1)} />}
      {pages.length === 0 ? (
        <p className="preview-empty">{t('preview.empty')}</p>
      ) : (
        <ol className={`preview-pages preview-${result.size.replace(':', '-')}`}>
          {pages.map((page) => (
            <li key={page.index} data-export-url={current?.images?.urls[page.index]}>
              <PageCanvas page={page} size={result.size} lang={lang} />
              <CopyAltButton
                key={`${lang}:${page.text}`}
                text={page.text}
                pageNumber={page.index + 1}
              />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

interface PageProps {
  page: Page;
  size: PageSize;
  lang: Lang;
}

const PageCanvas = memo(function PageCanvas({ page, size, lang }: PageProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { width, height } = PAGE_METRICS[size];

  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (ctx) drawPage(ctx, page, size, lang);
  }, [page, size, lang]);

  return (
    <canvas
      ref={ref}
      className="page-canvas"
      width={width}
      height={height}
      role="img"
      aria-label={page.text}
      data-index={page.index}
    />
  );
});
