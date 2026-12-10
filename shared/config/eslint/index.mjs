import js from '@eslint/js';
import ts from 'typescript-eslint';
import globals from 'globals';
export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/.turbo/**',
      '**/next-env.d.ts',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/src/**/*.{ts,tsx}'],
    rules: { 'no-eval': 'error', 'no-new-func': 'error', 'no-implied-eval': 'error' },
  },
  {
    files: [
      '{frontend,admin}/src/**/*.{ts,tsx}',
      'shared/{types,validation,api-client}/src/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            '@stychco/api',
            '@stychco/api/*',
            '@prisma/*',
            'pg',
            'postgres',
            '**/backend/src/**',
          ],
        },
      ],
    },
  },
  ...ts.configs.recommended,
  {
    files: ['**/*.mjs', '**/*.config.ts', 'backend/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['admin/src/**/*.{ts,tsx}', 'frontend/src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
  },
];
