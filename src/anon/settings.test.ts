import { beforeEach, describe, expect, it } from 'vitest';
import { defaultSettings, loadSettings, saveSettings, SETTINGS_KEY } from './settings';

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
    saveSettings({ lang: 'en' }, store);
    expect(loadSettings(store)).toEqual({ v: 1, size: '4:5', lang: 'en' });
    expect(JSON.parse(store.getItem(SETTINGS_KEY)!)).toEqual({ v: 1, size: '4:5', lang: 'en' });
  });

  it('keeps other settings when one changes', () => {
    saveSettings({ size: '1:1' }, store);
    saveSettings({ lang: 'en' }, store);
    expect(loadSettings(store)).toEqual({ v: 1, size: '1:1', lang: 'en' });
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
    store.setItem(SETTINGS_KEY, JSON.stringify({ v: 2, size: '4:5', lang: 'en' }));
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
    expect(() => saveSettings({ lang: 'en' }, throwing)).not.toThrow();
    expect(loadSettings(throwing)).toEqual(defaultSettings());
  });
});
