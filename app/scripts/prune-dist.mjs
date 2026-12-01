import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const unusedDesertSources = [
  'desert_ground_base.png',
  'desert_forest_transition.png',
  'desert_sand_path.png',
];

for (const filename of unusedDesertSources) {
  await rm(resolve('dist', 'assets', 'biomes', 'desert', filename), { force: true });
}

async function* files(directory, prefix = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const name = prefix + entry.name;
    if (entry.isDirectory()) yield* files(join(directory, entry.name), `${name}/`);
    else if (entry.isFile()) yield name;
  }
}

async function digest(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}

const legacyMedia = resolve('dist/legacy/cinema/assets/media');
const cinemaMedia = resolve('dist/cinema/assets/media');
const projects = resolve('dist/legacy/cinema/data/projects.json');
let metadata = await readFile(projects, 'utf8');
let duplicates = 0;
for await (const name of files(legacyMedia)) {
  const legacy = join(legacyMedia, name);
  const canonical = join(cinemaMedia, name);
  const canonicalStat = await stat(canonical, { throwIfNoEntry: false });
  if (!canonicalStat?.isFile() || canonicalStat.size !== (await stat(legacy)).size) continue;
  if (await digest(legacy) !== await digest(canonical)) continue;
  metadata = metadata.replaceAll(JSON.stringify(`assets/media/${name}`), JSON.stringify(`../../cinema/assets/media/${name}`));
  await rm(legacy);
  duplicates += 1;
}
await writeFile(projects, metadata);

let bytes = 0;
for await (const name of files('dist')) bytes += (await stat(join('dist', name))).size;
console.log(`Pages artifact: ${bytes} bytes, ${duplicates} identical cinema media files shared.`);
if (bytes > 1_000_000_000) throw new Error('Pages artifact exceeds the GitHub Pages 1 GB site limit.');
