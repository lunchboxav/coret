// Anonymous-first settings kept on the device. This folder imports nothing
// from the rest of the app, so these types are defined here and re-exported.

export type Lang = 'id' | 'en';
export type PageSize = '4:5' | '1:1' | '9:16';
export type Look = 'kertas' | 'gelap' | 'hijau';

export interface Settings {
  v: 1;
  size: PageSize;
  lang: Lang;
  /** The name or handle shown in the footer, exactly as typed (M1-T13a). */
  name: string;
  /** The look of the preview and exported images (M1-T13b). */
  look: Look;
}

/** Most user-perceived characters a name may have (P2). */
export const NAME_MAX = 30;

const nameSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/** Cuts a name to NAME_MAX graphemes, so emoji and joined characters stay whole. */
export function capName(name: string): string {
  const parts = Array.from(nameSegmenter.segment(name), (s) => s.segment);
  return parts.length <= NAME_MAX ? name : parts.slice(0, NAME_MAX).join('');
}

export const SETTINGS_KEY = 'coret:settings';

const LANGS: readonly Lang[] = ['id', 'en'];
const SIZES: readonly PageSize[] = ['4:5', '1:1', '9:16'];
const LOOKS: readonly Look[] = ['kertas', 'gelap', 'hijau'];

export function defaultSettings(): Settings {
  return { v: 1, size: '4:5', lang: 'id', name: '', look: 'kertas' };
}

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Reads saved settings. Anything missing, unreadable or unknown falls back to the default, silently. */
export function loadSettings(store: Storage | null = storage()): Settings {
  const fallback = defaultSettings();
  try {
    const raw = store?.getItem(SETTINGS_KEY);
    if (!raw) return fallback;
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return fallback;
    const { v, size, lang, name, look } = data as Record<string, unknown>;
    if (v !== 1) return fallback;
    return {
      v: 1,
      size: SIZES.includes(size as PageSize) ? (size as PageSize) : fallback.size,
      lang: LANGS.includes(lang as Lang) ? (lang as Lang) : fallback.lang,
      name: typeof name === 'string' ? capName(name) : fallback.name,
      look: LOOKS.includes(look as Look) ? (look as Look) : fallback.look,
    };
  } catch {
    return fallback;
  }
}

/** Saves a change to the settings. Failures (private mode, full storage) are ignored. */
export function saveSettings(
  change: Partial<Omit<Settings, 'v'>>,
  store: Storage | null = storage(),
): Settings {
  const next: Settings = { ...loadSettings(store), ...change, v: 1 };
  next.name = capName(next.name);
  try {
    store?.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Nothing to do: the app keeps working without saved settings.
  }
  return next;
}
