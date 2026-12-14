/*
 * Stylelint: every colour, size, space, radius, shadow and motion value is a token. Only
 * `tokens.css` may hold a raw value.
 */
const TOKEN_ONLY = [
  '/color$/', 'fill', 'stroke', 'background', 'background-color', 'border-color', 'outline-color',
  'font-size', 'font-family', 'font-weight', 'line-height', 'letter-spacing',
  '/^(margin|padding)/', 'gap', 'row-gap', 'column-gap', 'border-radius', 'box-shadow', 'z-index',
  'transition-duration', 'animation-duration', 'transition-timing-function', 'animation-timing-function',
];

export default {
  extends: ['stylelint-config-standard'],
  plugins: ['stylelint-declaration-strict-value'],
  ignoreFiles: ['dist/**', 'build/**', 'ios/**', 'storybook-static/**', 'node_modules/**'],
  rules: {
    // CSS modules: `composes` takes the declarations of a shared class, and names it in camelCase.
    'property-no-unknown': [true, { ignoreProperties: ['composes'] }],
    'value-keyword-case': ['lower', { ignoreProperties: ['composes']}],
    // CSS modules: a class is a camelCase key of the styles object.
    'selector-class-pattern': ['^[a-z][a-zA-Z0-9]*$', { message: 'A class is one camelCase word group' }],
    'scale-unlimited/declaration-strict-value': [
      TOKEN_ONLY,
      { ignoreValues: ['transparent', 'inherit', 'currentColor', 'currentcolor', 'none', '0', 'auto', 'unset', '1'], disableFix: true },
    ],
  },
  overrides: [{ files: ['src/design-system/tokens.css'], rules: { 'scale-unlimited/declaration-strict-value': null } }],
};
