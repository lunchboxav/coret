import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Lang, Look, PageSize } from '../anon/settings';
import { t } from '../i18n';
import type { Page } from '../layout/layout';
import { fitText } from '../layout/fit';
import { PAGE_METRICS } from '../layout/metrics';
import { drawPage, type Typography } from '../render/drawPage';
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
  name: string;
  look: Look;
  /** True while the preview view is showing. */
  active: boolean;
  /** Told the page total after every layout, for the writing screen's page count (W3). */
  onPageCount?: (count: number) => void;
}

interface LayoutResult {
  /** The note text these pages were laid out from. */
  text: string;
  pages: Page[];
  size: PageSize;
  typography: Typography;
}

/** The images made for one layout, language and attempt. */
interface Exported {
  from: LayoutResult;
  lang: Lang;
  attempt: number;
  name: string;
  look: Look;
  /** The PNGs and their object URLs, in page order, or null when making them failed. */
  images: { blobs: Blob[]; urls: string[] } | null;
}

/** Follows the note field and shows every page, drawn at full size and shrunk with CSS. */
export function Preview({ size, lang, name, look, active, onPageCount }: Props) {
  const [text, setText] = useState(noteValue);
  // Pages and the size they were laid out for change together, so a page is never drawn at a size it wasn't split for.
  const [result, setResult] = useState<LayoutResult>({
    text: '',
    pages: [],
    size,
    typography: { fontSize: 44, lineHeight: 66 },
  });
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
      if (!cancelled) {
        const fit = fitText(text, size, measureText);
        setResult({
          text,
          pages: fit.pages,
          size,
          typography: { fontSize: fit.fontSize, lineHeight: fit.lineHeight },
        });
      }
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
    exportPages(
      result.pages,
      result.size,
      lang,
      () => cancelled,
      undefined,
      result.typography,
      name,
      look,
    ).then(
      (blobs) => {
        if (cancelled || !blobs) return;
        urls = blobs.map((blob) => URL.createObjectURL(blob));
        setExported({ from: result, lang, name, look, attempt, images: { blobs, urls } });
      },
      () => {
        if (!cancelled) setExported({ from: result, lang, name, look, attempt, images: null });
      },
    );
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [result, lang, name, look, attempt]);

  // Opening the view right after a paste shouldn't wait out the typing delay: pick up
  // the note's text in the same render that shows the view.
  const [wasActive, setWasActive] = useState(active);
  if (active !== wasActive) {
    setWasActive(active);
    if (active) setText(noteValue());
  }

  useEffect(() => {
    onPageCount?.(result.pages.length);
  }, [result, onPageCount]);

  // Shown, but the pages are from an older text (or none yet): show nothing rather than
  // the empty message or the old pages, until the new layout is in (QA note on #77).
  const pending = active && result.text !== text && text.trim() !== '';

  const current =
    exported &&
    exported.from === result &&
    exported.lang === lang &&
    exported.name === name &&
    exported.look === look &&
    exported.attempt === attempt
      ? exported
      : null;
  const exportState = pending
    ? 'working'
    : pages.length === 0
      ? 'empty'
      : !current
        ? 'working'
        : current.images
          ? 'ready'
          : 'error';

  return (
    <section
      className="preview"
      aria-label={t('preview.label')}
      data-page-count={pending ? 0 : pages.length}
      data-export={exportState}
      aria-busy={pending}
    >
      {!pending && <ShareBar pageCount={pages.length} blobs={current?.images?.blobs ?? null} />}
      {exportState === 'error' && <ExportError onRetry={() => setAttempt((n) => n + 1)} />}
      {pending ? null : pages.length === 0 ? (
        <p className="preview-empty">{t('preview.empty')}</p>
      ) : (
        <ol className={`preview-pages preview-${result.size.replace(':', '-')}`}>
          {pages.map((page) => (
            <li key={page.index} data-export-url={current?.images?.urls[page.index]}>
              <PageCanvas
                page={page}
                size={result.size}
                lang={lang}
                typography={result.typography}
                pageCount={pages.length}
                name={name}
                look={look}
              />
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
  typography: Typography;
  pageCount: number;
  name: string;
  look: Look;
}

const PageCanvas = memo(function PageCanvas({
  page,
  size,
  lang,
  typography,
  pageCount,
  name,
  look,
}: PageProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { width, height } = PAGE_METRICS[size];

  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (ctx) drawPage(ctx, page, size, lang, typography, { pageCount, name }, look);
  }, [page, size, lang, typography, pageCount, name, look]);

  return (
    <canvas
      ref={ref}
      className="page-canvas"
      width={width}
      height={height}
      role="img"
      aria-label={page.text}
      data-index={page.index}
      data-font-size={typography.fontSize}
      data-page-number={pageCount > 1 ? `${page.index + 1}/${pageCount}` : undefined}
      data-look={look}
    />
  );
});
