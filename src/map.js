// ---------------------------------------------------------------
// map.js: the walkable country between the sidings.
// ---------------------------------------------------------------
const MW = 44, MH = 27;
const NODES = [
  { x: 8, y: 20, need: [] }, { x: 18, y: 19, need: [0] }, { x: 8, y: 11, need: [0] }, { x: 22, y: 10, need: [1, 2] },
  { x: 30, y: 19, need: [1, 2] }, { x: 36, y: 11, need: [3, 4] }, { x: 33, y: 4, need: [5] }, { x: 4, y: 4, need: [0] }
];
const AREAS = [[2, 11, 18, 24, 'dust'], [13, 22, 17, 24, 'paddock'], [2, 13, 9, 16, 'mine'], [16, 27, 7, 15, 'salt'], [25, 35, 17, 24, 'works'], [30, 41, 8, 15, 'goods'], [30, 41, 2, 6, 'bower'], [2, 8, 2, 6, 'cloud']];
// gaps between the areas; each has a boom gate that lifts once the named signals are green
const GAPS = [
  { x0: 12, x1: 12, y0: 20, y1: 21, need: [0] }, { x0: 5, x1: 6, y0: 17, y1: 17, need: [0] },
  { x0: 14, x1: 15, y0: 12, y1: 13, need: [1, 2] }, { x0: 18, x1: 19, y0: 16, y1: 16, need: [1, 2] }, { x0: 23, x1: 24, y0: 20, y1: 21, need: [1, 2] },
  { x0: 28, x1: 29, y0: 12, y1: 13, need: [3, 4] }, { x0: 33, x1: 34, y0: 16, y1: 16, need: [3, 4] }, { x0: 38, x1: 39, y0: 7, y1: 7, need: [5] }
];
const SECRET = [[10, 8], [10, 7], [10, 6], [9, 6], [9, 5]]; // a gap in the scrub you cannot see from above
const RAIL = [[[-1, 22], [10, 22], [12, 21], [33.5, 21], [33.5, 12.5], [38.5, 12.5], [38.5, 4.5], [35, 4.5]], [[5.5, 22], [5.5, 13], [33.5, 13]]];
const STOPS = [[3, 22], [10.5, 21.8], [16, 21], [21, 21], [27, 21], [33.5, 18], [36, 12.5], [38.5, 6]];
const MCOL = { dust: ['#d9793f', '#c4642f', '#f0a05a', '#8f3b2b'], paddock: ['#cfae4a', '#b9933a', '#ead06f', '#6a7a35'], mine: ['#a07a8c', '#8b6679', '#c19cab', '#5b3f5d'], salt: ['#f2dfe2', '#e3c3cd', '#ffffff', '#b07f9c'], works: ['#8f7f78', '#7c6c68', '#ab9b90', '#4c4348'], goods: ['#6d8a6a', '#5b785d', '#8aa781', '#33503f'], bower: ['#3f7f78', '#346c69', '#5b9c90', '#1d4448'], cloud: ['#a594cf', '#9382c0', '#c9bce6', '#62528f'] };
const Map_ = { g: new Uint8Array(MW * MH), c: null, over: null };
function mapAreaAt(x, y) { let b = 'dust', bd = 1e9; for (const [x0, x1, y0, y1, n] of AREAS) { const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1), d = dx * dx + dy * dy; if (d < bd) { bd = d; b = n; } } return b; }
function buildMap() {
  const g = Map_.g; g.fill(1);
  const open = (x, y) => { g[y * MW + x] = 0; };
  for (const [x0, x1, y0, y1] of AREAS) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const cx = Math.min(x - x0, x1 - x), cy = Math.min(y - y0, y1 - y); if (cx + cy > 0) open(x, y); }
  for (const q of GAPS) for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0; x <= q.x1; x++) open(x, y);
  for (const [x, y] of SECRET) open(x, y);
  for (const n of NODES) for (let dx = -1; dx <= 1; dx++) for (const dy of [-1, -2]) g[(n.y + dy) * MW + n.x + dx] = 2; // the buildings
  for (const [x, y] of [[20, 13], [21, 13], [22, 13], [25, 8], [26, 8], [10, 24], [15, 23], [16, 23], [27, 23], [28, 23], [40, 14], [31, 9], [3, 15], [12, 10]]) g[y * MW + x] = 3;
}
function paintMap() {
  const W = MW * TS, H = MH * TS, c = mk(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, A = [];
  for (let y = 0; y < MH * 2; y++) for (let x = 0; x < MW * 2; x++) A.push(mapAreaAt(x / 2, y / 2));
  const cols = {}; for (const k in MCOL) cols[k] = MCOL[k].map(rgb);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = x + (noise(x / 11, y / 11) - .5) * 30, wy = y + (noise(x / 11 + 50, y / 11) - .5) * 30;
    const C = cols[A[Math.max(0, Math.min(MH * 2 - 1, wy >> 3)) * MW * 2 + Math.max(0, Math.min(MW * 2 - 1, wx >> 3))]], n = noise(x / 18, y / 14), h = hash(x, y);
    const q = n > .62 ? C[1] : h > .985 ? C[2] : h < .012 ? C[1] : C[0], o = (y * W + x) * 4; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  // rails
  for (const line of RAIL) for (let s = 0; s < line.length - 1; s++) {
    const [ax, ay] = line[s], [bx, by] = line[s + 1], len = Math.hypot(bx - ax, by - ay) * TS, ux = (bx - ax) * TS / len, uy = (by - ay) * TS / len;
    for (let i = 0; i < len; i += 5) { const x = Math.round(ax * TS + 8 + ux * i), y = Math.round(ay * TS + 8 + uy * i); if (Math.abs(ux) > Math.abs(uy)) { R(g, 'rgba(40,20,40,.35)', x, y - 4, 3, 10); R(g, '#7a4f38', x, y - 5, 2, 10); } else { R(g, 'rgba(40,20,40,.35)', x - 4, y, 10, 3); R(g, '#7a4f38', x - 5, y, 10, 2); } }
    for (let i = 0; i < len; i++) { const x = Math.round(ax * TS + 8 + ux * i), y = Math.round(ay * TS + 8 + uy * i); if (Math.abs(ux) > Math.abs(uy)) { R(g, '#d7dbe8', x, y - 3); R(g, '#8b90a8', x, y - 2); R(g, '#d7dbe8', x, y + 2); R(g, '#8b90a8', x, y + 3); } else { R(g, '#d7dbe8', x - 3, y); R(g, '#8b90a8', x - 2, y); R(g, '#d7dbe8', x + 2, y); R(g, '#8b90a8', x + 3, y); } }
  }
  const over = mk(W, H), v = over.getContext('2d'), sec = new Set(SECRET.map(([x, y]) => y * MW + x));
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = y * MW + x, k = Map_.g[i], s = sec.has(i); if (k !== 1 && k !== 3 && !s) continue;
    const q = s ? v : g, a = mapAreaAt(x, y), C = MCOL[a], px = x * TS, py = y * TS, r = hash(x, y + 77), deep = shadeHex(C[3], .62);
    if (a === 'dust' || a === 'mine' || a === 'works') {
      if (r > .45 || s) { disc(q, deep, px + 8, py + 9, 9); disc(q, C[3], px + 8, py + 7, 8); disc(q, C[1], px + 6, py + 5, 5); disc(q, C[2], px + 5, py + 3, 2); }
      else { R(q, deep, px, py + 4, 16, 12); R(q, C[3], px + 1, py + 2, 14, 10); R(q, C[1], px + 2, py + 1, 11, 4); R(q, C[2], px + 3, py + 1, 6, 1); }
    } else if (a === 'salt') {
      R(q, '#c98aa8', px, py, 16, 16); R(q, '#e0a5bd', px, py + 3, 16, 9); for (let z = 0; z < 2; z++) R(q, '#ffe3e0', px + Math.floor(hash(x, y * 9 + z) * 10), py + 3 + z * 7, 6, 1);
    } else {
      const tr = a === 'bower' ? 9 : 8; R(q, deep, px + 7, py + 8, 3, 8); disc(q, deep, px + 8, py + 6, tr); disc(q, C[3], px + 7, py + 4, tr - 1); disc(q, C[1], px + 5, py + 2, 4); disc(q, C[2], px + 4, py, 1);
    }
  }
  Map_.c = c; Map_.over = over;
}
function shadeHex(h, k) { return '#' + rgb(h).map(v => Math.round(v * k).toString(16).padStart(2, '0')).join(''); }
// little buildings, 48 wide, drawn with their door at (x, y)
function drawPlace(g, i, x, y, done, t) {
  x = Math.round(x); y = Math.round(y); g.fillStyle = 'rgba(30,15,40,.28)'; g.fillRect(x - 22, y - 2, 46, 5);
  if (i === 0) { R(g, INK, x - 20, y - 24, 40, 24); R(g, '#f1d9a0', x - 18, y - 20, 36, 19); R(g, '#d1a764', x - 18, y - 4, 36, 3); R(g, INK, x - 24, y - 30, 48, 9); R(g, '#a8392c', x - 23, y - 29, 46, 6); R(g, '#d1603f', x - 23, y - 29, 46, 2); R(g, INK, x - 4, y - 14, 8, 14); R(g, '#35a39a', x - 3, y - 13, 6, 13); R(g, INK, x - 15, y - 16, 8, 8); R(g, '#ffe48a', x - 14, y - 15, 6, 6); R(g, INK, x + 7, y - 16, 8, 8); R(g, '#ffe48a', x + 8, y - 15, 6, 6); }
  else if (i === 1) { for (let k = 0; k < 34; k++) { const w = 2 + Math.round(k * .28); R(g, INK, x - w - 1, y - 36 + k, 3, 1); R(g, INK, x + w - 1, y - 36 + k, 3, 1); if (k % 8 === 0) R(g, INK, x - w, y - 36 + k, w * 2, 1); R(g, '#c9cfe0', x - w, y - 36 + k); R(g, '#c9cfe0', x + w, y - 36 + k); } for (let a = 0; a < 8; a++) { const q = a * .7854 + t * .03; for (let r = 2; r < 13; r++) { R(g, INK, Math.round(x + Math.cos(q) * r) - 1, Math.round(y - 37 + Math.sin(q) * r) - 1, 3, 3); } } for (let a = 0; a < 8; a++) { const q = a * .7854 + t * .03; for (let r = 4; r < 13; r++) R(g, '#f4efe0', Math.round(x + Math.cos(q) * r), Math.round(y - 37 + Math.sin(q) * r)); } R(g, INK, x + 10, y - 14, 13, 14); R(g, '#6f9ab0', x + 11, y - 13, 11, 12); R(g, '#a9cfdd', x + 11, y - 13, 11, 2); }
  else if (i === 2) { for (let k = 0; k < 36; k++) { const w = 3 + Math.round(k * .35); for (const s of [-1, 1]) { R(g, INK, x + s * w - 2, y - 36 + k, 4, 1); R(g, '#a67c52', x + s * w - 1, y - 36 + k, 2, 1); } if (k % 12 === 6) { R(g, INK, x - w, y - 37 + k, w * 2, 4); R(g, '#a67c52', x - w, y - 36 + k, w * 2, 2); } } disc(g, INK, x, y - 36, 7); disc(g, '#8b90a8', x, y - 36, 5); disc(g, INK, x, y - 36, 2); R(g, INK, x - 7, y - 13, 14, 13); R(g, '#1a1030', x - 5, y - 11, 10, 11); R(g, '#ff6fa3', x + 12, y - 4, 3, 2); R(g, '#58e0c8', x + 15, y - 3, 3, 2); R(g, '#ffd36b', x + 13, y - 6, 2, 2); }
  else if (i === 3) { const h = 16 + Math.round(Math.sin(t * .07) * 7); for (let k = 0; k < h; k++) { const w = 2 + (k >> 3) + ((k + (t >> 2)) & 3 ? 0 : 1); R(g, '#e6fbff', x - w, y - 12 - k, w * 2, 1); } disc(g, '#ffffff', x - 3, y - 13 - h, 4); disc(g, '#e6fbff', x + 3, y - 12 - h, 4); R(g, INK, x - 20, y - 12, 40, 12); R(g, '#a67c52', x - 19, y - 11, 38, 6); for (let k = 0; k < 5; k++) { R(g, INK, x - 20 + k * 8, y - 11, 1, 6); R(g, INK, x - 18 + k * 8, y - 5, 3, 5); } disc(g, INK, x, y - 9, 6); disc(g, '#ffffff', x, y - 10, 5); disc(g, '#58c0d8', x, y - 10, 3); }
  else if (i === 4) { R(g, INK, x - 20, y - 26, 40, 26); R(g, '#8c4436', x - 18, y - 24, 36, 23); for (let k = 0; k < 6; k++) R(g, '#6d322b', x - 18, y - 21 + k * 4, 36, 1); for (const q of [-16, -4, 8]) { R(g, INK, x + q, y - 20, 9, 8); R(g, '#9fe8d0', x + q + 1, y - 19, 7, 6); } R(g, INK, x + 7, y - 44, 9, 20); R(g, '#a5543f', x + 9, y - 42, 5, 18); R(g, INK, x + 5, y - 46, 13, 4); for (let k = 0; k < 3; k++) { const s = (t * .25 + k * 11) % 33; g.globalAlpha = 1 - s / 33; disc(g, '#e8e4ee', Math.round(x + 11 + s * .3), Math.round(y - 48 - s * .7), 3 + (s >> 3)); } g.globalAlpha = 1; R(g, INK, x - 5, y - 11, 10, 11); R(g, '#ff9a4c', x - 3, y - 9, 6, 9); }
  else if (i === 5) { R(g, INK, x - 24, y - 24, 48, 18); R(g, '#a5422f', x - 22, y - 22, 44, 14); for (let k = 0; k < 6; k++) R(g, '#7c2f26', x - 16 + k * 7, y - 22, 1, 14); R(g, '#9fb0c8', x - 23, y - 25, 46, 3); R(g, INK, x - 6, y - 21, 12, 13); R(g, '#2a1838', x - 4, y - 19, 8, 11); for (const q of [-15, 14]) { disc(g, INK, x + q, y - 4, 5); disc(g, '#8b90a8', x + q, y - 4, 3); } }
  else if (i === 6) { for (let k = 0; k < 60; k++) { const a = hash(k, 1), w = 8 + Math.floor(hash(k, 2) * 14), yy = y - 30 + Math.floor(hash(k, 3) * 28), sp = Math.round(10 + (yy - y + 30) * .3); R(g, k & 1 ? '#8a5f35' : k % 3 ? '#5a3a28' : '#b98a52', x + Math.round((a - .5) * sp * 2) - (w >> 1), yy, w, 2); } for (let k = 0; k < 9; k++) { R(g, '#4a8cf0', x - 18 + Math.floor(hash(k, 5) * 36), y - 4 - Math.floor(hash(k, 6) * 22), 3, 3); } R(g, INK, x - 7, y - 15, 14, 15); R(g, '#141030', x - 5, y - 13, 10, 13); }
  else { const b = Math.round(Math.sin(t * .04) * 2); disc(g, '#ffffff', x - 12, y - 6, 7); disc(g, '#ffffff', x + 11, y - 6, 8); disc(g, '#ffffff', x, y - 9, 9); disc(g, '#d8d2f2', x, y - 3, 7); R(g, INK, x - 12, y - 32 + b, 24, 12); R(g, '#f1d9a0', x - 11, y - 31 + b, 22, 10); R(g, '#8a5f35', x - 8, y - 28 + b, 16, 1); R(g, '#8a5f35', x - 8, y - 25 + b, 11, 1); R(g, INK, x - 1, y - 20 + b, 2, 12); }
  R(g, INK, x + 19, y - 15, 6, 15); disc(g, INK, x + 22, y - 16, 4); disc(g, done ? '#54f0a0' : '#ff5a43', x + 22, y - 16, 3); R(g, '#fff', x + 21, y - 18);
}
function drawWombat(g, x, y, t) { // Mabel, who keeps the tea fund
  x = Math.round(x); y = Math.round(y); const b = Math.sin(t * .05) > .4 ? 1 : 0;
  R(g, 'rgba(30,15,40,.28)', x - 9, y - 2, 19, 4); R(g, INK, x - 9, y - 15 + b, 18, 15 - b); R(g, INK, x - 7, y - 17 + b, 14, 3); R(g, '#8a6a58', x - 8, y - 14 + b, 16, 13 - b); R(g, '#a98873', x - 7, y - 15 + b, 12, 4); R(g, '#35a39a', x - 8, y - 6, 16, 4); R(g, '#f4efe0', x - 8, y - 6, 16, 1);
  R(g, INK, x - 11, y - 18 + b, 22, 3); R(g, '#d9b98a', x - 10, y - 18 + b, 20, 1); R(g, INK, x - 6, y - 23 + b, 12, 6); R(g, '#d9b98a', x - 5, y - 22 + b, 10, 4); R(g, '#a8392c', x - 5, y - 19 + b, 10, 1);
  R(g, INK, x - 4, y - 12 + b, 2, 2); R(g, INK, x + 3, y - 12 + b, 2, 2); R(g, INK, x - 2, y - 10 + b, 4, 3); R(g, '#5a4038', x - 1, y - 10 + b, 2, 1);
}
