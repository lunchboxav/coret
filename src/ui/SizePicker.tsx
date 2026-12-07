import type { PageSize } from '../anon/settings';
import { t } from '../i18n';

interface Props {
  size: PageSize;
  onChange: (size: PageSize) => void;
}

const OPTIONS: { size: PageSize; name: 'size.4:5.name' | 'size.1:1.name' | 'size.9:16.name' }[] = [
  { size: '4:5', name: 'size.4:5.name' },
  { size: '1:1', name: 'size.1:1.name' },
  { size: '9:16', name: 'size.9:16.name' },
];

export function SizePicker({ size, onChange }: Props) {
  return (
    <div className="size-picker" role="group" aria-label={t('size.label')}>
      {OPTIONS.map((option) => (
        <button
          key={option.size}
          type="button"
          className="size-option"
          aria-pressed={size === option.size}
          aria-label={t(option.name)}
          onClick={() => onChange(option.size)}
        >
          <span className={`size-icon size-icon-${option.size.replace(':', '-')}`} aria-hidden />
          {option.size}
        </button>
      ))}
    </div>
  );
}
