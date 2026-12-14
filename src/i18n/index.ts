import type { Lang } from '../anon/settings';
import en from './en.json';
import id from './id.json';

export type { Lang };
export type MessageKey = keyof typeof id;

export const messages: Record<Lang, Record<MessageKey, string>> = { id, en };

let current: Lang = 'id';

export function getLocale(): Lang {
  return current;
}

export function setLocale(lang: Lang): void {
  current = lang;
}

export function t(key: MessageKey): string {
  return messages[current][key];
}

/** "3 halaman" / "3 pages": the quiet page count on the writing screen (M1-T15, W3). */
export function pageCount(n: number): string {
  return t(n === 1 ? 'count.pages.one' : 'count.pages.other').replace('{n}', String(n));
}

export function isMessageKey(key: string): key is MessageKey {
  return Object.prototype.hasOwnProperty.call(id, key);
}
