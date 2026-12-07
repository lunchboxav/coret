import { describe, expect, it } from 'vitest';
import { DRAFT_KEY, clearDraft, loadDraft, saveDraft } from './draft';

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

class ThrowingStorage extends MemoryStorage {
  override getItem(): string | null {
    throw new Error('blocked');
  }
  override setItem(): void {
    throw new Error('QuotaExceededError');
  }
  override removeItem(): void {
    throw new Error('blocked');
  }
}

describe('draft', () => {
  it('round-trips the text, blank lines and emoji included', () => {
    const store = new MemoryStorage();
    const text = 'Baris satu.\n\nBaris tiga 👨‍👩‍👧‍👦';
    saveDraft(text, store, 123);
    expect(JSON.parse(store.getItem(DRAFT_KEY)!)).toEqual({ v: 1, text, updatedAt: 123 });
    expect(loadDraft(store)).toBe(text);
  });

  it('gives empty text when nothing is saved', () => {
    expect(loadDraft(new MemoryStorage())).toBe('');
    expect(loadDraft(null)).toBe('');
  });

  it('gives empty text for invalid JSON, an unknown version or a wrong shape', () => {
    const store = new MemoryStorage();
    for (const raw of ['{bad', JSON.stringify({ v: 2, text: 'x' }), 'null', '"x"', '{"v":1}']) {
      store.setItem(DRAFT_KEY, raw);
      expect(loadDraft(store)).toBe('');
    }
  });

  it('removes the key instead of saving empty text', () => {
    const store = new MemoryStorage();
    saveDraft('halo', store);
    saveDraft('', store);
    expect(store.length).toBe(0);
  });

  it('clears the draft', () => {
    const store = new MemoryStorage();
    saveDraft('halo', store);
    clearDraft(store);
    expect(loadDraft(store)).toBe('');
    expect(store.length).toBe(0);
  });

  it('ignores storage that throws', () => {
    const store = new ThrowingStorage();
    expect(() => saveDraft('halo', store)).not.toThrow();
    expect(() => clearDraft(store)).not.toThrow();
    expect(loadDraft(store)).toBe('');
  });
});
