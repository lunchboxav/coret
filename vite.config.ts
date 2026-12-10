import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import id from './src/i18n/id.json' with { type: 'json' };

// Fills {{t:key}} in index.html from the translation file, so the static
// writing screen has no hard-coded UI strings and works before React loads.
function htmlStrings(): Plugin {
  const messages: Record<string, string> = id;
  return {
    name: 'coret-html-strings',
    transformIndexHtml(html) {
      return html.replace(/\{\{t:([\w.]+)\}\}/g, (_, key: string) => {
        const value = messages[key];
        if (value === undefined) {
          throw new Error(`index.html uses unknown string key "${key}"`);
        }
        return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      });
    },
  };
}

// The page's Content-Security-Policy, read from public/_headers so the meta tag
// and the Netlify header can't drift apart. frame-ancestors only works as a
// header, so it is left out of the meta tag.
function metaCsp(headers: string): string {
  const line = headers.split('\n').find((l) => l.trim().startsWith('Content-Security-Policy:'));
  if (!line) throw new Error('public/_headers has no Content-Security-Policy');
  return line
    .slice(line.indexOf(':') + 1)
    .split(';')
    .map((d) => d.trim())
    .filter((d) => d && !d.startsWith('frame-ancestors'))
    .join('; ');
}

// Adds the CSP meta tag to the built page only. The dev server needs an inline
// script and a websocket for hot reload, which this policy would block.
function cspMeta(): Plugin {
  return {
    name: 'coret-csp-meta',
    apply: 'build',
    transformIndexHtml() {
      const csp = metaCsp(readFileSync(new URL('./public/_headers', import.meta.url), 'utf8'));
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: csp },
          injectTo: 'head-prepend',
        },
      ];
    },
  };
}

export default defineConfig({
  plugins: [react(), htmlStrings(), cspMeta()],
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
