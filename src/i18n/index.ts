import id from './id.json';

export type Locale = 'id';
export type MessageKey = keyof typeof id;

const messages: Record<Locale, Record<MessageKey, string>> = { id };

let current: Locale = 'id';

export function getLocale(): Locale {
  return current;
}

export function setLocale(locale: Locale): void {
  current = locale;
}

export function t(key: MessageKey): string {
  return messages[current][key];
}
