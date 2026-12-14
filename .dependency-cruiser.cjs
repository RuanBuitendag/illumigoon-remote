/*
 * Where each folder may import from. Imports only point down.
 *
 * | Folder               | Holds                                              | May import                           |
 * | -------------------- | -------------------------------------------------- | ------------------------------------ |
 * | src/pages/<page>     | One page and its own components                    | composites, design-system, domain    |
 * | src/composites       | Shared assemblies of primitives. Props in, calls out | design-system                      |
 * | src/design-system    | Tokens, fonts, primitives. Knows no Illumigoon     | libraries                            |
 * | src/domain           | The lights, the API calls, the view of the house   | packages, libraries. No interface    |
 * | packages/api         | The one API: router, fleet, library, adapters      | packages/schemas, packages/engine    |
 * | packages/schemas     | Every Zod schema, and the types from them          | zod                                  |
 *
 * A layer has one door, its `index.ts`. The domain has a second door, `in-page.ts`, for the API
 * that runs in the page: the laptop page must not load the router, so it is not in the first door.
 */
const IN_PAGE = String.raw`^src/domain/in-page\.ts$`;

const forbidden = [
  { name: 'no-cycles', severity: 'error', from: {}, to: { circular: true } },
  {
    name: 'design-system-knows-no-app',
    comment: 'The design system could go into another app unchanged.',
    severity: 'error',
    from: { path: '^src/design-system/' },
    to: { path: ['^src/(composites|pages|domain)/', '^packages/', '^node_modules/(@illumigoon|@tanstack|@trpc|@capacitor|@capgo|zod|idb-keyval)'] },
  },
  {
    name: 'composites-import-design-system-only',
    comment: 'A composite takes props and gives callbacks. It reads no data.',
    severity: 'error',
    from: { path: '^src/composites/' },
    to: { path: ['^src/(pages|domain)/', '^packages/', '^node_modules/(@illumigoon|@tanstack|@trpc|@capacitor|@capgo|zod|idb-keyval)'] },
  },
  {
    name: 'domain-has-no-interface',
    comment: 'The domain holds no look, so it imports no interface code.',
    severity: 'error',
    from: { path: '^src/domain/' },
    to: { path: ['^src/(design-system|composites|pages)/', String.raw`\.css$`] },
  },
  {
    name: 'page-imports-no-other-page',
    severity: 'error',
    from: { path: '^src/pages/([^/]+)/' },
    to: { path: '^src/pages/', pathNot: '^src/pages/$1/' },
  },
  {
    name: 'through-the-door-of-design-system',
    comment: 'Another layer imports the index of a layer, never a file inside it.',
    severity: 'error',
    from: { path: '^src/', pathNot: '^src/design-system/' },
    to: { path: '^src/design-system/', pathNot: [String.raw`^src/design-system/index\.ts$`] },
  },
  {
    name: 'through-the-door-of-composites',
    comment: 'Another layer imports the index of a layer, never a file inside it.',
    severity: 'error',
    from: { path: '^src/', pathNot: '^src/composites/' },
    to: { path: '^src/composites/', pathNot: [String.raw`^src/composites/index\.ts$`] },
  },
  {
    name: 'through-the-door-of-domain',
    comment: 'Another layer imports the index of a layer, never a file inside it.',
    severity: 'error',
    from: { path: '^src/', pathNot: '^src/domain/' },
    to: { path: '^src/domain/', pathNot: [String.raw`^src/domain/index\.ts$`, IN_PAGE] },
  },
  {
    name: 'laptop-page-loads-no-router',
    comment: 'Only a story, the story support of a page, or a test may import the second door. The app loads it with a dynamic import.',
    severity: 'error',
    from: { path: '^src/', pathNot: [String.raw`\.(stories|test)\.tsx?$`, String.raw`/story-support\.tsx$`] },
    to: { path: IN_PAGE, dynamic: false },
  },
  {
    name: 'look-libraries-in-design-system-only',
    severity: 'error',
    from: { path: '^(src|packages)/', pathNot: '^src/design-system/' },
    to: { path: '^node_modules/@fontsource' },
  },
  {
    name: 'data-libraries-in-domain-only',
    comment: 'State, network and native libraries stay in the domain.',
    severity: 'error',
    from: { path: '^src/', pathNot: '^src/domain/' },
    to: { path: ['^packages/', '^node_modules/(@illumigoon|@tanstack|@trpc|@capacitor|@capgo|zod|idb-keyval)'] },
  },
  {
    name: 'packages-import-no-app',
    severity: 'error',
    from: { path: '^packages/' },
    to: { path: '^(src|electron|scripts)/' },
  },
  {
    name: 'schemas-import-zod-only',
    severity: 'error',
    from: { path: '^packages/schemas/' },
    to: { path: ['^packages/(api|engine)/', '^node_modules/'], pathNot: '^node_modules/zod' },
  },
  {
    name: 'api-core-runs-anywhere',
    comment: 'The same API runs in Node and in the page, so only the adapters know the platform.',
    severity: 'error',
    from: { path: '^packages/api/src/', pathNot: '^packages/api/src/(node|browser)/' },
    to: {
      path: ['^packages/api/src/(node|browser)/', '^node_modules/(ws|bonjour-service|@capacitor|@mhaberler|idb-keyval)'],
      dependencyTypes: ['local', 'npm', 'npm-dev', 'core'],
    },
  },
  {
    name: 'api-core-uses-no-node-module',
    severity: 'error',
    from: { path: '^packages/api/src/', pathNot: '^packages/api/src/node/' },
    to: { dependencyTypes: ['core'] },
  },
  {
    name: 'node-adapter-and-browser-adapter-stay-apart',
    severity: 'error',
    from: { path: '^packages/api/src/(node|browser)/' },
    to: { path: '^packages/api/src/(node|browser)/', pathNot: '^packages/api/src/$1/' },
  },
  {
    name: 'no-test-code-in-the-app',
    severity: 'error',
    from: { path: '^(src|packages/[^/]+/src)/', pathNot: String.raw`\.(stories|test)\.tsx?$|/story-support\.tsx$` },
    to: { path: [String.raw`\.(stories|test)\.tsx?$`, '^packages/[^/]+/tests/', String.raw`/story-support\.tsx$`] },
  },
];

module.exports = {
  forbidden,
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: [String.raw`\.module\.d\.css\.ts$`, '^packages/engine/'] },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'types', 'default'] },
  },
};
