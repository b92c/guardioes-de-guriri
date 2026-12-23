import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateHeroes } from './generators/heroes.mjs';
import { generateTerrain } from './generators/terrain.mjs';
import { generateProps } from './generators/props.mjs';
import { generateLandmarks } from './generators/landmarks.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ASSETS_DIR = path.resolve(__dirname, '../public/assets');

export function generateAllAssets(assetsDir = DEFAULT_ASSETS_DIR) {
  fs.mkdirSync(assetsDir, { recursive: true });

  // Retire legacy entities_guriri.png if present (SPEC.md §5.3)
  const legacyEntitiesPath = path.join(assetsDir, 'entities_guriri.png');
  if (fs.existsSync(legacyEntitiesPath)) {
    fs.unlinkSync(legacyEntitiesPath);
    console.log(`Removed legacy asset: ${legacyEntitiesPath}`);
  }

  const results = {
    heroes: generateHeroes(assetsDir),
    terrain: generateTerrain(assetsDir),
    props: generateProps(assetsDir),
    landmarks: generateLandmarks(assetsDir),
  };

  return results;
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const results = generateAllAssets(DEFAULT_ASSETS_DIR);
  const count = Object.values(results).reduce((acc, entry) => {
    if (!entry) return acc;
    if (typeof entry === 'string') return acc + 1;
    if (Array.isArray(entry)) return acc + entry.length;
    if (typeof entry === 'object') return acc + Object.keys(entry).length;
    return acc;
  }, 0);
  console.log(`Generated Guardiões de Guriri assets into ${DEFAULT_ASSETS_DIR} (${count} entries).`);
}
