import { isMessageKey, t } from '../i18n';

// index.html is filled with Indonesian at build time so it works before any
// script loads. This swaps those static strings to the current language.
export function applyStaticStrings(doc: Document = document): void {
  const set = (attr: string, write: (el: Element, value: string) => void) => {
    doc.querySelectorAll(`[${attr}]`).forEach((el) => {
      const key = el.getAttribute(attr);
      if (key && isMessageKey(key)) write(el, t(key));
    });
  };
  set('data-i18n', (el, value) => {
    el.textContent = value;
  });
  set('data-i18n-placeholder', (el, value) => el.setAttribute('placeholder', value));
  set('data-i18n-content', (el, value) => el.setAttribute('content', value));
}
