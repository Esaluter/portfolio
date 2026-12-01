import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

function assetSizes(directory, prefix) {
  return Object.fromEntries(readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    const url = `${prefix}/${entry.name}`;
    return entry.isDirectory() ? Object.entries(assetSizes(path, url)) : [[url, statSync(path).size]];
  }));
}

export function worldAssetSizes() {
  return assetSizes(fileURLToPath(new URL('../public/assets', import.meta.url)), 'assets');
}
