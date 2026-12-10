import js from '@eslint/js';
import pluginCypress from 'eslint-plugin-cypress';

export default [
  { ignores: ['node_modules/', 'cypress/screenshots/', 'cypress/videos/'] },
  js.configs.recommended,
  { files: ['cypress.config.js'], languageOptions: { sourceType: 'commonjs', globals: { require: 'readonly', module: 'readonly' } } },
  { files: ['cypress/**/*.js'], ...pluginCypress.configs.recommended },
  {
    files: ['cypress/**/*.js'],
    rules: {
      'cypress/no-unnecessary-waiting': 'error',
      'cypress/no-pause': 'error',
      'cypress/no-force': 'error',
    },
  },
];
