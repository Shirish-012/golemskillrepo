// Builds every 3D model: models/*.mjs generators -> models/gen/<name>.sculta (readable source)
// -> public/models/<name>.glb (served to the browser) + models/preview/<name>.png (4-view check).
// Usage: node tools/models.mjs [name ...]     (npm run models)
import {spawnSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CARS, carScript} from '../models/car.mjs';
import {PROPS} from '../models/props.mjs';
import {TRAINS} from '../models/train.mjs';
import {CABIN} from '../models/cabin.mjs';
import {BOATS} from '../models/boat.mjs';
import {AIRPORT} from '../models/airport.mjs';
import {CYCLING} from '../models/cycling.mjs';
import {NAIL} from '../models/nail.mjs';
import {GAMING} from '../models/gaming.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sculta = join(root, 'node_modules', '.bin', 'sculta');
const jobs = [
  ...Object.keys(CARS).map(k => ({name: `car-${k}`, script: () => carScript(k)})),
  ...Object.entries(PROPS).map(([k, script]) => ({name: `prop-${k}`, script})),
  ...Object.entries(TRAINS).map(([k, script]) => ({name: `train-${k}`, script})),
  ...Object.entries(CABIN).map(([k, script]) => ({name: `prop-${k}`, script})),
  ...Object.entries(BOATS).map(([k, script]) => ({name: k === 'boat' ? 'boat-straw' : `prop-${k}`, script})),
  ...Object.entries(AIRPORT).map(([k, script]) => ({name: k === 'airliner' ? 'plane-airliner' : k === 'tug' || k === 'cart' ? `veh-${k}` : `bag-${k}`, script})),
  ...Object.entries(CYCLING).map(([name, script]) => ({name, script})),
  ...Object.entries(NAIL).map(([name, script]) => ({name, script})),
  ...Object.entries(GAMING).map(([name, script]) => ({name, script})),
];
const only = process.argv.slice(2);
let failed = 0;
for (const dir of ['models/gen', 'models/preview', 'public/models']) mkdirSync(join(root, dir), {recursive: true});
for (const job of jobs.filter(j => !only.length || only.includes(j.name))) {
  const src = join(root, 'models/gen', `${job.name}.sculta`);
  writeFileSync(src, job.script());
  const r = spawnSync(sculta, ['eval', '--strict', '--scene', '--out', join(root, 'public/models', `${job.name}.glb`), '--render', join(root, 'models/preview', `${job.name}.png`), '--view', 'quad', src], {encoding: 'utf8'});
  const out = (r.stdout || '') + (r.stderr || '');
  const ok = r.status === 0 && /^OK /m.test(out) && !/WT=(?!ok)|NM=[1-9]/.test(out);
  if (!ok) failed++;
  const warn = out.split('\n').filter(l => /WARN|ERR/.test(l));
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${job.name}${warn.length ? '\n     ' + warn.join('\n     ') : ''}`);
  if (!ok) console.log(out);
}
process.exit(failed ? 1 : 0);
