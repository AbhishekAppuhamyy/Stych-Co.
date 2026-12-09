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
      'apps/{storefront,admin}/src/**/*.{ts,tsx}',
      'packages/{types,validation,api-client}/src/**/*.{ts,tsx}',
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
            '**/api/src/**',
          ],
        },
      ],
    },
  },
  ...ts.configs.recommended,
  {
    files: ['**/*.mjs', '**/*.config.ts', 'apps/api/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['apps/admin/src/**/*.{ts,tsx}', 'apps/storefront/src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
  },
];
