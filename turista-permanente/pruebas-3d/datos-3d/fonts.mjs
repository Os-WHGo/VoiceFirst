// subconjuntos de fuentes (OFL, Google Fonts) con los caracteres del guion → fonts/ + fonts.css
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const dir = path.resolve(process.argv[2] || '.');
const { VO, LABELS } = await import(pathToFileURL(path.join(dir, 'timeline.js')));
const base = ' 0123456789.,:;+-=×·–—→%()/¿?¡!ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzáéíóúñÁÉÍÓÚÑü≈';
const chars = [...new Set([...base, ...Object.values(LABELS).join(''), ...VO.map(v => v.text).join('')])].join('');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';
const fams = [['Inter', '200;300;400;500;600', 'Inter'], ['Noto Sans', '400;500;600', 'Noto'], ['JetBrains Mono', '400;500', 'JBMono']];
fs.mkdirSync(path.join(dir, 'fonts'), { recursive: true });
let css = '';
for (const [fam, w, name] of fams) {
  const url = `https://fonts.googleapis.com/css2?family=${fam.replace(/ /g, '+')}:wght@${w}&text=${encodeURIComponent(chars)}`;
  const r = await fetch(url, { headers: { 'User-Agent': UA } }); if (!r.ok) throw new Error(`${fam}: ${r.status}`);
  const t = await r.text(); let i = 0;
  for (const blk of t.match(/@font-face\s*{[^}]*}/g)) {
    const wt = /font-weight:\s*(\d+)/.exec(blk)[1], src = /url\((.*?)\)/.exec(blk)[1], fn = `${name}-${wt}-${i++}.woff2`;
    fs.writeFileSync(path.join(dir, 'fonts', fn), Buffer.from(await (await fetch(src)).arrayBuffer()));
    css += `@font-face{font-family:'${name}';font-weight:${wt};font-display:block;src:url(fonts/${fn}) format('woff2')}\n`;
  }
}
fs.writeFileSync(path.join(dir, 'fonts.css'), css);
console.log(`fonts: ${chars.length} caracteres`);
