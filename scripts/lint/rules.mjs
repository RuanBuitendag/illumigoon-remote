/*
 * The project rules that no public linter knows. Each rule gives a list of `file:line message`.
 *
 * 1. The domain holds no look: no CSS, no `className`, no `style`, no HTML element.
 * 2. Each component file has a story file beside it.
 * 3. A page imports no other page.
 * 4. A Zod schema is built in `packages/schemas` only.
 * 5. The frontend writes no type by hand for data a schema already describes.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const SKIP = new Set(['node_modules', 'dist', 'build', 'ios', 'storybook-static', 'engine', 'shipped']);

function walk(folder) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const path = join(folder, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const posix = (path) => relative(ROOT, path).split(sep).join('/');
const isCode = (path) => /\.tsx?$/.test(path) && !path.endsWith('.d.css.ts');
const files = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'packages')), ...walk(join(ROOT, 'electron'))]
  .filter((path) => isCode(path))
  .map((path) => ({ path: posix(path), lines: readFileSync(path, 'utf8').split('\n') }));

/** Every line of the chosen files that the check accepts, as a finding. */
function linesWhere(chosen, check, message) {
  return chosen.flatMap((file) => file.lines.flatMap((line, index) => (check(line) ? [`${file.path}:${index + 1} ${message}`] : [])));
}

/** Every line of the chosen files that the pattern matches, as a finding. */
const linesThat = (chosen, pattern, message) => linesWhere(chosen, (line) => pattern.test(line), message);

const inFolder = (folder) => files.filter((file) => file.path.startsWith(folder));
/** A story file, or the story support of a page: the code that only stories use. */
const isStory = (path) => path.endsWith('.stories.tsx') || path.endsWith('/story-support.tsx');
const isTest = (path) => /\.test\.tsx?$/.test(path);

function domainHasNoLook() {
  const domain = inFolder('src/domain/');
  return [
    ...linesThat(domain, /\bclassName\s*=|\bstyle\s*=\s*\{/, 'The domain holds no look: make a composite'),
    ...linesThat(domain, /from\s+'[^']+\.css'|import\s+'[^']+\.css'/, 'The domain imports no CSS'),
    ...linesThat(domain, /<(?:div|span|button|input|select|textarea|label|form|section|p|h[1-6]|ul|li|a|img|svg|canvas)\b/, 'The domain draws no HTML element'),
  ];
}

function everyComponentHasAStory() {
  const components = files.filter(
    (file) => /^src\/(?:design-system|composites|pages)\//.test(file.path) && file.path.endsWith('.tsx') && !isStory(file.path) && !isTest(file.path),
  );
  return components
    .filter((file) => file.lines.some((line) => /^export (?:default )?function [A-Z]/.test(line)))
    .filter((file) => !existsSync(join(ROOT, file.path.replace(/\.tsx$/, '.stories.tsx'))))
    .map((file) => `${file.path}:1 The component has no story file beside it`);
}

function pagesStayApart() {
  return inFolder('src/pages/').flatMap((file) => {
    const page = file.path.split('/')[2];
    const depth = file.path.split('/').length - 3;
    const up = '../'.repeat(depth);
    /** The folder a line imports from, when the import goes up to the pages folder. */
    const importedPage = (line) => (line.includes(`from '${up}`) ? line.split(`from '${up}`)[1]?.split(/['/]/)[0] : undefined);
    const isOther = (line) => /^[a-z-]+$/.test(importedPage(line) ?? '') && importedPage(line) !== page;
    return depth > 0 ? linesWhere([file], isOther, `The page ${page} imports another page`) : [];
  });
}

function schemasInOnePlace() {
  const outside = files.filter((file) => !file.path.startsWith('packages/schemas/'));
  return linesThat(outside, /\bz\s*\.\s*(?:object|enum|union|array|record|tuple|discriminatedUnion|strictObject|looseObject)\s*\(/, 'Build the schema in packages/schemas');
}

function noHandWrittenLightTypes() {
  const schemaNames = new Set(
    inFolder('packages/schemas/src/').flatMap((file) => file.lines.flatMap((line) => /^export type (\w+)/.exec(line)?.[1] ?? [])),
  );
  return inFolder('src/').flatMap((file) =>
    file.lines.flatMap((line, index) => {
      const name = /^(?:export )?(?:type|interface) (\w+)/.exec(line)?.[1];
      return name !== undefined && !line.includes('z.infer') && schemaNames.has(name) ? [`${file.path}:${index + 1} ${name} is a schema type: import it, do not write it`] : [];
    }),
  );
}

const RULES = { domainHasNoLook, everyComponentHasAStory, pagesStayApart, schemasInOnePlace, noHandWrittenLightTypes };

let total = 0;
for (const [name, rule] of Object.entries(RULES)) {
  const findings = rule();
  total += findings.length;
  for (const finding of findings) console.log(`${name}: ${finding}`);
}
console.log(total === 0 ? `rules passed (${Object.keys(RULES).length} rules, ${files.length} files)` : `rules failed: ${total} findings`);
process.exitCode = total === 0 ? 0 : 1;
