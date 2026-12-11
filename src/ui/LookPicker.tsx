import type { Look } from '../anon/settings';
import { t } from '../i18n';
import { LOOKS } from '../render/looks';

interface Props {
  look: Look;
  onChange: (look: Look) => void;
}

const OPTIONS: { look: Look; name: 'look.kertas' | 'look.gelap' | 'look.hijau' }[] = [
  { look: 'kertas', name: 'look.kertas' },
  { look: 'gelap', name: 'look.gelap' },
  { look: 'hijau', name: 'look.hijau' },
];

export function LookPicker({ look, onChange }: Props) {
  return (
    <div className="look-picker" role="group" aria-label={t('look.label')}>
      {OPTIONS.map((option) => (
        <button
          key={option.look}
          type="button"
          className="look-option"
          aria-pressed={look === option.look}
          onClick={() => onChange(option.look)}
        >
          <span
            className="look-swatch"
            style={{ background: LOOKS[option.look].background }}
            aria-hidden
          />
          {t(option.name)}
        </button>
      ))}
    </div>
  );
}
