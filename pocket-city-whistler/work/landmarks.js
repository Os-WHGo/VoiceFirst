/* Whistler Village landmarks around Skiers Plaza.
   Footprints are the OpenStreetMap outlines; storeys, colours and roof forms are read from photographs (see
   work/sources.md), not from measured drawings:
   - Carleton Lodge (w50677441): ochre walls with grey-blue window bays, five storeys over ground-floor restaurants,
     five shallow gables along the plaza front with timber trim, a dark grey metal hipped roof with chimneys, and timber
     pergolas with diagonal braces over the plaza patios.
   - Whistler Village Gondola base (w50677442): grey sided ground floor (rentals, tickets, guest relations), a glazed
     upper floor with a railing (Garibaldi Lift Co.), a long low-pitched metal roof with a skylight band, and the
     lift-status tower at the slope end. The haul rope leaves along the mapped line (OSM way 1525851044).
   - Excalibur Gondola lower station (w50677443): a raised white terminal with a dark glazed band and a red stripe,
     like the Blackcomb Gondola terminal; rope along OSM way 1525850290.
   - Pan Pacific Whistler Mountainside (w147438097): cream walls on a stone podium, seven storeys, pale grey hipped roof
     with tall glazed gables and chimneys. */
const CARLETON = 'w50677441', GONDOLA = 'w50677442', PANPAC = 'w147438097', EXCAL = 'w50677443';
const sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]], len2 = v => Math.hypot(v[0], v[1]), unit2 = v => { const l = len2(v) || 1; return [v[0] / l, v[1] / l]; };
const centroid = r => { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; };
const roofCol = c => SEASON.snow ? snowy(c, .85) : c;
function face4(q, col, ink = .5) { const n = vNewell(q); return vis(n) ? shape(q, tone(n, soft(col)), ink) : ''; }
// a vertical strip on the outside of wall a→b (ccw ring): from t0 to t1 along the wall, z0 to z1, pushed out by o
function strip(a, b, t0, t1, z0, z1, col, o = .06, ink = .3) {
  const u = unit2(sub2(b, a)), n = [u[1], -u[0]], L = len2(sub2(b, a));
  const P = (t, z) => [a[0] + u[0] * L * t + n[0] * o, a[1] + u[1] * L * t + n[1] * o, z];
  return face4([P(t0, z0), P(t1, z0), P(t1, z1), P(t0, z1)], col, ink);
}
// a gable on the outside of wall a→b: base from t0 to t1 at z, apex h above
function gable(a, b, t0, t1, z, h, col, trim, o = .08) {
  const u = unit2(sub2(b, a)), n = [u[1], -u[0]], L = len2(sub2(b, a));
  const P = (t, zz) => [a[0] + u[0] * L * t + n[0] * o, a[1] + u[1] * L * t + n[1] * o, zz];
  const tri = [P(t0, z), P(t1, z), P((t0 + t1) / 2, z + h)], nn = vNewell(tri);
  if (!vis(nn)) return '';
  return shape(tri, tone(nn, soft(col)), .45) + edge(tri[0], tri[2], trim, .22) + edge(tri[1], tri[2], trim, .22)
       + edge(P(t0 + .02, z + .05), P(t1 - .02, z + .05), trim, .16);
}
function chimney(x, y, z0, z1, col) {
  const r = rect(x, y, 1.3, 1.3);
  return { d: depthOf([x, y, z1]), svg: r.map((a, i) => { const b = r[(i + 1) % 4]; return face4([[...a, z0], [...b, z0], [...b, z1], [...a, z1]], col, .4); }).join('') + shape(atZ(r, z1), mix(col, '#3d3a44', .3), .3) };
}

/* ---------- Carleton Lodge ---------- */
function carleton() {
  const b = findBuilding(CARLETON); if (!b) return null;
  const ring = ccw(b.ring), c = centroid(ring), G = 4.4, TOP = G + 5 * 2.9;
  const OCHRE = '#d9aa55', BLUE = '#7f97a8', TIMBER = '#7a5233', ROOF = '#4e5359';
  const base = block(ring, 0, G, { facade: 'glass', wall: '#6d5644', glass: ['#8e7a5c', '#a08a62'], frame: '#4a3a2e', floor: G, bay: 3.4 });
  const body = block(ring, G, TOP, { facade: 'apartment', wall: OCHRE, glass: ['#5d7480', '#6a808a'], frame: '#56707e', trim: '#ead2a0', floor: 2.9, bay: 3.3, balcony: true, dark: '#3e4a52' });
  // the plaza front: the curved edges facing south (outward normal pointing to -y)
  const front = ring.map((a, i) => [a, ring[(i + 1) % ring.length]]).filter(([a, bb]) => { const u = unit2(sub2(bb, a)); return len2(sub2(bb, a)) > 5 && -u[0] < -.35; });   // outward normal [u1, -u0] points south
  const roof = () => {
    let s = peak(ring, TOP, [c[0] + 1, c[1] + 2, TOP + 6.2], roofCol(ROOF));
    const ch = [[-30, -18], [-16, -12], [-6, -22], [-34, -30], [-20, -30]].map(([x, y]) => chimney(x, y, TOP + 1.5, TOP + 5.2, '#c89f5c'));
    s += ch.sort((p, q) => p.d - q.d).map(p => p.svg).join('');
    return s;
  };
  const facadeDetail = () => {
    let s = '';
    for (const [a, bb] of front) {
      const L = len2(sub2(bb, a)), n = Math.max(1, Math.round(L / 12));
      for (let k = 0; k < n; k++) {   // grey-blue window bays between ochre piers, a gable over each bay
        const t0 = (k + .2) / n, t1 = (k + .8) / n;
        s += strip(a, bb, t0 + .08 / n, t1 - .08 / n, G + .5, TOP - .6, BLUE, .07, .25);
        s += gable(a, bb, t0 - .12 / n, t1 + .12 / n, TOP, 2.8, OCHRE, TIMBER);
      }
    }
    return s;
  };
  // timber pergolas over the patios, 3.4 m out from the plaza front
  const posts = [], pergFp = [];
  for (const [a, bb] of front) {
    const u = unit2(sub2(bb, a)), n = [u[1], -u[0]], L = len2(sub2(bb, a));
    for (let d = 1.5; d < L - .5; d += 4.6) posts.push([a[0] + u[0] * d + n[0] * 3.4, a[1] + u[1] * d + n[1] * 3.4, a[0] + u[0] * d, a[1] + u[1] * d]);
    pergFp.push([a[0] + n[0] * 3.8, a[1] + n[1] * 3.8], [bb[0] + n[0] * 3.8, bb[1] + n[1] * 3.8]);
  }
  const pergola = () => {
    const parts = [];
    posts.forEach(([x, y, wx, wy], i) => {
      parts.push({ d: depthOf([x, y, 1.5]), svg: stick([x, y, 0], [x, y, 3.7], .16, TIMBER) + stick([x, y, 2.7], [x + (wx - x) * .35, y + (wy - y) * .35, 3.7], .08, TIMBER) });
      parts.push({ d: depthOf([(x + wx) / 2, (y + wy) / 2, 3.8]), svg: stick([x, y, 3.8], [wx, wy, 3.8], .1, TIMBER) });
      const q = posts[i + 1]; if (q && Math.hypot(q[0] - x, q[1] - y) < 7) parts.push({ d: depthOf([(x + q[0]) / 2, (y + q[1]) / 2, 3.8]), svg: stick([x, y, 3.75], [q[0], q[1], 3.75], .13, TIMBER) });
    });
    return parts.sort((p, q) => p.d - q.d).map(p => p.svg).join('');
  };
  const all = [{ fp: ring, z1: TOP + 7.5, svg: null }];
  return [obj(ring, TOP + 7.5, () => base.draw() + body.draw() + facadeDetail() + roof()),
          obj(pergFp.length > 2 ? pergFp : ring, 3.9, pergola)];
}

/* ---------- Whistler Village Gondola base ---------- */
function gondola() {
  const b = findBuilding(GONDOLA); if (!b) return null;
  const ring = ccw(b.ring), G = 4.5, UP = 8.2;
  const lower = block(ring, 0, G, { facade: 'plain', wall: '#959da1', trim: '#c9c2b4', frame: '#4a5157', floor: G, bay: 3.6 });
  const upper = block(ring, G, UP, { facade: 'glass', wall: '#5b666d', glass: ['#7f97a5', '#8ea3ad'], frame: '#3e474d', floor: UP - G, bay: 2.4, top: '#80878c' });
  const ax = unit2([36.2, -40.6]), cc = [-56.5, -84.5];
  const cap = roofOver({ c: cc, ax, L: 40, W: 24 }, UP, { roof: 'gabled', pitch: 13, roofColour: '#7c848a', eaves: 1.2, wall: '#5b666d' });
  // stone piers on the ground floor and the railing of the upper-floor deck, on faces that face the plaza (north-east)
  const detail = () => {
    let s = '';
    ring.forEach((a, i) => {
      const bb = ring[(i + 1) % ring.length], u = unit2(sub2(bb, a)), n = [u[1], -u[0]], L = len2(sub2(bb, a));
      if (L < 4) return;
      for (let d = 0; d <= L; d += Math.max(5, L / Math.round(L / 7))) { const t = d / L; s += strip(a, bb, Math.max(0, t - .45 / L), Math.min(1, t + .45 / L), 0, G, '#b9ad97', .1, .3); }
      if (n[0] + n[1] * -.3 > .3) { const P = (t, z) => [a[0] + u[0] * L * t + n[0] * .9, a[1] + u[1] * L * t + n[1] * .9, z]; if (vis([n[0], n[1], 0])) s += edge(P(0, G + 1.05), P(1, G + 1.05), '#3e474d', .09) + edge(P(0, G + .1), P(1, G + .1), '#3e474d', .06); }
    });
    // the skylight band along the roof (photographs): dark glass panels on the south-east slope
    return s;
  };
  // lift-status tower at the slope end of the front
  const tr = rect(-34.5, -90.5, 2.8, 2.8);
  const tower = () => {
    let s = '';
    tr.forEach((a, i) => { const bb = tr[(i + 1) % 4]; s += face4([[...a, 0], [...bb, 0], [...bb, 12.5], [...a, 12.5]], '#4a5157', .45); s += face4([[...a, 8.6], [...bb, 8.6], [...bb, 12.2], [...a, 12.2]], '#2f3438', .3); });
    return s + shape(atZ(rect(-34.5, -90.5, 3.4, 3.4), 12.5), roofCol('#3e474d'), .4);
  };
  return [obj(ring, 15, () => planOrder([{ fp: ring, z1: UP + 3.5, svg: lower.draw() + upper.draw() + detail() + cap() }, { fp: tr, z1: 12.6, svg: tower() }]))];
}

/* ---------- Excalibur Gondola lower station ---------- */
function excalibur() {
  const b = findBuilding(EXCAL); if (!b) return null;
  const ring = ccw(b.ring);
  const legs = block(ring, 0, 3.2, { facade: 'plain', wall: '#4f565c', floor: 3.2, bay: 2.4, top: '#4f565c' });
  const body = block(ring, 3.2, 7.6, { facade: 'plain', wall: '#eef0ee', floor: 4.4, bay: 30, top: '#d9dcdc' });
  const bands = () => {
    let s = '';
    ring.forEach((a, i) => { const bb = ring[(i + 1) % ring.length]; if (len2(sub2(bb, a)) < .6) return; s += strip(a, bb, 0, 1, 3.95, 4.25, '#c8423a', .05, 0) + strip(a, bb, 0, 1, 5.7, 7.4, '#39424b', .05, .2); });
    return s;
  };
  return obj(ring, 7.8, () => legs.draw() + body.draw() + bands());
}

/* ---------- Pan Pacific Whistler Mountainside ---------- */
function panpac() {
  const b = findBuilding(PANPAC); if (!b) return null;
  const ring = ccw(b.ring), c = centroid(ring), P0 = 3.4, TOP = P0 + 7 * 2.95, CREAM = '#ecdfc1', ROOF = '#adb3b7';
  const pod = block(ring, 0, P0, { facade: 'plain', wall: '#bdb29e', floor: P0, bay: 4 });
  const body = block(ring, P0, TOP, { facade: 'apartment', wall: CREAM, glass: ['#6f7f86', '#7d8b90'], frame: '#8a8070', trim: '#f6efdf', floor: 2.95, bay: 3.1, balcony: 'some', dark: '#5d5a55' });
  const hip = roofOver({ c: b.obb.c, ax: b.obb.ax, L: b.obb.L - 1, W: b.obb.W - 1 }, TOP, { roof: 'hipped', pitch: 30, roofColour: ROOF, roofTex: 'slate', eaves: .5, wall: CREAM });
  const longEdges = ring.map((a, i) => [a, ring[(i + 1) % ring.length]]).filter(([a, bb]) => len2(sub2(bb, a)) > 14);
  const roof = () => {
    let s = hip();
    for (const [a, bb] of longEdges) {   // tall glazed gables rising through the eaves (two storeys of glass under a steep gable)
      const L = len2(sub2(bb, a)), n = Math.max(1, Math.floor(L / 18));
      for (let k = 0; k < n; k++) {
        const tm = (k + .5) / n, w = 3.2 / L;
        s += strip(a, bb, tm - w, tm + w, TOP - 5.9, TOP + .6, CREAM, .25, .4) + strip(a, bb, tm - w * .7, tm + w * .7, TOP - 5.5, TOP + .4, '#6f7f86', .3, .25);
        s += gable(a, bb, tm - w * 1.15, tm + w * 1.15, TOP + .6, 3.6, CREAM, '#8a8070', .27);
      }
    }
    const ch = [[66, -10], [86, -8], [90, -30], [68, -30]].map(([x, y]) => chimney(x, y, TOP + 3, TOP + 9.5, '#d9ccb0'));
    return s + ch.sort((p, q) => p.d - q.d).map(p => p.svg).join('');
  };
  return obj(ring, TOP + 8, () => pod.draw() + body.draw() + roof());
}

const LANDMARKS = [
  { name: 'Carleton Lodge', ids: [CARLETON], build: carleton },
  { name: 'Whistler Village Gondola', ids: [GONDOLA], build: gondola },
  { name: 'Excalibur Gondola station', ids: [EXCAL], build: excalibur },
  { name: 'Pan Pacific Whistler Mountainside', ids: [PANPAC], build: panpac },
];

/* ---------- moving parts: the two gondolas' ropes and cabins (every season), and the occasions ---------- */
// rope lines from the mapped aerialways, from the station to the plot edge; rise per metre is illustrative
const ROPES = [
  { o: [-60, -79], d: unit2([-14, -34]), z: 7.4, rise: .32, gap: 2.6, step: 19, body: '#56656e', glass: '#a9bcc6', band: '#e07a3a', speed: .0045 },
  { o: [56, -73], d: unit2([34, -42]), z: 6.2, rise: .26, gap: 2.4, step: 17, body: '#3b4148', glass: '#a9bcc6', band: '#c8423a', speed: .0045 },
];
function ropeEnd(r) { let s = 0; while (s < 400) { const x = r.o[0] + r.d[0] * s, y = r.o[1] + r.d[1] * s; if (Math.abs(x) > HALF - .5 || Math.abs(y) > HALF - .5) break; s += .5; } return s; }
function cabin(x, y, z, d, k) {
  const n = [-d[1], d[0]], w = .95, l = 1.1, h = 2.2, P = (a, bb, zz) => [x + d[0] * a + n[0] * bb, y + d[1] * a + n[1] * bb, zz];
  const box = [P(-l, -w, 0), P(l, -w, 0), P(l, w, 0), P(-l, w, 0)];
  let s = stick([x, y, z], [x, y, z - 1.6], .05, '#3a3f44');
  const zb = z - 1.6 - h;
  const faces = box.map((a, i) => { const bb = box[(i + 1) % 4]; return [[a[0], a[1], zb], [bb[0], bb[1], zb], [bb[0], bb[1], zb + h], [a[0], a[1], zb + h]]; });
  faces.map(q => ({ q, dd: depthOf(avg(q)) })).sort((p, q) => p.dd - q.dd).forEach(({ q }) => {
    const nn = vNewell(q); if (!vis(nn)) return;
    s += shape(q, tone(nn, soft(k.body)), .35);
    const lerp = (t, zz) => [q[0][0] + (q[1][0] - q[0][0]) * t, q[0][1] + (q[1][1] - q[0][1]) * t, zz];
    s += shape([lerp(.12, zb + 1.05), lerp(.88, zb + 1.05), lerp(.88, zb + 1.9), lerp(.12, zb + 1.9)], tone(nn, soft(k.glass)), .2);
    s += shape([lerp(0, zb), lerp(1, zb), lerp(1, zb + .35), lerp(0, zb + .35)], tone(nn, soft(k.band)), 0);
  });
  return s + shape(box.map(p => [p[0], p[1], zb + h]), roofCol(k.body), .3);
}
function ropes(t) {
  const out = [];
  for (const r of ROPES) {
    const S = ropeEnd(r), n = [-r.d[1], r.d[0]];
    for (const side of [-1, 1]) {
      const at = s => [r.o[0] + r.d[0] * s + n[0] * side * r.gap, r.o[1] + r.d[1] * s + n[1] * side * r.gap, r.z + s * r.rise];
      // the rope, in short pieces so each sorts with what it passes over
      for (let s0 = 0; s0 < S; s0 += 6) { const a = at(s0), bb = at(Math.min(S, s0 + 6)); out.push({ fp: rect((a[0] + bb[0]) / 2, (a[1] + bb[1]) / 2, .6, .6), h: bb[2], draw: () => edge(a, bb, '#3a3f44', .06) }); }
      // cabins: up the mountain on one side, down on the other
      const off = ((t * r.speed) % r.step + r.step) % r.step;
      for (let s = side > 0 ? off : r.step - off; s < S; s += r.step) {
        if (s < 3) continue;
        const p = at(s), dd = side > 0 ? r.d : [-r.d[0], -r.d[1]];
        out.push({ fp: rect(p[0], p[1], 2.4, 2.4), h: p[2], draw: () => cabin(p[0], p[1], p[2], dd, r) });
      }
    }
  }
  return out;
}

// Fire & Ice: a snow kicker on the slope above the plaza, a burning ring the skiers fly through, a crowd along the fence.
// Positions and sizes are illustrative (the source names the place, Skiers Plaza, not the layout).
const KICK = [26, -76], RING = [16, -64], FDIR = unit2([-10, 12]);
function fireIce(t) {
  const out = [], n = [-FDIR[1], FDIR[0]];
  const K = (a, bb, z) => [KICK[0] + FDIR[0] * a + n[0] * bb, KICK[1] + FDIR[1] * a + n[1] * bb, z];
  const kick = [K(-6, -2.2, 0), K(0, -2.2, 0), K(0, 2.2, 0), K(-6, 2.2, 0)];
  out.push({ fp: kick.map(p => p.slice(0, 2)), h: 2.4, draw: () => {
    const top = [K(0, -2.2, 2.3), K(0, 2.2, 2.3)];
    return face4([K(0, -2.2, 0), K(0, 2.2, 0), top[1], top[0]], '#eef2f6', .4) + face4([K(-6, -2.2, 0), K(0, -2.2, 0), top[0]], '#e2e8f0', .4) + face4([K(0, 2.2, 0), K(-6, 2.2, 0), top[1]], '#e2e8f0', .4)
      + shape([K(-6, -2.2, 0), K(-6, 2.2, 0), top[1], top[0]], tone(vNewell([K(-6, -2.2, 0), K(-6, 2.2, 0), top[1], top[0]]), soft('#f6f8fb')), .4); } });
  // the ring of fire: a steel hoop on two posts, flames all round it
  const R = 2.4, H = 4.6, hoop = k => { const a = k * 2 * Math.PI / 24; return [RING[0] + n[0] * Math.cos(a) * R, RING[1] + n[1] * Math.cos(a) * R, H + Math.sin(a) * R]; };
  out.push({ fp: rect(RING[0], RING[1], 5.5, 1.5), h: H + R + 2, draw: tt => {
    let s = lightPool(RING[0], RING[1], 13, '#ffb85c', .75);
    s += stick([RING[0] - n[0] * (R + .3), RING[1] - n[1] * (R + .3), 0], hoop(12), .09, '#3a3f44') + stick([RING[0] + n[0] * (R + .3), RING[1] + n[1] * (R + .3), 0], hoop(0), .09, '#3a3f44');
    for (let k = 0; k < 24; k++) s += edge(hoop(k), hoop(k + 1), '#3a3f44', .12);
    for (let k = 0; k < 24; k++) {
      const p = hoop(k), fl = .9 + .45 * Math.abs(Math.sin(tt * .006 + k * 1.7)), sway = Math.sin(tt * .004 + k) * .2;
      s += shape([[p[0] - n[0] * .3, p[1] - n[1] * .3, p[2]], [p[0] + n[0] * .3, p[1] + n[1] * .3, p[2]], [p[0] + FDIR[0] * sway, p[1] + FDIR[1] * sway, p[2] + fl]], k % 2 ? '#ff8a3d' : '#f26a2e', 0);
      s += shape([[p[0] - n[0] * .15, p[1] - n[1] * .15, p[2]], [p[0] + n[0] * .15, p[1] + n[1] * .15, p[2]], [p[0], p[1], p[2] + fl * .55]], '#ffe7a8', 0);
    }
    return s; } });
  // a skier leaving the kicker, flying through the ring, landing on the plaza side; one jump every 6 s
  const u = (t % 6000) / 6000;
  if (u < .55) {
    const a = u / .55, s = -1 + a * 24, z = 2.4 + 9.2 * a * (1 - a) * 4 * .6 - a * 2.4 + (a > .9 ? 0 : 0);
    const x = KICK[0] + FDIR[0] * s, y = KICK[1] + FDIR[1] * s, zz = Math.max(0, z), spin = t * .012;
    out.push({ fp: rect(x, y, 1, 1), h: zz + 2, draw: () => {
      const hx = x + Math.cos(spin) * .1, hy = y + Math.sin(spin) * .1;
      return stick([x - FDIR[0] * .9, y - FDIR[1] * .9, zz], [x + FDIR[0] * .9, y + FDIR[1] * .9, zz], .05, '#2b2d33')
        + stick([x, y, zz + .1], [hx, hy, zz + 1.2], .22, '#c9453b') + ball([hx, hy, zz + 1.45], .2, soft('#2b2d33'), .2); } });
  }
  // the crowd along both sides of the landing, facing the jump
  for (let k = 0; k < 46; k++) {
    const side = k % 2 ? 1 : -1, along = -2 + (k >> 1) * 1.05, off = 7.5 + (k % 5) * .7;
    const px = RING[0] + FDIR[0] * along + n[0] * side * off, py = RING[1] + FDIR[1] * along + n[1] * side * off;
    if (!standable(px, py)) continue;
    const pd = { ...pedDressed(500 + k), p: [px, py], d: [-n[0] * side, -n[1] * side], walked: 0, kind: 'ped', alpha: 1 };
    out.push({ fp: rect(px, py, .6, .6), h: 1.9, draw: tt => pedestrian(pd, tt).svg || '' });
  }
  return out;
}

// Crankworx: the finish corral in Skiers Plaza (the source names it; its fence line and arch here are illustrative)
const FIN = [10, -62];
function crankworx(t) {
  const out = [], d = unit2([-10, 12]), n = [-d[1], d[0]];
  const P = (a, bb, z) => [FIN[0] + d[0] * a + n[0] * bb, FIN[1] + d[1] * a + n[1] * bb, z];
  out.push({ fp: rect(FIN[0], FIN[1], 9, 2), h: 5.5, draw: () => {
    let s = stick(P(0, -4, 0), P(0, -4, 4.8), .18, '#2b2d33') + stick(P(0, 4, 0), P(0, 4, 4.8), .18, '#2b2d33');
    const q = [P(0, -4.2, 3.8), P(0, 4.2, 3.8), P(0, 4.2, 5.0), P(0, -4.2, 5.0)];
    s += face4(q, '#e3532f', .4) + face4(q.slice().reverse(), '#e3532f', .4);
    return s; } });
  for (const side of [-1, 1]) for (let a = -16; a < 10; a += 2) {   // barrier fences either side of the finish chute
    const p0 = P(a, side * 4, 0), p1 = P(a + 2, side * 4, 0);
    out.push({ fp: rect((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 2, .4), h: 1.1, draw: () => stick(p0, [p0[0], p0[1], 1.1], .04, '#4a5157') + edge([p0[0], p0[1], 1.05], [p1[0], p1[1], 1.05], '#4a5157', .06) + edge([p0[0], p0[1], .55], [p1[0], p1[1], .55], '#e3532f', .12) });
  }
  // a rider crossing the line every 7 s
  const u = (t % 7000) / 7000;
  if (u < .5) {
    const a = -18 + u / .5 * 30, p = P(a, 0, 0);
    out.push({ fp: rect(p[0], p[1], 1.6, .8), h: 1.8, draw: () => stick(P(a - .55, 0, .35), P(a + .55, 0, .35), .05, '#2b2d33') + ball(P(a - .55, 0, .33), .33, soft('#2b2d33'), .2) + ball(P(a + .55, 0, .33), .33, soft('#2b2d33'), .2) + stick(P(a, 0, .5), P(a + .2, 0, 1.4), .2, '#e9b93c') + ball(P(a + .25, 0, 1.6), .2, soft('#c9453b'), .2) });
  }
  for (let k = 0; k < 40; k++) {
    const side = k % 2 ? 1 : -1, along = -15 + (k >> 1) * 1.3, off = 5.2 + (k % 3) * .8, p = P(along, side * off, 0);
    if (!standable(p[0], p[1])) continue;
    const pd = { ...pedDressed(800 + k), p: [p[0], p[1]], d: [-n[0] * side, -n[1] * side], walked: 0, kind: 'ped', alpha: 1 };
    out.push({ fp: rect(p[0], p[1], .6, .6), h: 1.9, draw: tt => pedestrian(pd, tt).svg || '' });
  }
  return out;
}

// The Longhorn Saloon's patio (ground floor of Carleton Lodge, OSM node "Longhorn Bar and Grill"): tables under yellow
// umbrellas in front of the pergola, all year (photographs). The layout, the DJ booth and the crowd are illustrative.
const LONGHORN = [-15.64, -38.11];
let PATIO = null;
function patioSpots() {
  if (PATIO) return PATIO;
  const b = findBuilding(CARLETON); PATIO = { tables: [], floor: [], edges: [] }; if (!b) return PATIO;
  const ring = ccw(b.ring);
  ring.forEach((a, i) => {
    const bb = ring[(i + 1) % ring.length], u = unit2(sub2(bb, a)), n = [u[1], -u[0]], L = len2(sub2(bb, a));
    if (L < 5 || n[1] > -.35) return;
    const mid = [(a[0] + bb[0]) / 2, (a[1] + bb[1]) / 2];
    if (Math.hypot(mid[0] - LONGHORN[0], mid[1] - LONGHORN[1]) > 24) return;
    PATIO.edges.push([a, bb, u, n, L]);
    for (let d = 2.2; d < L - 1.2; d += 3.6) for (const o of [6.2, 9.6]) PATIO.tables.push([a[0] + u[0] * d + n[0] * o, a[1] + u[1] * d + n[1] * o]);
    for (let d = .8; d < L - .5; d += 1.15) for (const o of [4.3, 5.2, 7.9, 8.6, 11.2, 12.2, 13.3]) PATIO.floor.push([a[0] + u[0] * (d + (o * 7 % 1)) + n[0] * o, a[1] + u[1] * (d + (o * 7 % 1)) + n[1] * o, d, o]);
  });
  return PATIO;
}
function umbrellaTable(x, y, k) {
  const top = SEASON.snow && !SEASON.night ? snowy('#e9b93c', .55) : '#e9b93c';
  const open = !(SEASON.wet && !SEASON.snow);
  let s = shape(atZ(polygon(x, y, .55, 8), .75), '#6b5444', .3) + stick([x, y, 0], [x, y, .75], .05, '#4a3a2e');
  s += stick([x, y, 0], [x, y, open ? 2.5 : 2.6], .04, '#4a3a2e');
  s += open ? peak(polygon(x, y, 1.45, 8, k), 2.05, [x, y, 2.6], top) : peak(polygon(x, y, .25, 8), .9, [x, y, 2.6], '#e9b93c');
  return s;
}
function patio(t) {
  const P = patioSpots(), out = [];
  if (SEASON.cafes === false) return out;
  P.tables.forEach(([x, y], k) => out.push({ fp: rect(x, y, 2.9, 2.9), h: 2.7, draw: () => umbrellaTable(x, y, k * .4) }));
  return out;
}
function apres(t) {
  const P = patioSpots(), out = [];
  if (!P.edges.length) return out;
  // the crowd on the patio: standing between the tables, turned to the music, bobbing to it
  P.floor.forEach(([x, y, d, o], k) => {
    if (k % 3 === 2 || !standable(x, y)) return;
    if (P.tables.some(([tx, ty]) => Math.hypot(tx - x, ty - y) < 1.1)) return;
    const pd = { ...pedDressed(300 + k), p: [x, y], d: [Math.cos(k * 2.3), Math.sin(k * 2.3)], walked: 0, kind: 'ped', alpha: 1 };
    out.push({ fp: rect(x, y, .6, .6), h: 1.9, draw: tt => { pd.walked = (Math.sin(tt * .009 + k * 1.3) + 1) * .18; return pedestrian(pd, tt).svg || ''; } });
  });
  // the DJ booth and two speakers at the west end of the patio, facing the crowd
  const [a, bb, u, n] = P.edges[P.edges.length - 1];
  const B = [bb[0] - u[0] * 2.5 + n[0] * 4.6, bb[1] - u[1] * 2.5 + n[1] * 4.6];
  const Q = (du, dn, z) => [B[0] + u[0] * du + n[0] * dn, B[1] + u[1] * du + n[1] * dn, z];
  out.push({ fp: rect(B[0], B[1], 4.5, 2), h: 3.4, draw: tt => {
    let s = '';
    const box = (du0, du1, dn0, dn1, z0, z1, col) => { const r = [Q(du0, dn0, 0), Q(du1, dn0, 0), Q(du1, dn1, 0), Q(du0, dn1, 0)]; return r.map((p, i) => { const q = r[(i + 1) % 4]; return face4([[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], col, .35); }).join('') + shape(r.map(p => [p[0], p[1], z1]), col, .35); };
    s += box(-1.1, 1.1, -.4, .4, 0, 1.05, '#2b2d33');   // the deck
    s += box(-2.1, -1.5, -.3, .3, 0, 2.6, '#1f2125') + box(1.5, 2.1, -.3, .3, 0, 2.6, '#1f2125');   // speakers
    const pd = { ...pedDressed(299), p: [Q(0, -.9, 0)[0], Q(0, -.9, 0)[1]], d: n, walked: (Math.sin(tt * .012) + 1) * .2, kind: 'ped', alpha: 1 };
    return (pedestrian(pd, tt).svg || '') + s;
  } });
  // sparklers held up over the crowd (they flicker on and off)
  for (let k = 0; k < 7; k++) {
    const f = P.floor[(k * 37) % P.floor.length]; if (!f) continue;
    out.push({ fp: rect(f[0], f[1], .4, .4), h: 2.6, draw: tt => {
      if (Math.sin(tt * .002 + k * 2.1) < .1) return '';
      let s = stick([f[0], f[1], 1.9], [f[0], f[1], 2.45], .03, '#8a7f6e');
      for (let j = 0; j < 8; j++) { const a2 = j * .785 + tt * .01, r = .25 + .12 * Math.sin(tt * .03 + j); s += edge([f[0], f[1], 2.45], [f[0] + Math.cos(a2) * r, f[1] + Math.sin(a2) * r, 2.45 + Math.sin(a2 * 1.7) * r], j % 2 ? '#fff3c4' : '#ffd98a', .03); }
      return s + lightPool(f[0], f[1], 1.6, '#ffe7a8', .35);
    } });
  }
  // a shot ski: four people raise a long ski together every few seconds
  const S0 = P.floor[Math.floor(P.floor.length / 2)];
  if (S0) {
    const lift = Math.max(0, Math.sin(t * .0015)) * .5;
    const ppl = [-1.5, -.5, .5, 1.5].map((du, i) => [S0[0] + u[0] * du, S0[1] + u[1] * du, i]);
    ppl.forEach(([x, y, i]) => { const pd = { ...pedDressed(250 + i), p: [x, y], d: [-n[0], -n[1]], walked: 0, kind: 'ped', alpha: 1 }; out.push({ fp: rect(x, y, .6, .6), h: 1.9, draw: tt => pedestrian(pd, tt).svg || '' }); });
    out.push({ fp: rect(S0[0], S0[1], 4.4, .5), h: 1.9, draw: () => { const z = 1.25 + lift; return stick([S0[0] - u[0] * 2, S0[1] - u[1] * 2, z], [S0[0] + u[0] * 2, S0[1] + u[1] * 2, z + lift * .2], .07, '#c9453b'); } });
  }
  out.push({ fp: rect(LONGHORN[0], LONGHORN[1] - 8, 4, 4), h: .1, draw: () => lightPool(B[0], B[1], 9, '#ffcf7a', .45) });
  return out;
}

function CITY_EXTRA(t) {
  const out = ropes(t).concat(patio(t));
  if (SEASON.id === 'apres') out.push(...apres(t));
  if (SEASON.id === 'fireice') out.push(...fireIce(t));
  if (SEASON.id === 'crankworx') out.push(...crankworx(t));
  return out;
}
