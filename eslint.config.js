import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const TESTS = ['**/*.test.{ts,tsx}', 'test/**']

export default defineConfig([
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ['server/**', 'test/**', '*.config.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    files: TESTS,
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  // Dependency rules (ARCHITECTURE.md section 2.5): client and server meet
  // only through shared/, and test mocks never reach production code.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: TESTS,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['**/server/**'], message: 'The client must not import the server; use shared/.' },
            { group: ['**/test-mocks/**'], message: 'Test mocks are for tests only (C-21).' },
          ],
        },
      ],
    },
  },
  {
    files: ['server/**/*.ts', 'shared/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['**/src/**'], message: 'server/ and shared/ must not import client code.' }] },
      ],
    },
  },
])
