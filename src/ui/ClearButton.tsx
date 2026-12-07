import { t } from '../i18n';

interface Props {
  onClear: () => void;
}

export function ClearButton({ onClear }: Props) {
  return (
    <button type="button" className="button clear-button" onClick={onClear}>
      {t('note.clear')}
    </button>
  );
}
