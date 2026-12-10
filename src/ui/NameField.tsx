import { capName } from '../anon/settings';
import { t } from '../i18n';

interface Props {
  name: string;
  onChange: (name: string) => void;
}

/** Optional name or handle for the images' footer. Typing or pasting is cut at 30 characters. */
export function NameField({ name, onChange }: Props) {
  return (
    <div className="name-field">
      <label htmlFor="name">{t('name.label')}</label>
      <input
        id="name"
        type="text"
        className="name-input"
        value={name}
        placeholder={t('name.placeholder')}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => onChange(capName(e.target.value))}
      />
    </div>
  );
}
