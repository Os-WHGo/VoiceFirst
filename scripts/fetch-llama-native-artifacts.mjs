#!/usr/bin/env node
/** Fetch the prebuilt llama.rn native libraries for ONE platform before a native build.
 * CI installs with `npm ci --ignore-scripts`, so llama.rn's own postinstall never runs. This script
 * replaces it explicitly and fails closed:
 *  - the installed llama.rn must be exactly the audited version;
 *  - its artifact manifest must carry the SHA-256 values pinned here;
 *  - the archive comes from that version's GitHub release and must hash to the pinned value;
 *  - only paths under the expected directory are extracted.
 * Usage: node scripts/fetch-llama-native-artifacts.mjs android|ios */
import {createHash} from 'node:crypto';
import {createWriteStream, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {get} from 'node:https';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

export const AUDITED_VERSION = '0.13.1';
export const PINNED = {
  android: {name: 'android-jni-libs', sha256: '711422bbb7a5bf99f88c7793294ec03b92082bc1f78dc8506f025ff3e765ae86'},
  ios: {name: 'ios-xcframework', sha256: '87ab518337a8af786a713e7a3a00d35fa392e6aba2ae925a7a98ae352ccefb7b'},
};

function download(url, file, hops = 0) {
  return new Promise((ok, fail) => {
    if (hops > 5) return fail(Error('Too many redirects'));
    if (!url.startsWith('https://github.com/mybigday/llama.rn/releases/download/') && hops === 0) return fail(Error('Unexpected source ' + url));
    if (!url.startsWith('https://')) return fail(Error('Refusing non-HTTPS redirect'));
    get(url, {headers: {'User-Agent': 'voicefirst-ci'}}, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return download(new URL(res.headers.location, url).toString(), file, hops + 1).then(ok, fail);
      }
      if (res.statusCode !== 200) { res.resume(); return fail(Error('HTTP ' + res.statusCode + ' for ' + url)); }
      const hash = createHash('sha256');
      const out = createWriteStream(file);
      res.on('data', chunk => hash.update(chunk));
      res.pipe(out);
      out.on('finish', () => ok(hash.digest('hex')));
      out.on('error', fail);
      res.on('error', fail);
    }).on('error', fail);
  });
}

async function main() {
  const platform = process.argv[2];
  if (!(platform in PINNED)) { console.error('Usage: fetch-llama-native-artifacts.mjs android|ios'); process.exit(2); }
  const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
  const require = createRequire(join(root, 'mobile', 'package.json'));
  const pkgDir = dirname(require.resolve('llama.rn/package.json'));
  const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
  if (pkg.version !== AUDITED_VERSION) throw Error(`llama.rn ${pkg.version} is not the audited ${AUDITED_VERSION}`);
  const manifest = JSON.parse(readFileSync(join(pkgDir, 'install', 'native-artifacts.json'), 'utf8'));
  const pin = PINNED[platform];
  const artifact = manifest.artifacts.find(a => a.name === pin.name);
  if (!artifact || artifact.sha256 !== pin.sha256) throw Error('llama.rn artifact manifest does not match the pinned SHA-256');
  const target = join(pkgDir, artifact.relativePath);
  const marker = join(pkgDir, artifact.markerPath);
  if (existsSync(marker) && readFileSync(marker, 'utf8').trim() === pin.sha256) { console.log('llama.rn: cached', artifact.relativePath); return; }
  const url = `https://github.com/mybigday/llama.rn/releases/download/v${AUDITED_VERSION}/${artifact.assetName}`;
  const temp = mkdtempSync(join(tmpdir(), 'llama-rn-'));
  try {
    const archive = join(temp, artifact.assetName);
    const digest = await download(url, archive);
    if (digest !== pin.sha256) throw Error(`SHA-256 mismatch: expected ${pin.sha256}, got ${digest}`);
    const list = spawnSync('tar', ['-tzf', archive], {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
    if (list.status !== 0) throw Error('Cannot list archive');
    const prefix = artifact.relativePath.replace(/\/$/, '') + '/';
    const bad = list.stdout.split('\n').filter(Boolean).filter(p => !(p + '/').startsWith(prefix) && p !== prefix || p.includes('..') || p.startsWith('/'));
    if (bad.length) throw Error('Unexpected paths in archive: ' + bad.slice(0, 3).join(', '));
    rmSync(target, {recursive: true, force: true});
    const x = spawnSync('tar', ['-xzf', archive, '-C', pkgDir], {stdio: 'inherit'});
    if (x.status !== 0 || !existsSync(target)) throw Error('Extraction failed');
    writeFileSync(marker, pin.sha256 + '\n');
    console.log(`llama.rn: installed ${artifact.relativePath} (sha256 ${pin.sha256})`);
  } finally {
    rmSync(temp, {recursive: true, force: true});
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error('llama.rn fetch failed:', e.message); process.exit(1); });
}
