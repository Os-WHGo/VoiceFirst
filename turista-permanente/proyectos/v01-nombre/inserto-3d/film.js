// Whistler en tres números — estilo datos con objetos (data-physical), vertical 9:16
// render(t): cámara → losas → profundidad de campo → capa 2D (lecturas, reglas, subtítulos, cierre). EV alimenta la mezcla.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { clamp, seg, eo, lerp, track } from '/core/lib.js';
import { DUR, T, VO, LABELS, MODE } from './timeline.js';
import { buildSet, STACKS, DIR, TH, SW, SD, CABLE_Y, EVENTS, landed, hAt, META } from './set.js';

const Q = new URLSearchParams(location.search), PRX = +(Q.get('pr') || 1);
const VW = innerWidth, VH = innerHeight, W = 1080, H = 1920;      // capa 2D siempre dibujada a 1080×1920
const BG = new THREE.Color('#c4beb4');
const INK = '#1c1d20', INK2 = 'rgba(28,29,32,.66)', ACC = '#c3311d';

await Promise.all(['200 190px Inter', '300 60px Inter', '600 120px Inter', '500 46px Noto', '400 34px Noto', '600 40px Noto', '500 40px JBMono', '400 24px JBMono'].map(f => document.fonts.load(f)));
await document.fonts.ready;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(PRX); renderer.setSize(VW, VH);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = BG.clone(); scene.fog = new THREE.Fog(BG.clone(), 14, 30);
const camera = new THREE.PerspectiveCamera(30, VW / VH, .03, 60);
const post = makePost(renderer, scene, camera, VW * PRX, VH * PRX, { ssaa: 2, ao: true, aoRadius: .08, aoThickness: .3, aoScale: 1.5, aoAmt: .7 });
post.bloom.strength = .06; post.bloom.threshold = 1.6;
post.vig.uniforms.amt.value = .26; post.vig.uniforms.warm.value = .2; post.vig.uniforms.contrast.value = .16;
const set = await buildSet(scene);

// ———— cámara: una sola toma ————
// clave = [x, y, z, objetivo x, y, z, foco x, y, z, apertura]; posiciones relativas a cada pila a lo largo de DIR (Whistler → Blackcomb)
const S = STACKS, PX = -DIR.z, PZ = DIR.x;   // perpendicular en planta
const at = (s, back, up, side) => [s.x - DIR.x * back + PX * side, up, s.z - DIR.z * back + PZ * side];
const tgt = (s, y) => [s.x, y, s.z];
const K = (t, cam, look, focus, ap) => [t, [...cam, ...look, ...focus, ap]];
const ctr = [(S.acr.x + S.alu.x) / 2, 0, (S.acr.z + S.alu.z) / 2];
const CAMK = [
  // 1 macro: la primera losa de aluminio sobre el pedestal en Blackcomb
  K(0.0, at(S.alu, 1.0, S.alu.y0 + .34, .45), tgt(S.alu, S.alu.y0 + .05), tgt(S.alu, S.alu.y0 + .02), 16),
  K(2.3, at(S.alu, .9, S.alu.y0 + .28, .3), tgt(S.alu, S.alu.y0 + .06), tgt(S.alu, S.alu.y0 + .03), 16),
  // 2 travelling bajo: la cascada de 33 losas, con la ladera detrás
  K(3.2, at(S.alu, 2.3, S.alu.y0 + .55, .9), tgt(S.alu, S.alu.y0 + .2), tgt(S.alu, S.alu.y0 + .3), 9),
  K(4.9, at(S.alu, 2.5, S.alu.y0 + .7, .4), tgt(S.alu, S.alu.y0 + .24), tgt(S.alu, S.alu.y0 + .3), 9),
  // 3 contrapicado en la cima de Whistler: 104 losas de acrílico blanco
  K(5.8, at(S.acr, 3.0, S.acr.y0 + .1, .9), tgt(S.acr, S.acr.y0 + .75), tgt(S.acr, S.acr.y0 + .6), 8),
  K(7.9, at(S.acr, 4.8, S.acr.y0 + 1.3, .6), tgt(S.acr, S.acr.y0 + 1.2), tgt(S.acr, S.acr.y0 + .9), 7),
  // 4 tres cuartos sobre el valle: 44 losas de nogal, el cable y el disco rojo
  K(8.8, at(S.wal, 2.9, S.wal.y0 + .95, -1.1), tgt(S.wal, S.wal.y0 + .55), tgt(S.wal, S.wal.y0 + .4), 8),
  K(11.2, at(S.wal, 2.6, S.wal.y0 + .95, -.8), tgt(S.wal, S.wal.y0 + .62), tgt(S.wal, S.wal.y0 + .5), 8),
  // 5 grúa a casi cenital: la base es Whistler y Blackcomb (Whistler abajo, Blackcomb arriba)
  K(14.2, [ctr[0] - DIR.x * 2.6, 9.6, ctr[2] - DIR.z * 2.6], [ctr[0], .3, ctr[2]], [ctr[0], .5, ctr[2]], 3),
  K(DUR, [ctr[0] - DIR.x * 2.7, 10.0, ctr[2] - DIR.z * 2.7], [ctr[0], .3, ctr[2]], [ctr[0], .5, ctr[2]], 3),
];
const CAMK_INSERT = [
  K(0.0, at(S.alu, 1.6, S.alu.y0 + .42, .75), tgt(S.alu, S.alu.y0 + .14), tgt(S.alu, S.alu.y0 + .15), 10),
  K(2.6, at(S.alu, 2.4, S.alu.y0 + .66, .35), tgt(S.alu, S.alu.y0 + .26), tgt(S.alu, S.alu.y0 + .3), 9),
  K(3.25, at(S.acr, 3.0, S.acr.y0 + .15, .9), tgt(S.acr, S.acr.y0 + .75), tgt(S.acr, S.acr.y0 + .6), 8),
  K(5.2, at(S.acr, 4.8, S.acr.y0 + 1.3, .6), tgt(S.acr, S.acr.y0 + 1.2), tgt(S.acr, S.acr.y0 + .9), 7),
  K(5.9, at(S.wal, 2.9, S.wal.y0 + .95, -1.1), tgt(S.wal, S.wal.y0 + .55), tgt(S.wal, S.wal.y0 + .4), 8),
  K(8.7, at(S.wal, 2.55, S.wal.y0 + .95, -.75), tgt(S.wal, S.wal.y0 + .62), tgt(S.wal, S.wal.y0 + .5), 8),
];
if (MODE === 'insert') CAMK.splice(0, CAMK.length, ...CAMK_INSERT);
const CAM = track(CAMK);
const fwd = new THREE.Vector3();
function setCamera(t) {
  const c = CAM(t);
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  camera.getWorldDirection(fwd);
  post.dof.focus = Math.max(.1, new THREE.Vector3(c[6], c[7], c[8]).sub(camera.position).dot(fwd)); post.dof.aper = c[9]; post.dof.maxCoc = 14;
}
const proj = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
const topOf = (s, t) => new THREE.Vector3(s.x, s.y0 + landed(s, t) * TH, s.z);

// ———— capa 2D ————
const ov = document.getElementById('ov'), g = ov.getContext('2d');
let TXT = [], REPORT = true;
function text(id, s, x, y, font, color, a = 1, align = 'left') {
  if (a <= .01) return 0;
  g.globalAlpha = a; g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y);
  const w = g.measureText(s).width, sz = parseFloat(font.split(' ')[1]);
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  if (REPORT && a > .5) TXT.push({ id, text: s, x0, y0: y - sz, x1: x0 + w, y1: y + sz * .25 });
  g.globalAlpha = 1; return w;
}
const width = (s, font) => { g.font = font; return g.measureText(s).width; };
function line(pts, a, color = INK, w = 2.4) { if (a <= .01) return; g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.globalAlpha = 1; }
function dot(x, y, a, color = INK, r = 6) { if (a <= .01) return; g.globalAlpha = a; g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); g.globalAlpha = 1; }
function plate(x, y, w, h, a) { if (a <= .01) return; g.globalAlpha = a * .84; g.fillStyle = '#efebe4'; g.beginPath(); g.roundRect(x, y, w, h, 8); g.fill(); g.globalAlpha = 1; }
function swatch(x, y, kind, a) { if (a <= .01) return; g.globalAlpha = a; g.fillStyle = { alu: '#a9adb2', acr: '#f4f7f9', wal: '#7a5a43' }[kind]; g.strokeStyle = INK; g.lineWidth = 2; g.fillRect(x, y - 26, 44, 26); g.strokeRect(x + 1, y - 25, 42, 24); g.globalAlpha = 1; }

// lectura: número grande arriba a la izquierda, línea guía hasta la cima de la pila, regla en una ficha debajo
const FV = '200 190px Inter', FU = '500 52px JBMono', FT = '400 36px Noto', FR = '500 40px JBMono';
function readout(id, s, t, a, val, unit, cap, rule, y = 430) {
  if (a <= .01) return;
  const x = 84, k = eo(a);
  const wv = width(val, FV), wu = width(unit, FU), wc = width(cap, FT), wr = width(rule, FR);
  plate(x - 28, y - 196, Math.max(wv + 16 + wu, wc, wr + 70) + 56, 330, a);
  text(id + 'v', val, x, y, FV, INK, a);
  text(id + 'u', unit, x + wv + 14, y - 8, FU, INK2, a);
  text(id + 'c', cap, x, y + 54, FT, INK2, a);
  swatch(x, y + 112, s.kind, a); text(id + 'r', rule, x + 62, y + 110, FR, INK, a);
  const [sx, sy] = proj(topOf(s, t)); const lx = x + wv + 16 + wu + 22, ly = y - 60;
  if (sy > y + 160 || sx > lx + 40) { dot(sx, sy, a); line([[sx, sy], [lerp(sx, lx, k), lerp(sy, ly, k)]], a * .85); }
}

let CUES = null;
try { const r = await fetch('out/cues.json'); if (r.ok) CUES = await r.json(); } catch (e) {}
if (!CUES) CUES = VO.map(v => ({ id: v.id, t0: v.t, t1: v.t + 2.2, text: v.text }));
const FS = '500 46px Noto', SUB_X = 96, SUB_Y = 1460, SUB_SAFE = 900;
function wrap(txt) {
  if (width(txt, FS) <= SUB_SAFE) return [txt];
  const w = txt.split(' '); let best = null;
  for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(' '), w.slice(i).join(' ')], m = Math.max(...l.map(x => width(x, FS))); if (!best || m < best[0]) best = [m, l]; }
  return best[1];
}
function subtitles(t) {
  for (const c of CUES) {
    const t1 = Math.max(c.t1 + .5, c.t0 + 1.6), a = seg(t, c.t0 - .08, c.t0 + .1) * (1 - seg(t, t1 - .12, t1));
    if (a <= .01) continue;
    const L = wrap(c.text), w = Math.max(...L.map(x => width(x, FS))), y0 = SUB_Y - (L.length - 1) * 60;
    g.globalAlpha = a * .8; const gr = g.createLinearGradient(SUB_X - 40, 0, SUB_X + w + 120, 0);
    gr.addColorStop(0, 'rgba(236,232,224,.94)'); gr.addColorStop(.8, 'rgba(236,232,224,.78)'); gr.addColorStop(1, 'rgba(236,232,224,0)');
    g.fillStyle = gr; g.fillRect(SUB_X - 40, y0 - 62, w + 160, 92 + (L.length - 1) * 60); g.globalAlpha = 1;
    line([[SUB_X - 18, y0 - 48], [SUB_X - 18, SUB_Y + 14]], a, INK, 2);
    const sv = REPORT; REPORT = false; L.forEach((x, i) => text('sub', x, SUB_X, y0 + i * 60, FS, INK, a)); REPORT = sv;
  }
}
window.SUBCHECK = { safe: SUB_SAFE, cues: CUES.map(c => ({ id: c.id, lines: wrap(c.text).length, ok: wrap(c.text).every(x => width(x, FS) <= SUB_SAFE) })) };

function overlay(t) {
  g.clearRect(0, 0, W, H); TXT = [];
  if (MODE !== 'insert') { const a = seg(t, .25, .6) * (1 - seg(t, 2.3, 2.6)), r = 18 * (1 - eo(a));
    text('t1', LABELS.t1, 84, 300 + r, '600 120px Inter', INK, a);
    line([[86, 340], [86 + 520 * eo(seg(t, .5, 1.0)), 340]], a, ACC, 3);
    text('t2', LABELS.t2, 86, 400, '500 40px JBMono', INK2, a); }
  // 1 · hectáreas: el número cuenta las losas (×100) y se asienta en el valor exacto
  { const a = MODE === 'insert' ? seg(t, .45, .75) * (1 - seg(t, 2.7, 3.0)) : seg(t, 2.75, 3.05) * (1 - seg(t, 5.1, 5.4));
    const n = landed(S.alu, t), v = n >= S.alu.n ? LABELS.aluV : String(n * 100).replace(/\B(?=(\d{3})+$)/g, '.');
    readout('alu', S.alu, t, a, v, LABELS.aluU, LABELS.aluT, LABELS.aluR); }
  // 2 · nieve
  { const a = (MODE === 'insert' ? seg(t, 3.1, 3.4) * (1 - seg(t, 5.15, 5.45)) : seg(t, 5.65, 5.95) * (1 - seg(t, 8.0, 8.3))), n = landed(S.acr, t);
    const v = n >= S.acr.n ? LABELS.acrV : (n / 10).toFixed(1).replace('.', ',');
    readout('acr', S.acr, t, a, v, LABELS.acrU, LABELS.acrT, LABELS.acrR); }
  // 3 · Peak 2 Peak: cuenta en metros y se fija en 436 cuando cae el disco
  { const a = (MODE === 'insert' ? seg(t, 5.7, 6.0) : seg(t, 8.45, 8.75) * (1 - seg(t, T.crane - .2, T.crane + .1))), n = landed(S.wal, t);
    const v = t >= T.puck ? LABELS.walV : String(n * 10);
    readout('wal', S.wal, t, a, v, LABELS.walU, LABELS.walT, LABELS.walR); }
  if (MODE !== 'insert') // 4 · cierre: nombres de las montañas sobre el relieve, pregunta, marca y fuente
  { const a = seg(t, T.crane + 1.2, T.crane + 1.7);
    for (const [k, lab] of [['acr', LABELS.pW], ['alu', LABELS.pB]]) {
      const s = S[k], [x, y] = proj(new THREE.Vector3(s.x, s.y0, s.z));
      text('p' + k, lab, x + 70, y + 12, '500 34px JBMono', INK, a);
      line([[x + 22, y], [x + 60, y]], a, INK, 2);
    }
    const b = seg(t, T.ask - .05, T.ask + .3), r = 16 * (1 - eo(b));
    plate(56, 168, 760, 250, b);
    text('ask', LABELS.ask, 84, 300 + r, '600 120px Inter', INK, b);
    line([[86, 340], [86 + 460 * eo(seg(t, T.ask + .2, T.ask + .7)), 340]], b, ACC, 3);
    text('brand', LABELS.brand, 86, 396, '500 38px JBMono', INK2, seg(t, T.ask + .4, T.ask + .8));
    text('src', LABELS.source, 86, 452, '400 22px JBMono', INK2, a); }
  if (MODE !== 'insert') subtitles(t);
  else { const sa = seg(t, .6, 1.0); text('src', 'Datos: Whistler Blackcomb / Tourism Whistler', 86, 610, '400 22px JBMono', INK2, sa); text('src2', 'Relieve: AWS Terrain Tiles', 86, 640, '400 22px JBMono', INK2, sa); }
}

window.DUR = DUR;
window.render = t => { set.update(t); setCamera(t); post.composer.render(); overlay(t); };
window.TEXTS = t => { window.render(t); return TXT; };
window.EV = [...EVENTS,
  { t: T.suck, type: 'suck', d: T.puck - T.suck }, { t: T.puck, type: 'puck' },
  { t: 2.4, type: 'whoosh', d: .9, v: .4 }, { t: 5.0, type: 'whoosh', d: 1.0, v: .6 }, { t: 7.95, type: 'whoosh', d: 1.0, v: .6 },
  { t: T.crane, type: 'whoosh', d: 2.8, v: .7 }, { t: T.ask, type: 'end' },
].sort((a, b) => a.t - b.t);
window.render(0);
window.READY = true;
