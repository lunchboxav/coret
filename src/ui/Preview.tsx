import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Lang, PageSize } from '../anon/settings';
import { t } from '../i18n';
import { layout, type Page } from '../layout/layout';
import { PAGE_METRICS } from '../layout/metrics';
import { drawPage } from '../render/drawPage';
import { fontsReady, measureText } from '../render/fonts';
import { CopyAltButton } from './CopyAltButton';

const PREVIEW_DELAY_MS = 150;

function noteValue(): string {
  return (document.getElementById('note') as HTMLTextAreaElement | null)?.value ?? '';
}

interface Props {
  size: PageSize;
  lang: Lang;
}

/** Follows the note field and shows every page, drawn at full size and shrunk with CSS. */
export function Preview({ size, lang }: Props) {
  const [text, setText] = useState(noteValue);
  // Pages and the size they were laid out for change together, so a page is never drawn at a size it wasn't split for.
  const [result, setResult] = useState<{ pages: Page[]; size: PageSize }>({ pages: [], size });
  const { pages } = result;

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

  return (
    <section className="preview" aria-label={t('preview.label')} data-page-count={pages.length}>
      {pages.length === 0 ? (
        <p className="preview-empty">{t('preview.empty')}</p>
      ) : (
        <ol className={`preview-pages preview-${result.size.replace(':', '-')}`}>
          {pages.map((page) => (
            <li key={page.index}>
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
