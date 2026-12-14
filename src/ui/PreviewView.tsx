import type { Ref } from 'react';
import type { Lang, Look, PageSize } from '../anon/settings';
import { t } from '../i18n';
import { LookPicker } from './LookPicker';
import { NameField } from './NameField';
import { Preview } from './Preview';
import { SizePicker } from './SizePicker';

interface Props {
  hidden: boolean;
  backRef: Ref<HTMLButtonElement>;
  onBack: () => void;
  lang: Lang;
  size: PageSize;
  onSize: (size: PageSize) => void;
  look: Look;
  onLook: (look: Look) => void;
  name: string;
  onName: (name: string) => void;
  onPageCount: (count: number) => void;
}

/**
 * The pages and everything for sharing them, behind "Pratinjau & bagikan" (M1-T15, W1).
 * It stays mounted while hidden, so layout and the PNGs keep up with the note and
 * share still runs inside the tap (decisions/2026-12-13-writing-preview-views.md).
 */
export function PreviewView(props: Props) {
  const { hidden, backRef, onBack, lang, size, onSize, look, onLook, name, onName, onPageCount } =
    props;
  return (
    <div className="preview-view" hidden={hidden}>
      <button ref={backRef} type="button" className="button back-button" onClick={onBack}>
        {t('preview.back')}
      </button>
      <SizePicker size={size} onChange={onSize} />
      <LookPicker look={look} onChange={onLook} />
      <NameField name={name} onChange={onName} />
      <Preview
        size={size}
        lang={lang}
        name={name}
        look={look}
        active={!hidden}
        onPageCount={onPageCount}
      />
      <p className="privacy">{t('app.privacy')}</p>
    </div>
  );
}
