import { describe, expect, it } from 'vitest';
import id from './id.json';
import { getLocale, t } from './index';

describe('t()', () => {
  it('defaults to Bahasa Indonesia', () => {
    expect(getLocale()).toBe('id');
  });

  it('returns the Indonesian string for a key', () => {
    expect(t('note.placeholder')).toBe(id['note.placeholder']);
    expect(t('note.label')).toBe('Catatan');
  });
});
