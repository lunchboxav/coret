import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'test-results', 'playwright-report', '.factory'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  {
    // Node scripts run on the developer's machine, never in the app (npm run perf).
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
  {
    // Privacy: the app never talks to a server, so src/ can't use network APIs.
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'].map((name) => ({
          name,
          message: 'Coret never sends anything over the network (conventions.md).',
        })),
      ],
      'no-restricted-properties': [
        'error',
        ...['window', 'globalThis', 'self'].flatMap((object) =>
          ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'].map((property) => ({
            object,
            property,
            message: 'Coret never sends anything over the network (conventions.md).',
          })),
        ),
        {
          object: 'navigator',
          property: 'sendBeacon',
          message: 'Coret never sends anything over the network (conventions.md).',
        },
      ],
    },
  },
  {
    // src/anon/ must stay extractable: it imports nothing from the rest of src/.
    files: ['src/anon/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../*', '../../*', '/src/*', 'src/*'],
              message: 'src/anon/ must not import from the rest of the app.',
            },
          ],
        },
      ],
    },
  },
);
