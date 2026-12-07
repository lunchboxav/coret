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

export function isMessageKey(key: string): key is MessageKey {
  return Object.prototype.hasOwnProperty.call(id, key);
}
