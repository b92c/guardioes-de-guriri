import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crop, loadImage, savePng } from '../lib/imgproc.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ZONES_DIR = path.resolve(__dirname, '../../public/assets/zones');
const CROPS_DIR = path.resolve(__dirname, '../../assets-raw/anim/crops');
const MANIFEST_PATH = path.join(CROPS_DIR, 'manifest.json');

const DEFAULT_CROPS = [
  { zone: 'norte', species: 'coqueiro', idx: 0, x: 705, y: 145, w: 110, h: 100 },
  { zone: 'norte', species: 'coqueiro', idx: 1, x: 880, y: 155, w: 90, h: 95 },
  { zone: 'norte', species: 'coqueirinho', idx: 0, x: 955, y: 445, w: 90, h: 90 },

  { zone: 'centro', species: 'coqueiro', idx: 0, x: 455, y: 110, w: 90, h: 100 },
  { zone: 'centro', species: 'coqueirinho', idx: 0, x: 1000, y: 185, w: 85, h: 95 },
  { zone: 'centro', species: 'mangue', idx: 0, x: 375, y: 515, w: 105, h: 110 },
  { zone: 'centro', species: 'copa_redonda', idx: 0, x: 180, y: 300, w: 90, h: 95 },

  { zone: 'sul', species: 'casuarina', idx: 0, x: 725, y: 335, w: 100, h: 140 },
  { zone: 'sul', species: 'casuarina', idx: 1, x: 795, y: 385, w: 110, h: 140 },
  { zone: 'sul', species: 'mangue', idx: 0, x: 95, y: 130, w: 110, h: 120 },

  { zone: 'barra_nova', species: 'coqueiro', idx: 0, x: 540, y: 440, w: 100, h: 100 },
  { zone: 'barra_nova', species: 'copa_redonda', idx: 0, x: 640, y: 195, w: 90, h: 95 },
];

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--') && i + 1 < argv.length) {
      opts[a.slice(2)] = argv[++i];
    }
  }
  return opts;
}

const args = parseArgs(process.argv.slice(2));
fs.mkdirSync(CROPS_DIR, { recursive: true });

const hasCustom =
  args.zone !== undefined ||
  args.species !== undefined ||
  args.x !== undefined ||
  args.y !== undefined ||
  args.w !== undefined ||
  args.h !== undefined;

let targets = DEFAULT_CROPS;
let existingManifest = [];
if (fs.existsSync(MANIFEST_PATH)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    if (Array.isArray(parsed.crops)) existingManifest = parsed.crops;
  } catch {
    existingManifest = [];
  }
}

if (hasCustom) {
  const zone = args.zone;
  const species = args.species;
  const x = Number(args.x);
  const y = Number(args.y);
  const w = Number(args.w ?? 96);
  const h = Number(args.h ?? 96);
  if (!zone || !species || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) {
    console.error('Uso CLI: --zone <zona> --species <especie> --x <px> --y <px> [--w <px>] [--h <px>]');
    process.exit(1);
  }
  const samePrefix = existingManifest.filter((c) => c.zone === zone && c.species === species);
  const idx = args.idx !== undefined ? Number(args.idx) : samePrefix.length;
  targets = [{ zone, species, idx, x, y, w, h }];
}

const cache = new Map();
const generated = [];

for (const item of targets) {
  const zoneFile = path.join(ZONES_DIR, `zone_${item.zone}.jpg`);
  if (!fs.existsSync(zoneFile)) {
    console.error(`Zona não encontrada: ${zoneFile}`);
    process.exit(1);
  }
  if (!cache.has(item.zone)) {
    cache.set(item.zone, loadImage(zoneFile));
  }
  const img = cache.get(item.zone);
  const patch = crop(img, item.x, item.y, item.w, item.h);
  const filename = `${item.zone}_${item.species}_${item.idx}.png`;
  savePng(path.join(CROPS_DIR, filename), patch);
  generated.push({
    file: filename,
    zone: item.zone,
    species: item.species,
    idx: item.idx,
    rect: { x: item.x, y: item.y, w: patch.width, h: patch.height },
  });
}

const merged = hasCustom
  ? [
      ...existingManifest.filter(
        (m) => !generated.some((g) => g.file === m.file),
      ),
      ...generated,
    ]
  : generated;

fs.writeFileSync(
  MANIFEST_PATH,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      crops: merged,
    },
    null,
    2,
  ) + '\n',
);

console.log(`Crops salvos (${generated.length} novo(s), ${merged.length} no manifesto): ${CROPS_DIR}`);
