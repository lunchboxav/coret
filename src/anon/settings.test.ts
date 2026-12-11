import { beforeEach, describe, expect, it } from 'vitest';
import { capName, defaultSettings, loadSettings, saveSettings, SETTINGS_KEY } from './settings';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  key(index: number) {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

describe('settings', () => {
  let store: MemoryStorage;

  beforeEach(() => {
    store = new MemoryStorage();
  });

  it('round-trips a saved language', () => {
    saveSettings({ lang: 'en', name: '' }, store);
    expect(loadSettings(store)).toEqual({
      v: 1,
      size: '4:5',
      lang: 'en',
      name: '',
      look: 'kertas',
    });
    expect(JSON.parse(store.getItem(SETTINGS_KEY)!)).toEqual({
      v: 1,
      size: '4:5',
      lang: 'en',
      name: '',
      look: 'kertas',
    });
  });

  it('keeps other settings when one changes', () => {
    saveSettings({ size: '1:1' }, store);
    saveSettings({ lang: 'en', name: '' }, store);
    expect(loadSettings(store)).toEqual({
      v: 1,
      size: '1:1',
      lang: 'en',
      name: '',
      look: 'kertas',
    });
  });

  it('defaults to Bahasa Indonesia when nothing is saved', () => {
    expect(loadSettings(store)).toEqual(defaultSettings());
    expect(defaultSettings().lang).toBe('id');
  });

  it('falls back on invalid JSON', () => {
    store.setItem(SETTINGS_KEY, '{not json');
    expect(loadSettings(store)).toEqual(defaultSettings());
  });

  it('falls back on an unknown version', () => {
    store.setItem(SETTINGS_KEY, JSON.stringify({ v: 2, size: '4:5', lang: 'en', name: '' }));
    expect(loadSettings(store)).toEqual(defaultSettings());
  });

  it('falls back on an unknown language', () => {
    store.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, size: '4:5', lang: 'fr' }));
    expect(loadSettings(store).lang).toBe('id');
  });

  it('falls back on a value that is not an object', () => {
    store.setItem(SETTINGS_KEY, 'null');
    expect(loadSettings(store)).toEqual(defaultSettings());
  });

  it('works without storage and ignores write failures', () => {
    expect(loadSettings(null)).toEqual(defaultSettings());
    const throwing = new MemoryStorage();
    throwing.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    throwing.getItem = () => {
      throw new Error('SecurityError');
    };
    expect(() => saveSettings({ lang: 'en', name: '' }, throwing)).not.toThrow();
    expect(loadSettings(throwing)).toEqual(defaultSettings());
  });
});

describe('name setting', () => {
  let store: MemoryStorage;
  beforeEach(() => {
    store = new MemoryStorage();
  });

  it('defaults to an empty name, also for settings saved before names existed', () => {
    expect(loadSettings(store).name).toBe('');
    store.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, size: '1:1', lang: 'en' }));
    expect(loadSettings(store)).toEqual({
      v: 1,
      size: '1:1',
      lang: 'en',
      name: '',
      look: 'kertas',
    });
  });

  it('saves the name exactly as typed and keeps the other settings', () => {
    saveSettings({ lang: 'en' }, store);
    saveSettings({ name: 'Didit 🏀', look: 'kertas' }, store);
    expect(loadSettings(store)).toEqual({
      v: 1,
      size: '4:5',
      lang: 'en',
      name: 'Didit 🏀',
      look: 'kertas',
    });
  });

  it('caps the name at 30 graphemes, counting an emoji as one', () => {
    const family = '👨‍👩‍👧‍👦';
    expect(capName(family.repeat(31))).toBe(family.repeat(30));
    expect(capName('a'.repeat(35))).toBe('a'.repeat(30));
    saveSettings({ name: '🏀'.repeat(40) }, store);
    expect(loadSettings(store).name).toBe('🏀'.repeat(30));
  });

  it('falls back to an empty name when the saved name is not text', () => {
    store.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, size: '4:5', lang: 'id', name: 7 }));
    expect(loadSettings(store).name).toBe('');
  });
});

describe('look setting', () => {
  let store: MemoryStorage;
  beforeEach(() => {
    store = new MemoryStorage();
  });

  it('defaults to Kertas, also for settings saved before looks existed', () => {
    expect(loadSettings(store).look).toBe('kertas');
    store.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, size: '1:1', lang: 'en', name: 'Didit' }));
    expect(loadSettings(store)).toEqual({
      v: 1,
      size: '1:1',
      lang: 'en',
      name: 'Didit',
      look: 'kertas',
    });
  });

  it('saves the look and keeps the other settings', () => {
    saveSettings({ lang: 'en', name: 'Didit' }, store);
    saveSettings({ look: 'gelap' }, store);
    expect(loadSettings(store)).toEqual({
      v: 1,
      size: '4:5',
      lang: 'en',
      name: 'Didit',
      look: 'gelap',
    });
    saveSettings({ look: 'hijau' }, store);
    expect(loadSettings(store).look).toBe('hijau');
  });

  it('falls back to Kertas when the saved look is unknown', () => {
    store.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, size: '4:5', lang: 'id', look: 'merah' }));
    expect(loadSettings(store).look).toBe('kertas');
    store.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, size: '4:5', lang: 'id', look: 3 }));
    expect(loadSettings(store).look).toBe('kertas');
  });
});
