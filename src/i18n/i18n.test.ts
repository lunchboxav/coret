import { afterEach, describe, expect, it } from 'vitest';
import en from './en.json';
import id from './id.json';
import { getLocale, setLocale, t } from './index';

describe('translations', () => {
  it('has every Indonesian key in English', () => {
    for (const key of Object.keys(id)) {
      expect(en, `en.json is missing "${key}"`).toHaveProperty([key]);
    }
  });

  it('has every English key in Indonesian', () => {
    for (const key of Object.keys(en)) {
      expect(id, `id.json is missing "${key}"`).toHaveProperty([key]);
    }
  });

  it('has no empty strings', () => {
    for (const [lang, file] of Object.entries({ id, en })) {
      for (const [key, value] of Object.entries(file)) {
        expect(value.trim(), `${lang}.json "${key}" is empty`).not.toBe('');
      }
    }
  });
});

describe('writing-first strings (M1-T15)', () => {
  it("uses Didit's exact placeholder, and the English one, with no trailing ellipsis", () => {
    expect(id['note.placeholder']).toBe('Tuangkan pikiranmu di sini');
    expect(en['note.placeholder']).toBe('Pour your thoughts here');
  });

  it('has the preview button, back action and menu in both languages', () => {
    expect(id['preview.open']).toBe('Pratinjau & bagikan');
    expect(en['preview.open']).toBe('Preview & share');
    expect(id['preview.back']).toBe('Kembali ke tulisan');
    expect(en['preview.back']).toBe('Back to writing');
    expect(id['menu.label']).toBe('Menu');
    expect(en['menu.label']).toBe('Menu');
  });
});

describe('t()', () => {
  afterEach(() => setLocale('id'));

  it('defaults to Bahasa Indonesia', () => {
    expect(getLocale()).toBe('id');
    expect(t('note.label')).toBe('Catatan');
    expect(t('note.placeholder')).toBe(id['note.placeholder']);
  });

  it('switches to English', () => {
    setLocale('en');
    expect(t('note.label')).toBe('Note');
    expect(t('note.placeholder')).toBe(en['note.placeholder']);
  });
});
