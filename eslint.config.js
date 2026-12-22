import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'node_modules/'] },
  js.configs.recommended,
  { rules: { 'no-unused-vars': ['error', { varsIgnorePattern: '^_' , ignoreRestSiblings: true }] } },
  { files: ['publico/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['publico/sw.js'], languageOptions: { globals: { ...globals.serviceworker, __ARCHIVOS__: 'readonly' } } },
  { files: ['herramientas/**', 'tests/**'], languageOptions: { globals: globals.node } },
];
