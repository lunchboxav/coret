import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

async function errorsIn(code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: 'src/ui/Example.ts' });
  return result.messages.map((m) => m.ruleId ?? '');
}

describe('network APIs are banned in src/', () => {
  it.each([
    "fetch('/x');",
    'new XMLHttpRequest();',
    "new WebSocket('wss://x');",
    "new EventSource('/x');",
    "window.fetch('/x');",
    "globalThis.fetch('/x');",
    "navigator.sendBeacon('/x', 'y');",
  ])('%s is a lint error', async (code) => {
    const rules = await errorsIn(`export {};\n${code}\n`);
    expect(rules.some((r) => r.startsWith('no-restricted-'))).toBe(true);
  });

  it('ordinary code passes', async () => {
    expect(await errorsIn('export const x = document.title;\n')).toEqual([]);
  });
});
