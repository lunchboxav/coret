// The three looks for the preview and the exported images (M1-T13b, P3, P6).
// A look only changes colours, never fonts or metrics, so page breaks never move.
// The muted colour is used for the mark, the page number and the name.

import type { Look } from '../anon/settings';

export interface LookColours {
  background: string;
  text: string;
  muted: string;
}

export const LOOKS: Record<Look, LookColours> = {
  // Warm paper, today's look and the default. The mark is darker than the old #8f8b82 (3.25:1) to reach 4.5:1.
  kertas: { background: '#fbfaf7', text: '#2b2b2b', muted: '#6b675f' },
  // A warm near-black.
  gelap: { background: '#191a17', text: '#ecebe6', muted: '#a9a79f' },
  // A deep bottle green.
  hijau: { background: '#0f5c3a', text: '#ffffff', muted: '#cfe6d8' },
};

export const DEFAULT_LOOK: Look = 'kertas';
