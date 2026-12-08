import next from '@next/eslint-plugin-next';
import base from '../../eslint.config.mjs';
export default [
  ...base,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { '@next/next': next },
    rules: { ...next.configs.recommended.rules, ...next.configs['core-web-vitals'].rules },
  },
];
