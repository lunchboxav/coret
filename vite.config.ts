import react from '@vitejs/plugin-react';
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

export default defineConfig({
  plugins: [react(), htmlStrings()],
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
