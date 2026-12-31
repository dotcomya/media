// Télécharge les photos d'illustration listées dans src/data/photos.ts, en
// deux tailles (vignette et plein écran), et calcule la couleur d'attente de
// chacune. Usage : npm run photos
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';

const run = promisify(execFile);
const out = new URL('../public/photos/', import.meta.url);
mkdirSync(out, { recursive: true });
const src = readFileSync(new URL('../src/data/photos.ts', import.meta.url), 'utf8');
const ids = [...new Set(src.match(/\d{10,13}-[0-9a-f]{12}/g))];
const SIZES = { 480: 'w=480&h=480', 900: 'w=900&h=1000' };
const jobs = ids.flatMap((id) => Object.entries(SIZES).map(([s, dim]) => ({ file: new URL(`${id.split('-')[0]}-${s}.webp`, out), url: `https://images.unsplash.com/photo-${id}?${dim}&fit=crop&q=${s === '480' ? 68 : 60}&fm=webp` })));
let done = 0;
async function worker() {
  for (let j = jobs.pop(); j; j = jobs.pop()) {
    if (!existsSync(j.file)) await run('curl', ['-sf', '--max-time', '30', '-o', j.file.pathname, j.url]);
    done++;
  }
}
await Promise.all(Array.from({ length: 10 }, worker));
console.log(`${done} fichiers, ${ids.length} photos`);
