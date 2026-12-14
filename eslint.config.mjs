/*
 * ESLint: the type-aware rules and the plugin rules. The size and complexity limits are in
 * oxlint and Biome; the folder rules are in dependency-cruiser. Lint reports and never rewrites.
 */
import query from '@tanstack/eslint-plugin-query';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import n from 'eslint-plugin-n';
import promise from 'eslint-plugin-promise';
import reactHooks from 'eslint-plugin-react-hooks';
import { configs as regexpConfigs } from 'eslint-plugin-regexp';
import security from 'eslint-plugin-security';
import sonarjs from 'eslint-plugin-sonarjs';
import unicorn from 'eslint-plugin-unicorn';
import tseslint from 'typescript-eslint';

const NODE_CODE = ['packages/api/src/node/**/*.ts', 'electron/**/*.ts', 'scripts/**/*.{ts,mjs}'];

export default tseslint.config(
  {
    // Built files, generated files and the vendored engine. Nobody writes these by hand.
    ignores: [
      'dist/**',
      'build/**',
      'ios/**',
      'node_modules/**',
      'storybook-static/**',
      '**/*.module.d.css.ts',
      'packages/engine/**',
      'packages/api/src/shipped/**',
    ],
  },
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  sonarjs.configs.recommended,
  unicorn.configs.recommended,
  regexpConfigs['flat/recommended'],
  promise.configs['flat/recommended'],
  ...query.configs['flat/recommended'],
  {
    languageOptions: {
      parserOptions: { projectService: { allowDefaultProject: ['*.mjs', '*.cjs', 'scripts/*.mjs', 'scripts/lint/*.mjs', '.storybook/*.ts'] }, tsconfigRootDir: import.meta.dirname },
    },
    linterOptions: { reportUnusedDisableDirectives: 'error', noInlineConfig: true },
    rules: {
      // The limits live in oxlint (cyclomatic 10) and Biome (cognitive 15). One tool for one limit.
      'sonarjs/cognitive-complexity': 'off',
      'sonarjs/cyclomatic-complexity': 'off',
      // React and the JSON of the lights both use null for "nothing", so null stays.
      'unicorn/no-null': 'off',
      // `props`, `params`, `ref` and `args` are the names React, the lights and Node give these things.
      'unicorn/prevent-abbreviations': ['error', { replacements: { props: false, params: false, ref: false, args: false, env: false } }],
      // Named imports from `node:path` show which functions a file uses.
      'unicorn/import-style': ['error', { styles: { 'node:path': { named: true } } }],
      // A number in a template is plain; everything else must be a string first.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // TypeScript (`noImplicitReturns`) wants a value on each path of an effect that returns a cleanup.
      'unicorn/no-useless-undefined': 'off',
      // `then` is a field in the schedule message of a light. The app cannot rename it.
      'unicorn/no-thenable': 'off',
      // The Electron main file stops for ever on a top-level await of `app.whenReady()`.
      'unicorn/prefer-top-level-await': 'off',
      // The last callback of a chain returns to nobody.
      'promise/always-return': ['error', { ignoreLastCallback: true }],
      // `const { created, ...rest } = document` is how a field leaves an object.
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      // typescript-eslint has the same two checks, with types. One tool for one check.
      'sonarjs/deprecation': 'off',
      'sonarjs/no-unused-vars': 'off',
      // A light has no name on the network before the app finds it: the app reaches lights by address,
      // and the laptop server listens on the loopback address only.
      'sonarjs/no-hardcoded-ip': 'off',
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
    },
  },
  // A plain JavaScript file has no types, so the rules that read types cannot judge it.
  { files: ['**/*.mjs', '**/*.cjs'], ...tseslint.configs.disableTypeChecked },
  // A declaration file adds to the types of a library, and TypeScript merges only an interface.
  {
    files: ['**/*.d.ts'],
    rules: { '@typescript-eslint/consistent-type-definitions': 'off', '@typescript-eslint/consistent-indexed-object-style': 'off' },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    rules: { ...reactHooks.configs.recommended.rules, ...jsxA11y.flatConfigs.strict.rules },
  },
  {
    // The whole API takes text from the lights and from the page, also the part that runs in the phone.
    files: ['packages/api/src/**/*.ts'],
    plugins: { security },
    rules: security.configs.recommended.rules,
  },
  {
    files: NODE_CODE,
    plugins: { n, security },
    // The laptop app and the scripts run on the Node that ships with Electron 45 and on Node 22.
    settings: { node: { version: '>=22.12.0' } },
    rules: {
      ...n.configs['flat/recommended-module'].rules,
      ...security.configs.recommended.rules,
      // The workspace packages resolve through TypeScript, which eslint-plugin-n cannot follow.
      'n/no-missing-import': 'off',
      'n/no-unpublished-import': 'off',
      'n/no-extraneous-import': 'off',
      // The file store and the scripts build each path from a folder the app owns. No path is a literal.
      'security/detect-non-literal-fs-filename': 'off',
      // The scripts start npm and the tools of this repository by name. A developer laptop has no fixed PATH.
      'sonarjs/no-os-command-from-path': 'off',
    },
  },
);
