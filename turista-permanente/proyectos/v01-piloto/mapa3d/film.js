// v01 · mapa 3D (map-explainer): relieve real de Whistler, sol bajo horneado, una sola capa que brilla (ámbar).
// Tramo A 0–4,6 s: bajada al pueblo. Tramo E 4,6–17,8 s: las dos montañas, la nieve baja, el Peak 2 Peak y la cabina.
import * as THREE from 'three';
import { clamp, seg, eo, lerp, track } from '/core/lib.js';

const DUR = 17.8, AE = 4.6;                       // corte entre tramos
const W = 1080, H = 1920, VW = innerWidth, VH = innerHeight;
const meta = await (await fetch('assets/meta.json')).json();
const MW = meta._.w, MH = meta._.h;
const EL = new Float32Array(await (await fetch('assets/elev.bin')).arrayBuffer());
await Promise.all(['600 64px BC', '500 34px BC', '600 150px BC'].map(f => document.fonts.load(f.replace('BC', '"Barlow Condensed"'))));

// ———— mundo: x este, z sur, y arriba; relieve ×1,5 ————
const SX = 6.0, SZ = 6.0, KY = 1.3 / 4185;
const X = u => (u - .5) * SX, Z = v => (v - .5) * SZ, Y = m => (m - 600) * KY;
function elev(u, v) {                              // bilineal sobre la malla de 896×1024
  const x = clamp(u, 0, 1) * (MW - 1), y = clamp(v, 0, 1) * (MH - 1), i = Math.floor(x), j = Math.floor(y);
  const i1 = Math.min(i + 1, MW - 1), j1 = Math.min(j + 1, MH - 1), fx = x - i, fy = y - j;
  const a = EL[j * MW + i], b = EL[j * MW + i1], c = EL[j1 * MW + i], d = EL[j1 * MW + i1];
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}
const P = (k, dm = 0) => { const [u, v] = meta[k]; return new THREE.Vector3(X(u), Y(elev(u, v) + dm), Z(v)); };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(VW, VH);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, VW / VH, .01, 40);

// cielo: degradado frío arriba → bruma cálida en el horizonte
const HZ = '#e2e0da';
{ const c = document.createElement('canvas'); c.width = 4; c.height = 512; const q = c.getContext('2d');
  const gr = q.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#7d96b3'); gr.addColorStop(.55, '#c2ccd6'); gr.addColorStop(1, HZ);
  q.fillStyle = gr; q.fillRect(0, 0, 4, 512); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; scene.background = tx; }

// relieve: malla cada 3 px; texturas horneadas (verano / invierno); la nieve baja con la cota
const STEP = 4, GW = Math.floor((MW - 1) / STEP) + 1, GH = Math.floor((MH - 1) / STEP) + 1;
const pos = new Float32Array(GW * GH * 3), uv = new Float32Array(GW * GH * 2), ee = new Float32Array(GW * GH);
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const k = j * GW + i, u = i * STEP / (MW - 1), v = j * STEP / (MH - 1), e = EL[j * STEP * MW + i * STEP];
  pos.set([X(u), Y(e), Z(v)], k * 3); uv.set([u, 1 - v], k * 2); ee[k] = e;
}
const idx = [];
for (let j = 0; j < GH - 1; j++) for (let i = 0; i < GW - 1; i++) { const a = j * GW + i, b = a + 1, c = a + GW, d = c + 1; idx.push(a, c, b, b, c, d); }
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
geo.setAttribute('elev', new THREE.BufferAttribute(ee, 1)); geo.setIndex(idx);
const ld = new THREE.TextureLoader();
const [tS, tW] = await Promise.all(['assets/summer.jpg', 'assets/winter.jpg'].map(f => ld.loadAsync(f)));
for (const t of [tS, tW]) { t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
const U = { sum: { value: tS }, win: { value: tW }, snowLine: { value: 300 }, fogC: { value: new THREE.Color(HZ) }, fogN: { value: 2.6 }, fogF: { value: 7.5 } };
U.fogC.value.convertSRGBToLinear(); U.fogC.value.convertLinearToSRGB();
const mat = new THREE.ShaderMaterial({ uniforms: U,
  vertexShader: `attribute float elev; varying vec2 vUv; varying float vE, vD;
    void main(){ vUv=uv; vE=elev; vec4 mv=modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D sum, win; uniform float snowLine, fogN, fogF; uniform vec3 fogC;
    varying vec2 vUv; varying float vE, vD;
    void main(){ vec3 s=texture2D(sum,vUv).rgb, w=texture2D(win,vUv).rgb;
      float k=smoothstep(snowLine-220., snowLine+60., vE);
      vec3 c=mix(s,w,k);
      float f=smoothstep(fogN,fogF,vD); float l=dot(c,vec3(.3,.59,.11));
      c=mix(c, mix(vec3(l),fogC,.5), f*.35); c=mix(c,fogC,f*f);
      gl_FragColor=vec4(c,1.); }` });
scene.add(new THREE.Mesh(geo, mat));

// ———— cable Peak 2 Peak: trazado real de OSM (Roundhouse → Rendezvous), flecha esquemática ————
const C0 = meta.roundhouse, C1 = meta.rendezvous, E0 = meta.cable.e0, E1 = meta.cable.e1, SAG = 70;
const cab = s => new THREE.Vector3(X(lerp(C0[0], C1[0], s)), Y(lerp(E0, E1, s) - SAG * 4 * s * (1 - s)), Z(lerp(C0[1], C1[1], s)));
const DIR = cab(1).sub(cab(0)).setY(0).normalize(), SIDE = new THREE.Vector3(-DIR.z, 0, DIR.x);   // SIDE apunta al noroeste

// ———— cámara ————
const V = P('pueblo'), WP = P('whistler'), BP = P('blackcomb'), MID = cab(.55);
const K = (t, c, l) => [t, [...c, ...l]];
const camA = track([
  K(0.0, [V.x + .3, 2.9, V.z - 1.95], [V.x + .02, .0, V.z + .3]),
  K(2.3, [V.x + .15, 1.75, V.z - 1.6], [V.x + .01, .02, V.z + .2]),
  K(AE, [V.x - .05, 1.05, V.z - 1.3], [V.x, .03, V.z + .05]),
]);
const MIDc = cab(.5), CEN = [(WP.x + BP.x) / 2, .35, (WP.z + BP.z) / 2];
const side = (s, d, up, back = 0) => { const p = cab(s); return [p.x + SIDE.x * d - DIR.x * back, p.y + up, p.z + SIDE.z * d - DIR.z * back]; };
const at = (s, dy = 0) => { const p = cab(s); return [p.x, p.y + dy, p.z]; };
// cabina: cruza entre 13,35 y 17,4 (11 minutos reales, comprimidos)
const T_CAB0 = 13.35, T_CAB1 = 17.4, cabS = t => .04 + .92 * ((x => x * x * (3 - 2 * x))(seg(t, T_CAB0, T_CAB1)));
const WB = new THREE.Vector3(BP.x - WP.x, 0, BP.z - WP.z).normalize();
const camE = track([
  K(AE, [WP.x - WB.x * 1.75 - .1, 2.1, WP.z - WB.z * 1.75 + .55], [WP.x + WB.x * .7, .62, WP.z + WB.z * .7]),   // 11: Whistler delante, Blackcomb detrás
  K(7.3, [WP.x - WB.x * 1.55, 2.0, WP.z - WB.z * 1.55 + .65], [WP.x + WB.x * .7, .62, WP.z + WB.z * .7]),
  K(9.9, [MIDc.x - .15, MIDc.y + 2.0, MIDc.z + 2.05], [MIDc.x, MIDc.y - .12, MIDc.z]),            // 12→13: desde el sur, el cable en diagonal sobre el valle
  K(12.4, [MIDc.x - .1, MIDc.y + 1.8, MIDc.z + 1.85], [MIDc.x, MIDc.y - .12, MIDc.z]),
  K(T_CAB0, [MIDc.x - .1, MIDc.y + 1.7, MIDc.z + 1.75], [MIDc.x, MIDc.y - .1, MIDc.z]),            // 14: se acerca siguiendo a la cabina
  K(DUR, [cab(.8).x - .05, cab(.8).y + 1.0, cab(.8).z + 1.05], [cab(.8).x, cab(.8).y - .06, cab(.8).z]),
]);
function setCamera(t) {
  const k = (t < AE ? camA : camE)(t);
  camera.position.set(k[0], k[1], k[2]); camera.lookAt(k[3], k[4], k[5]); camera.updateMatrixWorld();
}

// ———— capa 2D ————
const g = document.getElementById('ov').getContext('2d');
const AMB = '#FFA63D', CORE = '#FFC36B', WARM = '#F4E6CF', INK = '#1d1a16';
const proj = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
const font = (w, s) => `${w} ${s}px "Barlow Condensed"`;
function band(y, h, a) { if (a <= .01) return; const gr = g.createLinearGradient(0, y - h, 0, y + h); gr.addColorStop(0, 'rgba(18,16,14,0)'); gr.addColorStop(.5, `rgba(18,16,14,${.42 * a})`); gr.addColorStop(1, 'rgba(18,16,14,0)'); g.fillStyle = gr; g.fillRect(0, y - h, W, 2 * h); }
function label(txt, x, y, size, a, { w = 600, col = WARM, sp = 3, align = 'left' } = {}) {
  if (a <= .01) return; g.save(); g.globalAlpha = a; g.font = font(w, size); g.letterSpacing = sp + 'px'; g.textAlign = align;
  g.shadowColor = 'rgba(20,16,10,.75)'; g.shadowBlur = 14; g.fillStyle = col; g.fillText(txt, x, y); g.restore();
}
function leader(x0, y0, x1, y1, a, col = WARM) {
  if (a <= .01) return; g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 2.5; g.shadowColor = 'rgba(20,16,10,.6)'; g.shadowBlur = 8;
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.beginPath(); g.arc(x0, y0, 6, 0, 7); g.fillStyle = col; g.fill(); g.restore();
}
function peak(name, v, t, a, dx = 0, dy = -150) {             // nombre sobre la cumbre con guía vertical
  const [x, y] = proj(v); const r = eo(a);
  leader(x, y, x + dx, y + dy * r, a); label(name, x + dx - 4, y + dy * r - 16, 62, a, { align: dx < 0 ? 'right' : 'left' });
}
function glowPath(pts, a, wid) {                              // la única capa que brilla
  if (pts.length < 2 || a <= .01) return;
  g.save(); g.globalAlpha = a; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  for (const [w, c, al, bl] of [[wid * 5, AMB, .18, 30], [wid * 2.2, AMB, .55, 14], [wid, CORE, 1, 4]]) {
    g.strokeStyle = c; g.globalAlpha = a * al; g.lineWidth = w; g.shadowColor = AMB; g.shadowBlur = bl;
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
  }
  g.restore();
}
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function snow(t, dens) {                                      // copos deterministas: posición = función de t
  if (dens <= .01) return; const N = Math.round(260 * dens);
  g.save(); g.fillStyle = '#fbfcff';
  for (let i = 0; i < N; i++) {
    const z = .35 + .65 * rnd(i + 7), sp = 120 + 260 * z, x = (rnd(i) * W * 1.2 - W * .1 + Math.sin(t * (.6 + rnd(i + 3)) + i) * 26 * z + t * 40 * z) % (W * 1.1);
    const y = (rnd(i + 11) * H + t * sp) % (H + 40) - 20, r = 1.6 + 4.2 * z * z;
    g.globalAlpha = Math.min(1, dens * 1.4) * (.35 + .55 * z); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  g.restore();
}
function vignette() {
  const gr = g.createRadialGradient(W / 2, H * .48, H * .28, W / 2, H * .5, H * .72);
  gr.addColorStop(0, 'rgba(20,14,8,0)'); gr.addColorStop(1, 'rgba(20,14,8,.42)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
const SRC = 'Relieve ×1,3 · Terreno: AWS Terrain Tiles · OSM (ODbL)', SRC2 = 'Imagen: Sentinel-2 cloudless 2016 by EOX (CC BY 4.0)';
function sources(a, extra = '') {
  const o = { w: 500, sp: .5, col: 'rgba(244,230,207,.9)' }; label(SRC + extra, 40, H - 70, 22, a * .8, o); label(SRC2, 40, H - 40, 22, a * .8, o);
}

function overlay(t) {
  g.clearRect(0, 0, W, H); vignette();
  if (t < AE) {
    // A · el pueblo: chincheta ámbar y título
    const a = seg(t, .9, 1.4), [x, y] = proj(V);
    const pulse = (t * 1.1) % 1;
    g.save(); g.globalCompositeOperation = 'lighter';
    g.globalAlpha = a * (1 - pulse) * .8; g.strokeStyle = AMB; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 14 + 60 * eo(pulse), 0, 7); g.stroke();
    g.globalAlpha = a; g.fillStyle = CORE; g.shadowColor = AMB; g.shadowBlur = 24; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.restore();
    const b = seg(t, 1.2, 1.8), r = 24 * (1 - eo(b));
    band(540, 150, b);
    label('WHISTLER', W / 2, 520 + r, 170, b, { align: 'center', sp: 14 });
    label('COLUMBIA BRITÁNICA · CANADÁ', W / 2, 590 + r * .5, 40, seg(t, 1.5, 2.1), { w: 500, align: 'center', sp: 8 });
    sources(seg(t, .6, 1.2) * (1 - seg(t, AE - .25, AE)));
    return;
  }
  // E · 11: las dos montañas
  const aP = seg(t, 5.0, 5.6) * (1 - seg(t, 9.4, 9.9));
  peak('WHISTLER', WP, t, aP, -10, -170); peak('BLACKCOMB', BP, t, seg(t, 5.4, 6.0) * (1 - seg(t, 9.4, 9.9)), 10, -170);
  band(380, 90, seg(t, 5.3, 5.9) * (1 - seg(t, 7.4, 7.8)));
  label('MÁS DE 3.300 HA ESQUIABLES', W / 2, 400, 64, seg(t, 5.3, 5.9) * (1 - seg(t, 7.4, 7.8)), { align: 'center', sp: 6 });
  // 12: nieve
  const dens = seg(t, 7.3, 8.6) * (1 - .55 * seg(t, 10.0, 11.0));
  snow(t, dens);
  band(380, 90, seg(t, 7.8, 8.3) * (1 - seg(t, 9.6, 10.0)));
  label('≈ 10 M DE NIEVE AL AÑO', W / 2, 400, 64, seg(t, 7.8, 8.3) * (1 - seg(t, 9.6, 10.0)), { align: 'center', sp: 6 });
  // 13: el cable se dibuja con cabeza brillante
  const draw = eo(seg(t, 10.1, 11.7)), N = 80, pts = [];
  for (let i = 0; i <= N * draw; i++) { const [x, y] = proj(cab(i / N)); pts.push([x, y]); }
  if (draw > 0 && draw < 1) { const [x, y] = proj(cab(draw)); pts.push([x, y]); }
  glowPath(pts, seg(t, 10.0, 10.2), 5);
  if (draw > 0 && draw < 1) { const h = pts[pts.length - 1]; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#fff3dc'; g.shadowColor = AMB; g.shadowBlur = 30; g.beginPath(); g.arc(h[0], h[1], 9, 0, 7); g.fill(); g.restore(); }
  for (const s of [0, 1]) { const [x, y] = proj(cab(s)); label(s ? 'BLACKCOMB' : 'WHISTLER', x + (s ? 18 : -18), y - 26, 40, seg(t, 10.3 + s * 1.3, 10.8 + s * 1.3) * (1 - seg(t, 13.0, 13.4)), { w: 500, sp: 4, align: s ? 'left' : 'right' }); }
  const aT = seg(t, 11.1, 11.6) * (1 - seg(t, 13.1, 13.5));
  band(390, 120, aT);
  label('PEAK 2 PEAK', W / 2, 360, 96, aT, { align: 'center', sp: 8, col: CORE });
  label('436 M SOBRE EL VALLE', W / 2, 432, 52, seg(t, 11.4, 11.9) * (1 - seg(t, 13.1, 13.5)), { w: 500, align: 'center', sp: 6 });
  // 14: la cabina cruza
  const aC = seg(t, T_CAB0 - .3, T_CAB0);
  if (aC > .01) {
    const s = cabS(t), [x, y] = proj(cab(s)), [x2, y2] = proj(cab(Math.min(1, s + .01))), ang = Math.atan2(y2 - y, x2 - x);
    const sc = clamp(2.2 / camera.position.distanceTo(cab(s)), .8, 2.4);
    g.save(); g.globalAlpha = aC; g.translate(x, y); g.rotate(ang * .15);
    g.strokeStyle = WARM; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 26 * sc); g.stroke();
    g.fillStyle = WARM; g.shadowColor = 'rgba(255,200,140,.8)'; g.shadowBlur = 18;
    g.beginPath(); g.roundRect(-19 * sc, 26 * sc, 38 * sc, 30 * sc, 7 * sc); g.fill();
    g.fillStyle = 'rgba(40,46,56,.85)'; g.shadowBlur = 0; g.fillRect(-14 * sc, 31 * sc, 28 * sc, 11 * sc);
    g.restore();
    label('≈ 11 MIN', x + 40 * sc, y + 78 * sc, 58, seg(t, T_CAB0 + .5, T_CAB0 + 1.0), { sp: 4 });
  }
  sources(seg(t, 5.0, 5.6), ' · Cable: trazado OSM, curva esquemática');
}

window.DUR = DUR;
window.render = t => {
  // nieve: casi sin nieve al empezar E (verano), baja de la cumbre al valle en la línea 12; el tramo A es invierno
  U.snowLine.value = t < AE ? 300 : lerp(2700, 350, eo(seg(t, 7.4, 9.8)));
  setCamera(t); renderer.render(scene, camera); overlay(t);
};
window.EV = [
  { t: 0, type: 'whoosh', d: 2.4, v: .5 }, { t: AE, type: 'whoosh', d: 2.0, v: .5 },
  { t: 7.4, type: 'wind', d: 2.6, v: .5 }, { t: 10.1, type: 'draw', d: 1.6 }, { t: T_CAB0, type: 'gondola', d: 4 },
];
window.render(0);
window.READY = true;
