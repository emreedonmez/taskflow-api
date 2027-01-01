import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';

export default defineConfig([
  globalIgnores(['.wrangler/', 'coverage/', 'data/', 'tmp/']),
  js.configs.recommended,
  { files: ['**/*.js'], languageOptions: { globals: globals.node } },
]);
