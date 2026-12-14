// Collects the looks, palettes and fragments that ship with the app into one file.
// Run: node scripts/gen-shipped.mjs <path to illumigoon-one-app>
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, join } from 'node:path';

const source = process.argv[2];
if (!source) throw new Error('Give the path of the illumigoon-one-app checkout');

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const jsonFiles = (folder) =>
  readdirSync(folder)
    .filter((name) => name.endsWith('.json'))
    .toSorted((a, b) => a.localeCompare(b))
    .map((name) => join(folder, name));
const slug = (file) => basename(file, '.json').replace(/^\d+-/, '');
const titled = (text) => text.replaceAll('-', ' ').replace(/^./, (letter) => letter.toUpperCase());

const looks = new Map();
function addLooks(folder, group) {
  for (const file of jsonFiles(folder)) {
    const { created, ...document } = readJson(file);
    const id = slug(file);
    if (looks.has(id)) continue;
    const name = document.name ?? titled(id);
    const { notes, ...params } = document;
    looks.set(id, { id, name, group, ...(notes ? { notes } : {}), animation: { type: 'patch', params: { ...params, name } } });
  }
}
addLooks(join(source, 'src/domain/looks/patches'), 'gallery');
addLooks(join(source, 'packages/patch-editor/examples/patches/gallery'), 'gallery');
addLooks(join(source, 'packages/patch-editor/examples/patches'), 'examples');

const palettes = [];
const paletteRoot = join(source, 'packages/patch-editor/examples/palettes');
for (const folder of readdirSync(paletteRoot).toSorted((a, b) => a.localeCompare(b))) {
  for (const file of jsonFiles(join(paletteRoot, folder))) {
    const { name, entries } = readJson(file);
    palettes.push({ id: slug(file), name, group: titled(folder), colours: entries.map((entry) => `#${entry}`) });
  }
}

const fragments = jsonFiles(join(source, 'packages/patch-editor/examples/fragments')).map((file) => ({
  id: slug(file),
  isMine: false,
  document: readJson(file),
}));

const folder = 'packages/api/src/shipped';
mkdirSync(folder, { recursive: true });
writeFileSync(join(folder, 'shipped.json'), `${JSON.stringify({ looks: [...looks.values()], palettes, fragments })}\n`);
console.log(`${looks.size} looks, ${palettes.length} palettes, ${fragments.length} fragments`);
