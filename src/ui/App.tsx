import { t } from '../i18n';

// The note field is plain HTML in index.html so typing works before this
// script loads. Later tasks read it with document.getElementById('note');
// React never renders or controls it.
export function App() {
  return <p className="privacy">{t('app.privacy')}</p>;
}
