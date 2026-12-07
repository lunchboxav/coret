// The note draft, kept on the device only. Never sent anywhere.

export interface Draft {
  v: 1;
  text: string;
  updatedAt: number;
}

export const DRAFT_KEY = 'coret:draft';

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** The saved text, or '' when there is none or it is unreadable or from an unknown version. */
export function loadDraft(store: Storage | null = storage()): string {
  try {
    const raw = store?.getItem(DRAFT_KEY);
    if (!raw) return '';
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return '';
    const draft = data as Partial<Draft>;
    if (draft.v !== 1 || typeof draft.text !== 'string') return '';
    return draft.text;
  } catch {
    return '';
  }
}

/** Saves the text. Empty text removes the key so storage stays minimal. Failures are ignored. */
export function saveDraft(text: string, store: Storage | null = storage(), now = Date.now()): void {
  if (text === '') {
    clearDraft(store);
    return;
  }
  try {
    const draft: Draft = { v: 1, text, updatedAt: now };
    store?.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Private window or full storage: typing keeps working, the draft just isn't kept.
  }
}

export function clearDraft(store: Storage | null = storage()): void {
  try {
    store?.removeItem(DRAFT_KEY);
  } catch {
    // Ignored, as above.
  }
}
