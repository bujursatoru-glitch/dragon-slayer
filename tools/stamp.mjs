/* DRAGON-SLAYER | version stamp. Run after every change:  node tools/stamp.mjs   (check only: --check)
   Writes a content hash behind every js/ and assets/ address (js files that name pictures, then index.html) and the
   file lists of service-worker.js. Players then download only what really changed, and never a mix of two versions. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), check = process.argv.includes('--check');
const P = f => path.join(R, f), hash = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 8);
const list = (d, re) => fs.readdirSync(P(d)).filter(f => re.test(f)).sort().map(f => d + '/' + f);
let stale = 0; const V = {}, used = new Set();
const save = (f, old, s) => { if (s === old) return; stale++; if (check) console.log('stale: ' + f); else { fs.writeFileSync(P(f), s); console.log('stamped ' + f); } };
const stamp = (s, from) => s.replace(/(["'(>])((?:js|assets)\/[\w.-]+\.(?:js|webp|png|jpg|svg|woff2))(?:\?v=[0-9a-f]*)?(?=["')<])/g, (m, q, f) => {
  if (!V[f]) throw new Error(from + ': ' + f + ' does not exist'); used.add(f); return q + f + '?v=' + V[f]; });
const art = list('assets', /\.(webp|png|jpg|svg)$/), js = list('js', /\.js$/);
for (const f of art) V[f] = hash(fs.readFileSync(P(f)));
for (const f of js) { const old = fs.readFileSync(P(f), 'utf8'), s = stamp(old, f); save(f, old, s); V[f] = hash(s); }
const h0 = fs.readFileSync(P('index.html'), 'utf8'), h = stamp(h0, 'index.html'); save('index.html', h0, h);
for (const f of [...js, ...art]) if (!used.has(f)) console.warn('note: ' + f + ' is not used by the game');
const build = hash(h), q = a => a.filter(f => used.has(f)).map(f => `'${f}?v=${V[f]}'`).join(', ');
const s0 = fs.readFileSync(P('service-worker.js'), 'utf8');
save('service-worker.js', s0, s0.replace(/\/\*STAMP\*\/[\s\S]*?\/\*END\*\//, () => `/*STAMP*/const BUILD = '${build}', CORE = [${q(js)}], ART = [${q(art)}];/*END*/`));
console.log((check ? (stale ? stale + ' file(s) need: node tools/stamp.mjs' : 'all stamps are current') : 'build ' + build)); if (check && stale) process.exit(1);
