// Objetos físicos: bloque tallado con el relieve real de Whistler y Blackcomb (AWS Terrain Tiles), tres pilas de losas
// (aluminio = hectáreas, acrílico blanco = nieve, nogal = altura del Peak 2 Peak) y el disco rojo que cae al final.
// Cada losa es función pura del tiempo: cualquier fotograma se puede dibujar por separado.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { clamp, seg, eo, hash } from '/core/lib.js';
import { T } from './timeline.js';
const A = '/@film/assets/';

export const BASE = 3.0, BLOCK = .14, RZ = .5;          // lado del bloque, grosor, escala vertical del relieve
export const TH = .016, SW = .30, SD = .26, PR = .19;   // losa: grosor, ancho, fondo; radio del pedestal
export const META = await (await fetch(A + 'meta.json')).json();

// alturas del relieve leídas del PNG de 16 bits no: del de 8 bits basta para colocar objetos; la malla usa el de 16 en el shader
const img = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = A + 'relief.png'; });
const HC = document.createElement('canvas'); HC.width = HC.height = 512; const hx = HC.getContext('2d'); hx.drawImage(img, 0, 0);
const HD = hx.getImageData(0, 0, 512, 512).data;
export function hAt(x, z) {   // altura del terreno (mundo) en x,z, interpolada
  const u = clamp((x / BASE + .5)) * 511, v = clamp((z / BASE + .5)) * 511, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
  const g = (a, b) => HD[(Math.min(511, b) * 512 + Math.min(511, a)) * 4] / 255;
  const h = (g(i, j) * (1 - fu) + g(i + 1, j) * fu) * (1 - fv) + (g(i, j + 1) * (1 - fu) + g(i + 1, j + 1) * fu) * fv;
  return BLOCK + h * RZ;
}
function topUnder(x, z, r) { let m = 0; for (let a = 0; a < 24; a++) for (const rr of [0, r * .5, r]) m = Math.max(m, hAt(x + rr * Math.cos(a / 24 * 6.283), z + rr * Math.sin(a / 24 * 6.283))); return m; }

// —— las tres pilas ——
const mk = (key, kind, n, x, z) => { const y0 = topUnder(x, z, PR) + .012; return { key, kind, n, x, z, y0, top: y0 + n * TH }; };
const P = META;
export const STACKS = {
  alu: mk('alu', 'alu', 33, P.blackcomb.xz[0], P.blackcomb.xz[1]),
  acr: mk('acr', 'acr', 104, P.whistler.xz[0], P.whistler.xz[1]),
  wal: mk('wal', 'wal', 44, P.valle.xz[0], P.valle.xz[1]),
};
// dirección Whistler → Blackcomb (en planta): las tomas miran a lo largo de ella
export const DIR = (() => { const d = new THREE.Vector2(STACKS.alu.x - STACKS.acr.x, STACKS.alu.z - STACKS.acr.z).normalize(); return { x: d.x, z: d.y }; })();
export const PUCK = { r: .17, h: .055 };
export const CABLE_Y = STACKS.wal.top + PUCK.h + .012;

// —— calendario de losas ——
export const SLABS = [], EVENTS = [];
function schedule(s, t0, t1, from = 0) {
  const n = s.n - from, L = t1 - t0;
  EVENTS.push({ t: +t0.toFixed(3), type: 'riffle', mat: s.kind, d: +L.toFixed(3), n });
  for (let k = from; k < s.n; k++) {
    const land = t0 + L * Math.pow((k - from + 1) / n, .85);
    add(s, k, land - .11, land);
  }
}
function add(s, k, t0, land) {
  const brass = (k + 1) % 10 === 0;
  if (brass) EVENTS.push({ t: +land.toFixed(3), type: 'brass', mat: s.kind, h: (k + 1) / 10 });
  SLABS.push({ s, k, brass, t0, land, jt: (hash(k * 3.1 + s.n) - .5) * .006, jr: (hash(k * 7.7 + s.n) - .5) * .006,
    ja: (hash(k * 1.9 + s.n * 2) - .5) * .03, shade: .9 + hash(k * 5.3 + s.n) * .14 });
}
add(STACKS.alu, 0, T.first, T.firstLand); EVENTS.push({ t: T.firstLand, type: 'first' });
schedule(STACKS.alu, T.alu[0], T.alu[1], 1);
schedule(STACKS.acr, T.acr[0], T.acr[1]);
schedule(STACKS.wal, T.wal[0], T.wal[1]);
export function landed(s, t) { let c = 0; for (const sl of SLABS) if (sl.s === s && sl.land <= t) c++; return c; }

export async function buildSet(scene) {
  const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr');
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = hdr; scene.environmentIntensity = .8; scene.environmentRotation = new THREE.Euler(0, 1.2, 0);
  // luz principal cálida y baja (sombras largas) + contraluces fríos
  const key = new THREE.DirectionalLight('#fff1dc', 3.0);
  key.position.set(-5.5, 4.2, 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2.8, right: 2.8, top: 2.8, bottom: -2.8, near: .5, far: 18 });
  key.shadow.bias = -.0002; key.shadow.normalBias = .01; key.shadow.radius = 3;
  const rim = new THREE.DirectionalLight('#b9d2ff', 2.0); rim.position.set(5, 3, -5);
  const rim2 = new THREE.DirectionalLight('#c6dbff', 1.0); rim2.position.set(4, 2.5, 5.5);
  const topL = new THREE.DirectionalLight('#eef2f8', .5); topL.position.set(1, 8, 2);
  scene.add(key, key.target, rim, rim2, topL);

  const TL = new THREE.TextureLoader();
  const tex = async (u, srgb, rep = 1) => { const t = await TL.loadAsync(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(rep, rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [wD, wN, wR] = await Promise.all([tex('/core/assets/polyhaven/walnut_diff.jpg', true, 1.4), tex('/core/assets/polyhaven/walnut_nor.jpg', false, 1.4), tex('/core/assets/polyhaven/walnut_rough.jpg', false, 1.4)]);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#bfb8ad', roughness: .94 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // bloque: costados de nogal + superficie tallada (madera clara de fresno) con el relieve real
  const walnut = new THREE.MeshStandardMaterial({ map: wD, normalMap: wN, roughnessMap: wR, roughness: 1, color: '#a88d78', normalScale: new THREE.Vector2(.6, .6) });
  const block = new THREE.Mesh(new THREE.BoxGeometry(BASE, BLOCK, BASE), walnut); block.position.y = BLOCK / 2; block.castShadow = block.receiveShadow = true; scene.add(block);
  const g = new THREE.PlaneGeometry(BASE, BASE, 255, 255); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, hAt(pos.getX(i), pos.getZ(i)));
  g.computeVertexNormals();
  const ash = new THREE.MeshStandardMaterial({ normalMap: wN, roughness: .82, color: '#e3d5bf', normalScale: new THREE.Vector2(.25, .25) });
  const relief = new THREE.Mesh(g, ash); relief.castShadow = relief.receiveShadow = true; scene.add(relief);
  const ct = await tex(A + 'contours.png', false); ct.repeat.set(1, 1); ct.wrapS = ct.wrapT = THREE.ClampToEdgeWrapping;
  const inlay = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#6b4f36', alphaMap: ct, transparent: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
  inlay.receiveShadow = true; scene.add(inlay);

  // pedestales de latón bajo cada pila (enterrados en el relieve, cara superior plana)
  const brassM = new THREE.MeshStandardMaterial({ color: '#d2b07a', metalness: 1, roughness: .3 });
  for (const s of Object.values(STACKS)) {
    const hgt = s.y0 - BLOCK + .02, c = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, hgt, 64), brassM);
    c.position.set(s.x, s.y0 - hgt / 2, s.z); c.castShadow = c.receiveShadow = true; scene.add(c);
  }

  // losas
  const geo = new THREE.BoxGeometry(SW, TH * .985, SD);
  const alu = new THREE.MeshStandardMaterial({ color: '#c8ccd1', metalness: 1, roughness: .27 });
  const acr = new THREE.MeshPhysicalMaterial({ color: '#f3f7fa', roughness: .3, metalness: 0, clearcoat: 1, clearcoatRoughness: .08,
    transmission: .55, thickness: .4, ior: 1.49, attenuationColor: new THREE.Color('#cfe3ee'), attenuationDistance: .6, specularIntensity: 1 });
  const wal = new THREE.MeshStandardMaterial({ map: wD, normalMap: wN, roughnessMap: wR, roughness: .9, color: '#9b7c63' });
  const groups = { alu: [], acr: [], wal: [], brass: [] };
  for (const sl of SLABS) { const k = sl.brass ? 'brass' : sl.s.kind; sl.g = k; sl.idx = groups[k].length; groups[k].push(sl); }
  const meshes = {};
  for (const [k, m] of [['alu', alu], ['acr', acr], ['wal', wal], ['brass', brassM]]) {
    const im = new THREE.InstancedMesh(geo, m, groups[k].length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
    for (const sl of groups[k]) { const v = k === 'acr' ? .98 + (sl.shade - .97) * .2 : sl.shade; im.setColorAt(sl.idx, new THREE.Color(v, v, v)); }
    im.instanceColor.needsUpdate = true; scene.add(im); meshes[k] = im;
  }

  // Peak 2 Peak: dos postes en las laderas y el cable a la altura de la pila de nogal
  const W_ = STACKS.acr, B_ = STACKS.alu, cab = new THREE.MeshStandardMaterial({ color: '#2b2b2e', metalness: .6, roughness: .4 });
  const pt = f => new THREE.Vector3(W_.x + (B_.x - W_.x) * f, CABLE_Y, W_.z + (B_.z - W_.z) * f);
  const pa = pt(.24), pb = pt(.8);
  for (const p of [pa, pb]) { const h0 = hAt(p.x, p.z), post = new THREE.Mesh(new THREE.CylinderGeometry(.012, .016, CABLE_Y - h0 + .02, 12), brassM); post.position.set(p.x, (CABLE_Y + h0) / 2, p.z); post.castShadow = true; scene.add(post); }
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, pa.distanceTo(pb), 8), cab);
  cable.position.copy(pa.clone().add(pb).multiplyScalar(.5)); cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pb.clone().sub(pa).normalize());
  cable.castShadow = true; scene.add(cable);
  const glowM = new THREE.MeshBasicMaterial({ color: '#ff5a36', transparent: true, opacity: 0 });
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, pa.distanceTo(pb), 8), glowM); glow.position.copy(cable.position); glow.quaternion.copy(cable.quaternion); scene.add(glow);

  // el disco rojo (la cabina), con "436 M" grabado
  const pc = document.createElement('canvas'); pc.width = pc.height = 512; const p2 = pc.getContext('2d');
  p2.fillStyle = '#fff'; p2.fillRect(0, 0, 512, 512); p2.strokeStyle = p2.fillStyle = '#5a140a';
  p2.lineWidth = 4; p2.beginPath(); p2.arc(256, 256, 236, 0, 6.283); p2.stroke();
  p2.textAlign = 'center'; p2.font = '300 150px Inter'; p2.fillText('436', 256, 290); p2.font = '500 44px JBMono'; p2.fillText('M', 256, 360);
  const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace;
  const red = new THREE.MeshStandardMaterial({ color: '#c3311d', metalness: .2, roughness: .35 });
  const redTop = new THREE.MeshStandardMaterial({ color: '#d23a24', map: ptex, metalness: .2, roughness: .35 });
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(PUCK.r, PUCK.r, PUCK.h, 96), [red, redTop, red]); puck.castShadow = puck.receiveShadow = true; scene.add(puck);

  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Vector3();
  const yaw0 = Math.atan2(DIR.x, DIR.z);
  function pose(sl, t) {
    const { s, k } = sl;
    if (t < sl.t0) return M4.compose(V.set(0, -5, 0), Q.identity(), ZERO);
    const u = seg(t, sl.t0, sl.land), drop = k === 0 && s.kind === 'alu' ? .35 : .12;
    const y = s.y0 + TH * (k + .5) + drop * (1 - eo(u));
    V.set(s.x + sl.jt, y, s.z + sl.jr); Q.setFromEuler(E.set(0, yaw0 + sl.ja, 0)); return M4.compose(V, Q, ONE);
  }
  function update(t) {
    for (const sl of SLABS) meshes[sl.g].setMatrixAt(sl.idx, pose(sl, t));
    for (const k in meshes) meshes[k].instanceMatrix.needsUpdate = true;
    const s = STACKS.wal, t0 = T.puck - .42, u = seg(t, t0, T.puck);
    puck.visible = t > t0;
    let y = s.top + PUCK.h / 2 + 1.6 * (1 - u * u);
    if (t > T.puck) { const b = t - T.puck; y += .01 * Math.exp(-b * 9) * Math.abs(Math.sin(b * 26)); }
    puck.position.set(s.x, y, s.z); puck.rotation.set(0, yaw0 + Math.PI + (1 - eo(u)) * .8, 0);
    glowM.opacity = .85 * seg(t, T.puck, T.puck + .35) * (1 - .4 * seg(t, T.puck + 1.2, T.puck + 2.5));
  }
  return { update };
}
