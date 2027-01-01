// ---------------------------------------------------------------
// art.js: every picture in the game is painted here, in code.
// ---------------------------------------------------------------
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const R = (c, col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const hash = (x, y = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), f = x - xi, g = y - yi, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return (a + (b - a) * s) * (1 - t) + (c + (d - c) * s) * t;
}
// filled disc on whole pixels
function disc(c, col, cx, cy, r) { c.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r + r * 0.8 - y * y)); if (w >= 0) c.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }

const THEMES = {
  dust: { sky: ['#2a1c52', '#5c2b70', '#a53f6c', '#e66a50', '#ffb25a'], sun: ['#ffe9a8', '#ffcf73', .62, 96, 24], far: '#7a3566', mid: '#55264f', near: '#3a1a3f', top: '#ffd27a', top2: '#ee9a4c', body: '#bd5436', body2: '#a04234', dark: '#70293a', deep: '#3d1634', pat: 'strata', tuft: '#ffd27a', haze: '#ff9d5c' },
  paddock: { sky: ['#2f6f9e', '#59a3b5', '#a3cfae', '#f3dd93', '#ffc46b'], sun: ['#fff6cf', '#ffe69a', .3, 70, 18], far: '#7fa47c', mid: '#5d7f4e', near: '#3c5a41', top: '#f2d15e', top2: '#c99a34', body: '#a8672f', body2: '#93552c', dark: '#6a3a2b', deep: '#3b2026', pat: 'strata', tuft: '#f7df7d', haze: '#ffe29a' },
  mine: { sky: ['#4a2b46', '#55304a', '#61374d', '#6b3e4e', '#74454f'], far: '#7d4c55', mid: '#3d2440', near: '#2c1a33', top: '#b09ad0', top2: '#7c68a8', body: '#5d55a0', body2: '#4f488c', dark: '#332d62', deep: '#191636', pat: 'rock', tuft: '', haze: '#40305e' },
  salt: { sky: ['#4b4a86', '#8a6fa8', '#d993b4', '#f8bfb8', '#ffe3c9'], sun: ['#ffffff', '#fff1dc', .7, 64, 14], far: '#b18ab4', mid: '#8f6a9c', near: '#6c4d83', top: '#ffffff', top2: '#dfe6f2', body: '#c98a9f', body2: '#b9778f', dark: '#83506f', deep: '#4a2c50', pat: 'salt', tuft: '#ffffff', haze: '#ffd9d3' },
  works: { sky: ['#14232c', '#18303a', '#1d3b44', '#22454c', '#284f53'], far: '#2c5a5c', mid: '#1e4247', near: '#143038', top: '#e0a25c', top2: '#a9683a', body: '#8c4436', body2: '#7c3a31', dark: '#54262b', deep: '#2b141d', pat: 'brick', tuft: '', haze: '#3b6b67' },
  goods: { sky: ['#0d1230', '#151d47', '#22306a', '#3c4a8c', '#7a6ba6'], sun: ['#f4f2dc', '#d8dcd8', .72, 46, 17], stars: 1, far: '#2a3366', mid: '#1c2450', near: '#12183a', top: '#9fb0c8', top2: '#6c7d9b', body: '#a5422f', body2: '#8d3428', dark: '#5d2026', deep: '#2b1020', pat: 'car', tuft: '', haze: '#5a5d99' },
  bower: { sky: ['#101e42', '#183462', '#235083', '#3a779e', '#74b0b5'], far: '#234c77', mid: '#18365b', near: '#0f2440', top: '#d8b774', top2: '#a98345', body: '#7a5834', body2: '#694a2e', dark: '#452f26', deep: '#21171c', pat: 'twig', tuft: '#4aa0ff', haze: '#4f92ad' },
  cloud: { sky: ['#181640', '#2e2a68', '#5a4a98', '#a377bd', '#f0b2c4'], sun: ['#fff8dc', '#ffe7b0', .25, 58, 22], stars: 1, far: '#7d62ad', mid: '#5c4a96', near: '#443a80', top: '#ffffff', top2: '#d8d2f2', body: '#a79bd6', body2: '#978ac9', dark: '#6b5fa6', deep: '#3c3474', pat: 'salt', tuft: '#ffffff', haze: '#e9b6d2' }
};

// ---- sky and far scenery ----------------------------------------
function paintSky(t, w, h) {
  const c = mk(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, cs = t.sky.map(rgb), n = cs.length - 1;
  for (let y = 0; y < h; y++) {
    const k = Math.min(0.9999, y / h) * n;
    for (let x = 0; x < w; x++) {
      const q = k + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.34, i = Math.max(0, Math.min(n - 1, Math.floor(q)));
      const f = Math.round(Math.max(0, Math.min(1, q - i)) * 4) / 4, o = (y * w + x) * 4;
      for (let z = 0; z < 3; z++) d[o + z] = cs[i][z] + (cs[i + 1][z] - cs[i][z]) * f;
      d[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  if (t.stars) for (let i = 0; i < w / 4; i++) { const x = Math.floor(hash(i, 5) * w), y = Math.floor(hash(i, 6) ** 1.5 * h * 0.7); R(g, hash(i, 7) > .8 ? '#fff6d5' : '#8f9bd6', x, y); if (hash(i, 8) > .95) { R(g, '#fff6d5', x - 1, y, 3, 1); R(g, '#fff6d5', x, y - 1, 1, 3); } }
  if (t.sun) { const [a, b, fx, sy, r] = t.sun, x = Math.floor(w * fx); disc(g, b, x, sy, r); disc(g, a, x - 1, sy - 1, r - 2); if (t.stars) { disc(g, b, x + 5, sy - 4, 3); disc(g, b, x - 6, sy + 5, 2); disc(g, b, x + 2, sy + 8, 1); } else for (let i = 0; i < 4; i++) { g.fillStyle = t.haze; g.fillRect(x - r, sy + r - 9 + i * 4 - 4, r * 2 + 1, i + 1 > 2 ? 2 : 1); } }
  return c;
}
function cloudBank(g, W, y0, col, seed) {
  for (let i = 0; i < 7; i++) {
    const cx = Math.floor(hash(i, seed) * W), cy = y0 + Math.floor(hash(i, seed + 1) * 50), w = 24 + Math.floor(hash(i, seed + 2) * 50);
    for (let k = 0; k < 5; k++) { const ww = Math.floor(w * (1 - k * .18)), ox = Math.floor((hash(i, seed + 3 + k) - .5) * 12); for (const s of [-W, 0, W]) R(g, col, cx - (ww >> 1) + ox + s, cy - k * 2, ww, 2); }
  }
}
const BGW = 512, BGH = 260;
function ridge(g, col, base, amp, seed, flat) {
  g.fillStyle = col;
  for (let x = 0; x < BGW; x++) {
    const a = x / BGW, f = noise(a * 6 + seed, seed) * (1 - a) + noise(a * 6 - 6 + seed, seed) * a;
    let h = f * amp;
    if (flat) h = f > .58 ? amp * .95 : f > .5 ? amp * (.55 + (f - .5) * 5) : f * amp * .7;
    h = Math.round(h + hash(x >> 2, seed) * 2);
    g.fillRect(x, base - h, 1, BGH - base + h);
  }
}
function paintLayers(name) {
  const t = THEMES[name], out = [];
  const layer = (k, f) => { const c = mk(BGW, BGH), g = c.getContext('2d'); f(g); out.push({ c, k }); };
  const gum = (g, x, y, s, col, leaf) => { for (let i = 0; i < 30 * s; i++) R(g, col, Math.round(x + Math.sin(i * .09) * 3), y - i, 2, 1); for (let i = 0; i < 5; i++) { const ox = Math.round((i - 2) * 9 * s), oy = Math.round(-30 * s - (2 - Math.abs(i - 2)) * 6 * s); disc(g, leaf, x + ox, y + oy, Math.round((7 - Math.abs(i - 2)) * s)); for (let j = 0; j < 8; j++) R(g, col, Math.round(x + ox * j / 8), Math.round(y - 20 * s + (oy + 20 * s) * j / 8)); } };
  const mill = (g, x, y, h, col) => { for (let i = 0; i < h; i++) { const w = Math.round(2 + i * .14); R(g, col, x - w, y - h + i); R(g, col, x + w, y - h + i); if (i % 9 === 0) R(g, col, x - w, y - h + i, w * 2, 1); } for (let a = 0; a < 10; a++) for (let r = 3; r < 12; r++) { const q = a * Math.PI / 5; R(g, col, Math.round(x + Math.cos(q) * r), Math.round(y - h + Math.sin(q) * r), r > 6 ? 2 : 1, r > 6 ? 2 : 1); } R(g, col, x, y - h, 14, 1); R(g, col, x + 12, y - h - 3, 6, 7); };
  const poles = (g, y, col) => { for (let i = 0; i < 4; i++) { const x = i * 128 + 30; R(g, col, x, y - 54, 2, 60); R(g, col, x - 7, y - 50, 16, 2); R(g, col, x - 5, y - 45, 12, 1); for (let k = 0; k < 128; k++) { const s = Math.round(Math.sin(k / 128 * Math.PI) * 9); R(g, col, (x + 8 + k) % BGW, y - 51 + s); R(g, col, (x - 6 + k) % BGW, y - 52 + s); } } };
  if (name === 'dust') {
    layer(.12, g => { cloudBank(g, BGW, 60, '#c9516a', 3); ridge(g, t.far, 196, 74, 3.3, 1); });
    layer(.28, g => { ridge(g, t.mid, 212, 46, 7.1, 1); poles(g, 208, t.mid); });
    layer(.5, g => { ridge(g, t.near, 236, 22, 2.2); gum(g, 90, 226, 1.3, t.near, t.near); gum(g, 300, 228, 1, t.near, t.near); for (let i = 0; i < 24; i++) { const x = Math.floor(hash(i, 90) * BGW); for (let k = -3; k < 4; k++) R(g, t.near, x + k, 222 - Math.abs(3 - Math.abs(k)) * 2, 1, 14); } });
  } else if (name === 'paddock') {
    layer(.12, g => { cloudBank(g, BGW, 50, '#d9ecd0', 13); ridge(g, t.far, 190, 46, 4.4); });
    layer(.28, g => { ridge(g, t.mid, 206, 30, 9.1); mill(g, 120, 200, 56, t.mid); mill(g, 370, 198, 44, t.mid); });
    layer(.5, g => { ridge(g, t.near, 232, 18, 5.5); gum(g, 210, 224, 1.5, t.near, t.near); gum(g, 440, 226, 1.1, t.near, t.near); for (let x = 0; x < BGW; x += 22) { R(g, t.near, x, 208, 2, 20); } R(g, t.near, 0, 212, BGW, 1); R(g, t.near, 0, 217, BGW, 1); });
  } else if (name === 'mine') {
    layer(.2, g => { for (let i = 0; i < 90; i++) { const x = Math.floor(hash(i, 1) * BGW), y = Math.floor(hash(i, 2) * BGH), w = 8 + Math.floor(hash(i, 3) * 30); R(g, t.far, x, y, w, 2); R(g, t.far, x + 3, y + 2, w - 6, 1); } });
    layer(.45, g => { for (let x = 20; x < BGW; x += 128) { R(g, t.mid, x, 0, 9, BGH); R(g, t.mid, x + 84, 0, 9, BGH); for (let y = 20; y < BGH; y += 130) { R(g, t.mid, x - 8, y, 110, 8); for (let k = 0; k < 16; k++) { R(g, t.mid, x + 9 + k, y + 8 + 16 - k, 3, 2); R(g, t.mid, x + 81 - k, y + 8 + 16 - k, 3, 2); } } } const o = ['#ff6fa3', '#58e0c8', '#ffd36b', '#7fa8ff']; for (let i = 0; i < 46; i++) { const x = Math.floor(hash(i, 21) * BGW), y = Math.floor(hash(i, 22) * BGH); g.globalAlpha = .55; R(g, o[i & 3], x, y, 2, 1); R(g, o[(i + 1) & 3], x + 1, y + 1, 2, 1); g.globalAlpha = 1; } });
  } else if (name === 'salt') {
    layer(.1, g => { cloudBank(g, BGW, 50, '#ffd3cf', 23); ridge(g, t.far, 176, 20, 6.1, 1); });
    layer(.22, g => { R(g, '#f7c6c9', 0, 176, BGW, 90); for (let i = 0; i < 90; i++) { const y = 178 + Math.floor(hash(i, 31) ** 1.5 * 78), w = 6 + Math.floor((y - 170) * .6 * hash(i, 33)); R(g, i & 1 ? '#fff0ea' : '#e5a3b8', Math.floor(hash(i, 32) * BGW), y, w, 1); } });
    layer(.5, g => { for (let x = 0; x < BGW; x += 40) { const h = 12 + Math.floor(hash(x, 4) * 10); R(g, t.near, x, 226 - h, 3, 40 + h); R(g, t.near, x + 1, 226 - h - 2, 1, 2); } });
  } else if (name === 'works') {
    layer(.15, g => { for (let x = 0; x < BGW; x += 64) { R(g, t.far, x + 8, 30, 48, 150); R(g, '#8fb9a6', x + 11, 33, 42, 144); for (let k = 0; k < 4; k++) R(g, t.far, x + 11, 64 + k * 32, 42, 3); R(g, t.far, x + 24, 33, 2, 144); R(g, t.far, x + 38, 33, 2, 144); g.globalAlpha = .5; R(g, t.far, x + 11, 33, 42, 144); g.globalAlpha = 1; } });
    layer(.3, g => { const cog = (x, y, r) => { disc(g, t.mid, x, y, r); for (let a = 0; a < 12; a++) { const q = a * Math.PI / 6; disc(g, t.mid, Math.round(x + Math.cos(q) * r), Math.round(y + Math.sin(q) * r), 3); } disc(g, '#2b585b', x, y, Math.round(r * .55)); disc(g, t.mid, x, y, Math.round(r * .2)); }; cog(70, 130, 30); cog(118, 160, 20); cog(330, 100, 36); cog(388, 138, 24); for (const y of [60, 196]) { R(g, t.mid, 0, y, BGW, 7); for (let x = 20; x < BGW; x += 70) R(g, t.mid, x, y - 2, 6, 11); } });
    layer(.55, g => { for (let x = 10; x < BGW; x += 170) { R(g, t.near, x, 0, 14, BGH); R(g, t.near, x - 4, 0, 22, 12); for (let y = 20; y < BGH; y += 26) R(g, t.mid, x + 4, y, 2, 2); } });
  } else if (name === 'goods') {
    layer(.15, g => { ridge(g, t.far, 190, 60, 8.3, 1); });
    layer(.9, g => { ridge(g, t.mid, 214, 30, 1.7); poles(g, 214, t.mid); });
    layer(2, g => { ridge(g, t.near, 240, 16, 12.7); for (let i = 0; i < 10; i++) { const x = Math.floor(hash(i, 51) * BGW); disc(g, t.near, x, 226, 6 + (i % 4)); disc(g, t.near, x + 9, 229, 5); } });
  } else if (name === 'bower') {
    layer(.1, g => { for (let i = 0; i < 26; i++) { const x = Math.floor(hash(i, 61) * BGW), w = 3 + Math.floor(hash(i, 62) * 6); R(g, t.far, x, 0, w, BGH); } });
    layer(.2, g => { for (let i = 0; i < 14; i++) { const x = Math.floor(hash(i, 71) * BGW), w = 6 + Math.floor(hash(i, 72) * 8); R(g, t.mid, x, 0, w, BGH); for (let k = 0; k < 30; k++) R(g, t.mid, x + w + k, 90 + Math.floor(hash(i, 73) * 60) - k, 3, 3); } cloudBank(g, BGW, 30, t.mid, 77); });
  } else {
    layer(.1, g => cloudBank(g, BGW, 110, t.far, 81));
    layer(.22, g => { cloudBank(g, BGW, 150, t.mid, 86); ridge(g, t.mid, 236, 26, 3.9); });
    layer(.45, g => { ridge(g, t.near, 250, 24, 6.6); });
  }
  return out;
}

// ---- ground ------------------------------------------------------
function paintGround(L, withFalse) {
  const t = THEMES[L.theme], W = L.W * TS, H = L.H * TS, c = mk(W, H), g = c.getContext('2d');
  const m = new Uint8Array(W * H);
  const sol = (x, y) => { if (x < 0 || x >= L.W) return 1; if (y >= L.H) return L.theme === 'goods' ? 0 : 1; if (y < 0) return L.tiles[x] === SOLID ? 1 : 0; const k = L.tiles[y * L.W + x]; return k === SOLID || (withFalse && k === FALSEW) ? 1 : 0; };
  for (let ty = 0; ty < L.H; ty++) for (let tx = 0; tx < L.W; tx++) {
    if (!sol(tx, ty)) continue;
    for (let y = 0; y < TS; y++) m.fill(1, (ty * TS + y) * W + tx * TS, (ty * TS + y) * W + tx * TS + TS);
    if (t.pat === 'car' || t.pat === 'brick') continue;
    const u = sol(tx, ty - 1), d = sol(tx, ty + 1), l = sol(tx - 1, ty), r = sol(tx + 1, ty), o = (x, y) => { m[(ty * TS + y) * W + tx * TS + x] = 0; };
    if (!u && !l) { o(0, 0); o(1, 0); o(0, 1); } if (!u && !r) { o(15, 0); o(14, 0); o(15, 1); }
    if (!d && !l) { o(0, 15); o(1, 15); o(0, 14); } if (!d && !r) { o(15, 15); o(14, 15); o(15, 14); }
  }
  // distance to open air, and depth below the surface
  const D = new Uint8Array(W * H), U = new Uint8Array(W * H), cap = 26;
  const at = (x, y) => x < 0 || x >= W ? cap : y < 0 ? (m[x] ? cap : 0) : y >= H ? (L.theme === 'goods' ? 0 : cap) : D[y * W + x];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!m[i]) continue; D[i] = Math.min(cap, 1 + Math.min(at(x - 1, y), at(x, y - 1))); U[i] = y === 0 ? cap : m[i - W] ? Math.min(cap, U[i - W] + 1) : 1; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (m[i]) D[i] = Math.min(D[i], 1 + at(x + 1, y), 1 + at(x, y + 1)); }
  const im = g.createImageData(W, H), px = im.data, C = {}; for (const k of ['top', 'top2', 'body', 'body2', 'dark', 'deep']) C[k] = rgb(t[k]);
  const out = rgb(t.deep).map(v => v * .55);
  const lite = C.body.map((v, i) => v + (C.top[i] - v) * .28);
  const opals = ['#ff6fa3', '#58e0c8', '#ffd36b', '#7fa8ff'].map(rgb);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!m[i]) continue;
    const d = D[i], u = U[i], h = hash(x, y), b = BAYER[(y & 3) * 4 + (x & 3)] / 16;
    let col;
    if (t.pat === 'car') {
      const tx = x % TS, edge = d;
      if (u <= 1) col = out; else if (u <= 3) col = C.top; else if (u <= 5) col = C.top2; else if (u === 6) col = out;
      else if (edge === 1) col = out; else if (edge <= 3) col = C.top2; else if (edge === 4) col = out;
      else if (tx === 0) col = C.dark; else if (tx === 1) col = lite; else { col = (x >> 4) % 5 === 2 ? C.body2 : C.body; if (((x >> 4) * 7 + (y >> 4)) % 3 === 0 && b < .18) col = C.dark; }
      if (u === 2 && (x % 12) === 3) col = out;
    } else if (t.pat === 'brick') {
      const row = y >> 3, bx = (x + (row & 1) * 8) & 15, by = y & 7, id = hash((x + (row & 1) * 8) >> 4, row);
      if (d === 1) col = out; else if (u <= 4) col = u === 2 ? C.top : C.top2; else if (u === 5) col = out;
      else if (by === 7 || bx === 15) col = d > 12 ? C.deep : C.dark; else if (by === 0 || bx === 0) col = d > 16 ? C.dark : lite; else col = id > .72 ? C.body2 : id < .1 ? C.dark : C.body;
      if (d > 12 + b * 12 && by !== 7) col = C.dark; if (d > 20 + b * 6) col = C.deep;
    } else {
      const wob = (noise(x / 9, 3.3) * 3) | 0;
      const crust = t.pat === 'salt' ? 6 + wob * 2 : 3 + wob;
      if (d === 1) col = out;
      else if (u <= crust && u < cap) col = u <= 2 + (wob > 1 ? 1 : 0) ? C.top : C.top2;
      else if (u === crust + 1) col = C.dark;
      else {
        const shade = d + b * 7;
        if (shade > 24) col = C.deep; else if (shade > 15) col = C.dark;
        else if (t.pat === 'strata') { const s = (y + noise(x / 22, 1.5) * 12) % 17; col = s < 2 ? C.dark : s < 6 ? C.body2 : s < 7 ? lite : C.body; }
        else if (t.pat === 'rock') { const n = noise(x / 7, y / 6), q = noise(x / 7 + .25, y / 6 + .25); col = n > .62 ? C.body2 : n - q > .1 ? lite : C.body; }
        else if (t.pat === 'twig') { const a = (x + y * 3 + ((noise(x / 14, y / 14) * 30) | 0)) % 11, e = (x * 2 - y + 900) % 13; col = a < 1 || e < 1 ? C.dark : a < 3 ? lite : e < 4 ? C.body2 : C.body; }
        else col = noise(x / 12, y / 5) > .6 ? C.body2 : C.body;
        if (d === 2 && u > crust + 1) col = lite;
      }
      if (t.pat === 'rock' && d > 5 && d < 20 && hash(x >> 1, y >> 1) > .9965) col = opals[(x >> 1) & 3];
      if (t.pat === 'twig' && d > 3 && hash(x >> 2, y >> 2) > .985) col = (x & 3) + (y & 3) < 2 ? [190, 226, 255] : [58, 128, 232];
      if (t.pat === 'strata' && d > 5 && hash(x >> 1, y >> 1) > .992) col = lite;
      void h;
    }
    const o = i * 4; px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  // thin ledges, prickles and surface trimmings
  for (let ty = 0; ty < L.H; ty++) for (let tx = 0; tx < L.W; tx++) {
    const k = L.tiles[ty * L.W + tx], x = tx * TS, y = ty * TS;
    if (k === PLAT) {
      const l = tx > 0 && L.tiles[ty * L.W + tx - 1] === PLAT, r = tx < L.W - 1 && L.tiles[ty * L.W + tx + 1] === PLAT;
      const o = '#' + out.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
      if (L.theme === 'cloud' || L.theme === 'salt' && 0) { R(g, t.top2, x, y + 3, 16, 6); disc(g, t.top2, x + 4, y + 7, 4); disc(g, t.top2, x + 11, y + 8, 4); R(g, '#ffffff', x + (l ? 0 : 2), y, 16 - (l ? 0 : 2) - (r ? 0 : 2), 4); R(g, t.body, x + 4, y + 11, 5, 1); }
      else { R(g, o, x, y, 16, 8); R(g, t.top, x + (l ? 0 : 1), y + 1, 16 - (l ? 0 : 1) - (r ? 0 : 1), 2); R(g, t.top2, x + (l ? 0 : 1), y + 3, 16 - (l ? 0 : 1) - (r ? 0 : 1), 3); R(g, o, x + 7, y + 3, 1, 3); R(g, t.dark, x + 1 + (tx * 5) % 5, y + 4, 4, 1); if (!l || !r) { const bx = l ? x + 11 : x + 2; R(g, o, bx, y + 8, 3, 4); R(g, t.top2, bx + 1, y + 7, 1, 4); } }
    } else if (k === PRICK) {
      for (let i = 0; i < 4; i++) { const bx = x + i * 4, hgt = 8 + Math.floor(hash(tx * 4 + i, 9) * 4); for (let q = 0; q < hgt; q++) { const w = Math.max(1, Math.round(3.4 * (1 - q / hgt))); R(g, '#1d1530', bx + 2 - (w >> 1) - 1, y + 15 - q, w + 2, 1); } for (let q = 0; q < hgt - 1; q++) { const w = Math.max(1, Math.round(3.4 * (1 - q / hgt))); R(g, q > hgt - 4 ? '#ffffff' : '#63d0b6', bx + 2 - (w >> 1), y + 15 - q, w, 1); if (w > 1) R(g, '#2b8d86', bx + 2 - (w >> 1) + w - 1, y + 15 - q); } }
    }
    if (sol(tx, ty) && !sol(tx, ty - 1) && ty > 0 && L.tiles[(ty - 1) * L.W + tx] === AIR && t.tuft && hash(tx, ty + 40) > .42) {
      const q = hash(tx, ty + 41), bx = x + 3 + Math.floor(q * 8);
      if (L.theme === 'salt') { R(g, '#ffffff', bx, y - 1, 5, 2); R(g, '#dfe6f2', bx + 1, y - 2, 2, 1); }
      else if (L.theme === 'bower') { R(g, '#1c4fa8', bx, y - 3, 4, 3); R(g, '#8cc6ff', bx, y - 3, 2, 1); }
      else if (q > .8) { R(g, t.dark, bx, y - 4, 7, 5); R(g, t.body, bx + 1, y - 4, 4, 2); R(g, t.top2, bx + 1, y - 5, 3, 1); }
      else for (let i = 0; i < 5; i++) { const hh = 2 + Math.floor(hash(tx * 9 + i, 3) * 5); R(g, i & 1 ? t.top2 : t.tuft, bx + i * 2 - 3, y - hh, 1, hh + 1); }
    }
  }
  return c;
}
function dirtTile(t) {
  const c = mk(16, 16), g = c.getContext('2d');
  R(g, t.dark, 0, 0, 16, 16);
  for (let i = 0; i < 26; i++) { const x = Math.floor(hash(i, 2) * 14), y = Math.floor(hash(i, 3) * 14); R(g, t.deep, x, y, 4, 4); R(g, hash(i, 4) > .5 ? t.top2 : t.body, x, y, 3, 3); R(g, t.top, x, y, 1, 1); }
  return c;
}

// ---- small things -------------------------------------------------
const INK = '#1a1730';
function drawLeaf(g, x, y, t) {
  const b = Math.round(Math.sin(t * .07 + x * .3) * 1.4); x = Math.round(x); y = Math.round(y) + b;
  R(g, INK, x + 7, y + 7, 3, 7); R(g, INK, x + 2, y + 3, 7, 6); R(g, INK, x + 8, y + 1, 6, 7);
  R(g, '#7ac74f', x + 3, y + 4, 5, 4); R(g, '#c8f08a', x + 3, y + 4, 3, 1); R(g, '#4a9a45', x + 6, y + 7, 2, 1);
  R(g, '#9fe06a', x + 9, y + 2, 4, 5); R(g, '#e2ffb0', x + 11, y + 2, 2, 2); R(g, '#4a9a45', x + 9, y + 6, 2, 1); R(g, '#3f7f3a', x + 8, y + 8, 1, 5);
}
const OPC = ['#ff6fa3', '#ffd36b', '#58e0c8', '#7fa8ff', '#c98bff'];
function drawOpal(g, x, y, t, ghost) {
  const b = Math.round(Math.sin(t * .05) * 2); x = Math.round(x) + 1; y = Math.round(y) + (ghost ? 0 : b);
  const rows = [4, 8, 10, 12, 14, 14, 14, 12, 10, 8, 4], k = t >> 3;
  rows.forEach((w, i) => R(g, INK, x + 7 - w / 2, y + 2 + i, w, 1));
  rows.forEach((w, i) => { if (i && i < 10) for (let q = 1; q < w - 1; q++) R(g, ghost ? '#4b4668' : OPC[((q + i * 2 + k + ((q * i) >> 3)) >> 2) % 5], x + 7 - w / 2 + q, y + 2 + i); });
  if (!ghost) { R(g, '#ffffff', x + 4, y + 4, 3, 1); R(g, '#ffffff', x + 3, y + 5, 2, 2); }
}
function drawDrop(g, x, y, t, off) {
  x = Math.round(x); y = Math.round(y);
  const b = off ? 0 : Math.round(Math.sin(t * .09) * 1.5);
  const rows = [2, 2, 4, 6, 8, 8, 8, 6]; if (off) { g.globalAlpha = .25; }
  rows.forEach((w, i) => R(g, INK, x + 8 - w / 2 - 1, y + 3 + i + b, w + 2, 1)); R(g, INK, x + 6, y + 11 + b, 4, 1); R(g, INK, x + 7, y + 2 + b, 2, 1);
  rows.forEach((w, i) => R(g, i < 4 ? '#8fe7ff' : '#3fb4e8', x + 8 - w / 2, y + 3 + i + b, w, 1)); R(g, '#ffffff', x + 5, y + 7 + b, 1, 2); g.globalAlpha = 1;
}
function drawMug(g, x, y, full = true) {
  R(g, INK, x, y, 10, 10); R(g, INK, x + 9, y + 2, 4, 6); R(g, full ? '#f4efe0' : '#4b4668', x + 1, y + 1, 8, 8); R(g, full ? '#f4efe0' : '#4b4668', x + 10, y + 3, 2, 4); R(g, INK, x + 10, y + 4, 1, 2);
  if (full) { R(g, '#b5653a', x + 1, y + 1, 8, 2); R(g, '#e3a06a', x + 2, y + 1, 3, 1); R(g, '#2fa59b', x + 1, y + 7, 8, 1); R(g, '#cfc7b0', x + 7, y + 3, 2, 4); }
}
function drawPump(g, x, y, on, t) {
  x = Math.round(x); y = Math.round(y);
  R(g, INK, x + 2, y + 13, 12, 3); R(g, '#8b90a8', x + 3, y + 14, 10, 1);
  R(g, INK, x + 5, y + 1, 6, 13); R(g, on ? '#e05a3c' : '#6f7691', x + 6, y + 2, 4, 11); R(g, on ? '#ff9a6b' : '#a5abc2', x + 6, y + 2, 1, 11);
  R(g, INK, x + 1, y + 4, 5, 4); R(g, on ? '#e05a3c' : '#6f7691', x + 2, y + 5, 4, 2); R(g, INK, x + 1, y + 7, 3, 2);
  const a = on ? 4 : 0; R(g, INK, x + 9, y - 1 + a / 2, 6, 3); R(g, '#c9cfe0', x + 9, y + a / 2, 5, 1);
  R(g, INK, x + 6, y - 6, 4, 8); if (on) { const f = (t >> 2) % 3; R(g, '#ffd36b', x + 7, y - 5, 2, 6); R(g, '#fff6cf', x + 7, y - 4, 2, 3); g.globalAlpha = .16; disc(g, '#ffd36b', x + 8, y - 3, 12 + f); g.globalAlpha = 1; if ((t >> 3) % 3) R(g, '#8fe7ff', x + 2, y + 9 + (t >> 2) % 5, 1, 2); } else R(g, '#4b4668', x + 7, y - 5, 2, 6);
}
function drawSignal(g, x, y, k, t) { // k: 0 red and blocked, up to 1 green and clear
  x = Math.round(x); y = Math.round(y);
  R(g, INK, x + 1, y + 12, 14, 4); R(g, '#8b90a8', x + 2, y + 13, 12, 2);
  R(g, INK, x + 5, y - 52, 6, 66); for (let i = 0; i < 64; i++) R(g, (i >> 3) & 1 ? '#f4efe0' : '#d1432f', x + 6, y - 51 + i, 4, 1); R(g, 'rgba(26,23,48,.28)', x + 8, y - 51, 2, 64);
  for (let i = 0; i < 6; i++) R(g, INK, x + 11, y + 6 - i * 9, 4, 1);
  const a = k * .8; for (let i = 0; i < 24; i++) { const ax = x + 5 - i, ay = Math.round(y - 46 + Math.sin(a) * i); R(g, INK, ax, ay - 1, 1, 8); R(g, i > 15 && i < 19 ? '#f4efe0' : '#d1432f', ax, ay, 1, 6); }
  R(g, INK, x + 2, y - 36, 12, 24);
  const red = k < .5; disc(g, red ? '#ff5a43' : '#3b2335', x + 8, y - 30, 4); disc(g, red ? '#23403f' : '#54f0a0', x + 8, y - 19, 4); R(g, '#ffffff', x + 6, red ? y - 33 : y - 22, 2, 1);
  g.globalAlpha = .18 + Math.sin(t * .1) * .05; disc(g, red ? '#ff5a43' : '#54f0a0', x + 8, red ? y - 30 : y - 19, 13); g.globalAlpha = 1;
  if (k < .3) { for (let i = 0; i < 26; i++) { const q = hash(i, 11), w = 5 + Math.floor(hash(i, 12) * 9), ny = y - 24 + Math.floor(hash(i, 13) * 11) - Math.round(Math.abs(q - .5) * 6); R(g, i % 3 ? '#8a5f35' : '#5a3a28', x + 1 + Math.floor(q * 12) - (w >> 1) + 1, ny, w, 1); if (i % 7 === 0) R(g, '#4a8cf0', x + 2 + Math.floor(q * 10), ny - 1, 2, 2); } }
}
function drawSignpost(g, x, y) { x = Math.round(x); y = Math.round(y); R(g, INK, x + 6, y + 8, 4, 8); R(g, '#8a5f35', x + 7, y + 8, 2, 8); R(g, INK, x, y, 16, 10); R(g, '#c99256', x + 1, y + 1, 14, 8); R(g, '#e8b878', x + 1, y + 1, 14, 1); R(g, '#6b452b', x + 3, y + 3, 9, 1); R(g, '#6b452b', x + 3, y + 5, 7, 1); R(g, '#6b452b', x + 3, y + 7, 8, 1); }
function drawValve(g, x, y, on, t) {
  x = Math.round(x); y = Math.round(y); R(g, INK, x + 5, y + 8, 6, 8); R(g, '#6f7691', x + 6, y + 8, 4, 8); R(g, INK, x + 3, y + 13, 10, 3); R(g, '#a5abc2', x + 4, y + 14, 8, 1);
  const cx = x + 8, cy = y + 5, a0 = on ? t * .02 : 0, col = on ? '#54f0a0' : '#ff5a43';
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; R(g, INK, Math.round(cx + Math.cos(a) * 7) - 1, Math.round(cy + Math.sin(a) * 7) - 1, 3, 3); }
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; R(g, col, Math.round(cx + Math.cos(a) * 7), Math.round(cy + Math.sin(a) * 7)); R(g, col, Math.round(cx + Math.cos(a) * 6), Math.round(cy + Math.sin(a) * 6)); }
  for (let s = 0; s < 4; s++) for (let r = 0; r < 6; r++) R(g, col, Math.round(cx + Math.cos(a0 + s * 1.571) * r), Math.round(cy + Math.sin(a0 + s * 1.571) * r)); R(g, '#f4efe0', cx - 1, cy - 1, 2, 2);
}
function drawMover(g, x, y, w, t) { x = Math.round(x); y = Math.round(y); R(g, INK, x, y, w, 9); R(g, '#d7dbe8', x + 1, y + 1, w - 2, 2); R(g, '#8b90a8', x + 1, y + 3, w - 2, 4); for (let i = 4; i < w - 2; i += 8) { R(g, '#ffcf4f', x + i, y + 4, 4, 2); } R(g, INK, x + (w >> 1) - 3, y + 9, 6, 3); R(g, '#ff8a4c', x + (w >> 1) - 2, y + 9, 4, 1 + ((t >> 3) & 1)); }
function drawCrumb(g, x, y, sh) { x += sh ? (hash(sh, x) > .5 ? 1 : -1) : 0; R(g, INK, x, y, 16, 7); R(g, '#d9b98a', x, y + 1, 16, 2); R(g, '#a67c52', x, y + 3, 16, 3); R(g, INK, x + 5, y + 1, 1, 3); R(g, INK, x + 6, y + 4, 1, 2); R(g, INK, x + 11, y + 2, 1, 4); R(g, INK, x + 15, y, 1, 7); }
function drawBelt(g, x, y, dir, t) { R(g, INK, x, y, 16, 16); R(g, '#3d3a55', x, y + 1, 16, 5); const o = ((dir > 0 ? t : -t) >> 1) & 7; for (let i = -8; i < 16; i += 8) for (let k = 0; k < 4; k++) { const ax = x + i + o + (dir > 0 ? k : 3 - k); if (ax >= x && ax < x + 16) { R(g, '#ffcf4f', ax, y + 1 + (k < 2 ? k : 3 - k) + (0)); R(g, '#ffcf4f', ax, y + 5 - (k < 2 ? k : 3 - k)); } } disc(g, '#8b90a8', x + 8, y + 11, 4); disc(g, '#4b4f68', x + 8, y + 11, 2); const a = (dir > 0 ? t : -t) * .12; R(g, '#d7dbe8', Math.round(x + 8 + Math.cos(a) * 3), Math.round(y + 11 + Math.sin(a) * 3)); }
function drawGate(g, x, y) { R(g, INK, x + 2, y, 12, 16); R(g, '#8b90a8', x + 3, y, 10, 16); R(g, '#c9cfe0', x + 3, y, 2, 16); R(g, '#5d6280', x + 11, y, 2, 16); for (let i = 0; i < 4; i++) { R(g, '#ffcf4f', x + 5, y + i * 4, 6, 2); R(g, INK, x + 5 + (i & 1) * 3, y + i * 4, 3, 2); } }
function drawBottle(g, x, y) { x = Math.round(x); y = Math.round(y); R(g, INK, x + 1, y - 1, 5, 4); R(g, INK, x - 1, y + 2, 9, 10); R(g, '#8cc6ff', x + 2, y, 3, 3); R(g, '#3a80e8', x, y + 3, 7, 8); R(g, '#1c4fa8', x + 5, y + 3, 2, 8); R(g, '#d6ecff', x + 1, y + 4, 1, 5); }

// ---- Billie, a tea billy ------------------------------------------
// fx, fy: middle of the feet. a: animation state
function drawHero(g, fx, fy, a) {
  fx = Math.round(fx); fy = Math.round(fy);
  g.save(); g.translate(fx, fy); if (a.dir < 0) g.scale(-1, 1);
  const gold = a.gold, M = gold ? '#ffc640' : '#2fb0a4', HI = gold ? '#fff0a8' : '#8ff0df', LO = gold ? '#c07d1e' : '#1c6f78', SP = gold ? '#fff7d8' : '#d9fff6';
  const run = a.run, k = a.t;
  let bob = 0, l1 = 0, l2 = 0, u1 = 0, u2 = 0;
  if (a.air) { l1 = a.hov ? -1 : -3; l2 = a.hov ? 1 : 3; u1 = a.vy < 0 ? 1 : 0; u2 = a.vy < 0 ? 2 : 0; }
  else if (run) { const s = Math.sin(k * .38), q = Math.cos(k * .38); l1 = Math.round(s * 4); l2 = -l1; u1 = q > .2 ? 2 : 0; u2 = q < -.2 ? 2 : 0; bob = Math.abs(s) > .6 ? 0 : 1; }
  else bob = Math.sin(k * .06) > .55 ? -1 : 0;
  const leg = (x, u, back) => { R(g, INK, x - 2, -6 - u, 4, 5); R(g, back ? '#5a5f78' : '#a5abc2', x - 1, -6 - u, 2, 3); R(g, INK, x - 3, -4 - u, 8, 4); R(g, back ? '#a8392c' : '#ee5c3e', x - 2, -3 - u, 5, 2); if (!back) R(g, '#ffa27e', x - 1, -3 - u, 2, 1); };
  leg(-3 + l2, u2, 1); leg(2 + l1, u1, 0);
  const sq = a.sq || 0, top = -18 - bob + sq, w = 14 + sq, x0 = -(w >> 1), h = 13 - sq;
  // wire handle swings a little behind the movement
  const lag = Math.max(-4, Math.min(4, Math.round(a.lag || 0)));
  for (let i = 0; i <= 12; i++) { const s = i / 12 * Math.PI, hx = Math.round(-Math.cos(s) * 7 + Math.sin(s) * lag), hy = Math.round(top + 1 - Math.sin(s) * 8); R(g, INK, hx - 1, hy - 1, 3, 3); }
  for (let i = 0; i <= 16; i++) { const s = i / 16 * Math.PI, hx = Math.round(-Math.cos(s) * 7 + Math.sin(s) * lag), hy = Math.round(top + 1 - Math.sin(s) * 8); R(g, '#d7dbe8', hx, hy); }
  R(g, INK, lag - 3, top - 9, 7, 4); R(g, '#e8964a', lag - 2, top - 8, 5, 2); R(g, '#ffc98a', lag - 2, top - 8, 3, 1);
  // pot
  R(g, INK, x0 - 1, top + 1, w + 2, h); R(g, INK, x0, top + h, w, 2);
  R(g, M, x0, top + 2, w, h - 2); R(g, M, x0 + 1, top + h, w - 2, 1); R(g, HI, x0 + 1, top + 4, 2, h - 6); R(g, LO, x0 + w - 3, top + 3, 3, h - 3); R(g, LO, x0 + 1, top + h, w - 2, 1);
  R(g, SP, x0 + 4, top + h - 2, 1, 1); R(g, SP, x0 + 8, top + h - 1, 1, 1); R(g, SP, x0 + 3, top + 5, 1, 1); R(g, SP, x0 + 11, top + h - 3, 1, 1);
  R(g, INK, x0 - 2, top - 1, w + 4, 4); R(g, '#f7f2e2', x0 - 1, top, w + 2, 2); R(g, '#5b3a2c', x0 + 1, top, w - 2, 1); R(g, '#c9bfa4', x0 + w - 2, top + 1, 3, 1);
  // face
  const blink = !a.hurt && (k % 190) < 7, ex = 0, ey = top + 5;
  if (a.hurt) { for (const q of [ex - 1, ex + 4]) { R(g, '#ffffff', q - 1, ey, 4, 4); R(g, INK, q - 1, ey); R(g, INK, q + 2, ey); R(g, INK, q, ey + 1, 2, 2); R(g, INK, q - 1, ey + 3); R(g, INK, q + 2, ey + 3); } }
  else if (blink || a.happy) { R(g, INK, ex - 2, ey + 2, 3, 1); R(g, INK, ex + 3, ey + 2, 3, 1); if (a.happy) { R(g, INK, ex - 1, ey + 1); R(g, INK, ex + 4, ey + 1); R(g, M, ex - 1, ey + 2); R(g, M, ex + 4, ey + 2); } }
  else { R(g, INK, ex - 3, ey - 1, 10, 6); R(g, '#ffffff', ex - 2, ey, 4, 4); R(g, '#ffffff', ex + 3, ey, 3, 4); const ly = a.air && !a.hov ? (a.vy < 0 ? 0 : 2) : 1; R(g, INK, ex, ey + ly, 2, 2); R(g, INK, ex + 4, ey + ly, 2, 2); }
  if (a.puff) { R(g, INK, ex + 1, ey + 5, 5, 3); R(g, '#ff9a6b', ex + 2, ey + 6, 3, 1); } else if (!a.hurt) { R(g, INK, ex + 1, ey + 6, 3, 1); if (a.happy) R(g, INK, ex, ey + 5); }
  R(g, '#ff9a8a', ex - 4, ey + 4, 2, 1);
  g.restore();
}

// ---- critters -----------------------------------------------------
function drawFoe(g, e, t) {
  const cx = Math.round(e.x + e.w / 2), by = Math.round(e.y + e.h);
  if (e.bal) { drawBalloon(g, e, t); return; }
  g.save(); g.translate(cx, by); if (e.dir < 0) g.scale(-1, 1);
  if (e.k === 'spin') {
    const f = (t >> 3) & 1; R(g, INK, -5 + f * 2, -3, 4, 3); R(g, INK, 2 - f * 2, -3, 4, 3); R(g, '#c0562f', -4 + f * 2, -2, 2, 1); R(g, '#c0562f', 3 - f * 2, -2, 2, 1);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + f * .17, r = 9 + (i % 3); for (let q = 4; q < r; q++) R(g, q > r - 2 ? '#fff0b0' : i & 1 ? '#e0b048' : '#a87a2e', Math.round(Math.cos(a) * q), Math.round(-8 + Math.sin(a) * q * .9)); }
    disc(g, INK, 0, -8, 6); disc(g, '#d9a441', 0, -8, 5); for (let i = 0; i < 14; i++) R(g, i & 1 ? '#fbdc84' : '#a87a2e', Math.floor(hash(i, 1) * 9) - 4, -12 + Math.floor(hash(i, 2) * 8), 2, 1);
    R(g, '#fff', 0, -10, 2, 3); R(g, '#fff', 4, -10, 2, 3); R(g, INK, 1, -9, 1, 2); R(g, INK, 5, -9, 1, 2); R(g, INK, -1, -12, 3, 1); R(g, INK, 4, -12, 3, 1); R(g, INK, 1, -5, 4, 1);
  } else if (e.k === 'liz') {
    const go = e.st === 2, f = go ? (t >> 1) & 1 : (t >> 4) & 1, up = e.st === 1 || go;
    if (up) { const r = e.st === 1 ? Math.min(12, e.tm) : 9; for (let a = -1.9; a < 1.9; a += .12) for (let q = 2; q < r; q++) R(g, q > r - 2 ? INK : ((a * 4 + 20) | 0) & 1 ? '#ff7a3c' : '#ffd24f', Math.round(5 - Math.cos(a) * q * .55 - 1), Math.round(-9 + Math.sin(a) * q)); }
    R(g, INK, -17, go ? -8 : -5, 10, 3); R(g, '#8b9a3a', -16, go ? -7 : -4, 9, 1);
    R(g, INK, -9, -9, 15, 7); R(g, '#a7b548', -8, -8, 13, 4); R(g, '#dfe58c', -8, -5, 13, 2); for (let i = 0; i < 4; i++) R(g, '#6b7a2c', -7 + i * 3, -8, 2, 2);
    R(g, INK, -7 + f * 3, -3, 4, 3); R(g, INK, 2 - f * 3, -3, 4, 3); R(g, '#a7b548', -6 + f * 3, -3, 2, 2); R(g, '#a7b548', 3 - f * 3, -3, 2, 2);
    R(g, INK, 3, -13, 10, 8); R(g, '#a7b548', 4, -12, 8, 5); R(g, '#dfe58c', 5, -8, 7, 1); R(g, '#fff', 7, -12, 3, 3); R(g, INK, 9, -11, 1, 2); if (up) R(g, '#e0453f', 8, -8, 4, 2);
  } else if (e.k === 'moth') {
    const f = Math.sin(t * .55) > 0; g.globalAlpha = .16 + Math.sin(t * .08) * .04; disc(g, '#ffd36b', 0, -3, 15); g.globalAlpha = 1;
    for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) { const hh = 7 - Math.abs(i - 5), y = f ? -10 - i * .7 : -7 + i * .5; R(g, INK, s * (i + 2) - (s < 0 ? 1 : 0), Math.round(y - hh / 2) - 1, 2, hh + 2); } for (let i = 1; i < 9; i++) { const hh = 7 - Math.abs(i - 5), y = f ? -10 - i * .7 : -7 + i * .5; R(g, i > 5 ? '#f3d9ff' : '#b88ae0', s * (i + 2) - (s < 0 ? 0 : 0), Math.round(y - hh / 2), 1, hh); } }
    R(g, INK, -3, -12, 7, 12); R(g, '#7a5aa8', -2, -11, 5, 5); R(g, '#ffe48a', -2, -6, 5, 5); R(g, '#fff9d8', -1, -5, 2, 3); R(g, '#fff', 0, -10, 2, 2); R(g, INK, 1, -10, 1, 2); R(g, INK, -2, -14, 1, 2); R(g, INK, 2, -14, 1, 2);
  } else if (e.k === 'bear') {
    const hang = e.st === 0 || e.st === 1 || e.st === 4, sh = e.st === 1 ? ((t >> 1) & 1) * 2 - 1 : 0; g.translate(sh, 0);
    const ear = x => { disc(g, INK, x, -12, 4); disc(g, '#8d8296', x, -12, 3); disc(g, '#f2b8c0', x, -12, 1); };
    if (hang) { R(g, INK, -7, -17, 4, 9); R(g, INK, 4, -17, 4, 9); R(g, '#6e6479', -6, -16, 2, 8); R(g, '#6e6479', 5, -16, 2, 8); }
    ear(-6); ear(7); disc(g, INK, 0, -7, 8); disc(g, '#8d8296', 0, -7, 7); disc(g, '#b5abbd', 0, -3, 4); R(g, '#b5abbd', -4, -13, 6, 1);
    const wide = e.st === 2 || e.st === 1; for (const x of [-4, 3]) { R(g, '#fff', x - 1, -10, 3, wide ? 4 : 2); R(g, INK, x, -9, 1, wide ? 2 : 1); } R(g, INK, -1, -8, 3, 4); R(g, '#4a4156', 0, -8, 1, 3);
    if (e.st >= 1 && e.st < 3) { R(g, INK, -3, -4, 7, 3); R(g, '#fff', -2, -4, 1, 2); R(g, '#fff', 2, -4, 1, 2); } if (!hang) { R(g, INK, -8, -3, 5, 3); R(g, INK, 4, -3, 5, 3); R(g, '#6e6479', -7, -2, 3, 1); R(g, '#6e6479', 5, -2, 3, 1); }
    if (e.st === 3) for (let i = 0; i < 3; i++) { const a = t * .1 + i * 2.1; R(g, '#ffe48a', Math.round(Math.cos(a) * 9), Math.round(-18 + Math.sin(a) * 2), 2, 2); }
  }
  g.restore();
}
const BALCOL = { spin: ['#d9a441', '#fbdc84', '#a8742c'], liz: ['#a7b548', '#e7ee9a', '#6b7a2c'], moth: ['#b88ae0', '#f3d9ff', '#7a5aa8'], bear: ['#8d8296', '#c9c0d0', '#5f5569'] };
function drawBalloon(g, e, t) {
  const [m, h, d] = BALCOL[e.k], warn = e.bal < 80 && (e.bal >> 2) & 1, gr = e.grow / 8, r = Math.round(6 + 6 * gr) - (e.sq > 5 ? 1 : 0) + (warn ? -1 : 0);
  const cx = Math.round(e.x + e.w / 2), cy = Math.round(e.y + 7 + (e.sq > 0 ? e.sq * .4 : 0)), s = e.dir < 0 ? -1 : 1;
  const q = (c, x, y, w = 1, hh = 1) => R(g, c, s > 0 ? cx + x : cx - x - w + 1, cy + y, w, hh);
  if (e.k === 'spin') for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; R(g, '#fff0b0', Math.round(cx + Math.cos(a) * (r + 2)), Math.round(cy + Math.sin(a) * (r + 2)), 2, 2); }
  if (e.k === 'moth') { const f = (t >> 2) & 1; for (const z of [-1, 1]) { disc(g, INK, cx + z * (r + 2), cy - 3 + f, 4); disc(g, '#f3d9ff', cx + z * (r + 2), cy - 3 + f, 3); } }
  if (e.k === 'bear') for (const z of [-1, 1]) { disc(g, INK, cx + z * (r - 3), cy - r + 1, 4); disc(g, m, cx + z * (r - 3), cy - r + 1, 3); }
  if (e.k === 'liz') { q(INK, -r - 6, 1, 8, 3); q(m, -r - 5, 2, 7, 1); }
  q(INK, -5, r - 1, 4, 4); q(INK, 2, r - 1, 4, 4); q(d, -4, r, 2, 2); q(d, 3, r, 2, 2);
  disc(g, INK, cx, cy, r + 1); disc(g, warn ? '#ffffff' : d, cx, cy, r); disc(g, m, cx - 1, cy - 1, r - 1); disc(g, h, cx - Math.round(r * .4), cy - Math.round(r * .45), Math.max(1, Math.round(r * .28)));
  q('#fff', 0, -4, 4, 4); q('#fff', 5, -4, 3, 4); q(INK, 2, -3, 2, 2); q(INK, 6, -3, 2, 2); q(INK, 2, 3, 4, 3); q('#ff9a8a', 3, 4, 2, 1); q('#ff9a8a', -2, 2, 2, 1);
}
function drawBoss(g, e, t) {
  const fat = 4 - e.hp, r = 9 + fat * 2, cx = Math.round(e.x + 12), by = Math.round(e.y + 24), fly = e.st === 'fly' || e.st === 'dive' || e.st === 'rise' || e.st === 'gone';
  g.save(); g.translate(cx, by); if (e.dir < 0) g.scale(-1, 1); if (e.st === 'gone') g.rotate(Math.sin(e.tm * .07) * .3);
  const cy = -r - 4, B = '#232a78', H = '#5f7cf0', S = '#3a48b0';
  for (let i = 0; i < 4; i++) { R(g, INK, -r - 9 + i, cy + 1 + i * 2, 12, 3); R(g, i & 1 ? S : B, -r - 8 + i, cy + 2 + i * 2, 11, 1); }
  if (!fly) { const f = e.st === 'strut' ? (t >> 2) & 1 : 0; R(g, INK, -4 + f * 2, -5, 2, 5); R(g, INK, 3 - f * 2, -5, 2, 5); R(g, '#e8c9a0', -5 + f * 2, -2, 5, 2); R(g, '#e8c9a0', 2 - f * 2, -2, 5, 2); }
  disc(g, INK, 0, cy, r + 1); disc(g, B, 0, cy, r); disc(g, S, -1, cy - 1, r - 2); disc(g, H, -Math.round(r * .35), cy - Math.round(r * .4), Math.max(2, Math.round(r * .3)));
  const hx = Math.round(r * .55), hy = cy - r + 1; disc(g, INK, hx, hy, 7); disc(g, B, hx, hy, 6); disc(g, S, hx - 1, hy - 1, 4); for (let i = 0; i < 3; i++) R(g, INK, hx - 4 + i * 2, hy - 9 + (i & 1), 2, 4);
  R(g, INK, hx + 5, hy - 2, 9, 6); R(g, '#f1e3b2', hx + 6, hy - 1, 7, 2); R(g, '#c9a860', hx + 6, hy + 1, 5, 2); disc(g, '#f6d5ff', hx + 2, hy - 1, 3); disc(g, '#a33be0', hx + 2, hy - 1, 2); R(g, INK, hx + 2, hy - 2, 2, 2); R(g, INK, hx - 1, hy - 5, 6, 1);
  const wy = fly ? Math.round(Math.sin(t * (e.st === 'gone' ? .9 : .45)) * 8) : e.st === 'strut' ? -4 : 2;
  for (let i = 0; i < 13; i++) { const y = cy + Math.round(-i * wy / 12); R(g, INK, -2 - i, y - 2, 2, 9 - (i >> 2)); } for (let i = 1; i < 12; i++) { const y = cy + Math.round(-i * wy / 12); R(g, i > 7 ? H : S, -2 - i, y - 1, 1, 7 - (i >> 2)); }
  if (e.st === 'strut') { R(g, INK, hx + 10, hy + 4, 5, 6); R(g, '#3a80e8', hx + 11, hy + 5, 3, 4); R(g, '#d6ecff', hx + 11, hy + 5); }
  g.restore();
}

// ---- lettering ------------------------------------------------------
const GLY = { A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhf', H: 'hhhvhhh', I: 'e44444e', J: '72222ic', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hhpljhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllla', X: 'hha4ahh', Y: 'hha4444', Z: 'v1248gv', 0: 'ehjlphe', 1: '4c4444e', 2: 'eh1248v', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c', '.': '00000cc', ',': '0000cc8', '!': '4444404', '?': 'eh12404', "'": '4480000', '-': '000v000', ':': '0cc0cc0', '/': '01248g0', '%': 'op248j3', '+': '044v440', ' ': '0000000' };
function text(g, s, x, y, col, scale = 1, shadow) {
  s = String(s).toUpperCase();
  if (shadow) { text(g, s, x + scale, y + scale, shadow, scale); }
  g.fillStyle = col;
  for (const ch of s) { const q = GLY[ch] || GLY['?']; for (let r = 0; r < 7; r++) { const b = parseInt(q[r], 32); for (let k = 0; k < 5; k++) if (b >> (4 - k) & 1) g.fillRect(x + k * scale, y + r * scale, scale, scale); } x += 6 * scale; }
}
const textW = (s, scale = 1) => String(s).length * 6 * scale - scale;
function wrap(s, n) { const out = ['']; for (const w of s.split(' ')) { if (out[out.length - 1].length + w.length + 1 > n && out[out.length - 1]) out.push(w); else out[out.length - 1] += (out[out.length - 1] ? ' ' : '') + w; } return out; }

// ---- the night train ------------------------------------------------
function drawTrain(g, x, y, t, len = 3) { // x: front of the engine, heading right. y: top of the rail
  x = Math.round(x); y = Math.round(y);
  const wheel = (wx, r) => { disc(g, INK, wx, y - r, r); disc(g, '#8b90a8', wx, y - r, r - 1); disc(g, INK, wx, y - r, r - 3 > 0 ? r - 3 : 1); const a = t * .15; R(g, '#f4efe0', Math.round(wx + Math.cos(a) * (r - 2)), Math.round(y - r + Math.sin(a) * (r - 2)), 2, 2); };
  R(g, INK, x - 64, y - 30, 60, 24); R(g, '#1f6b6e', x - 40, y - 28, 34, 18); R(g, '#35a39a', x - 40, y - 28, 34, 4); R(g, '#ffcf4f', x - 30, y - 28, 2, 18); R(g, '#ffcf4f', x - 16, y - 28, 2, 18);
  R(g, INK, x - 66, y - 44, 26, 38); R(g, '#a8392c', x - 64, y - 40, 22, 32); R(g, INK, x - 69, y - 46, 32, 4); R(g, INK, x - 60, y - 37, 14, 12); R(g, '#ffe48a', x - 59, y - 36, 12, 10);
  R(g, INK, x - 16, y - 44, 9, 16); R(g, '#35a39a', x - 14, y - 42, 5, 14); R(g, INK, x - 18, y - 47, 13, 4); R(g, INK, x - 30, y - 35, 8, 6); R(g, '#ffcf4f', x - 29, y - 34, 6, 5); R(g, INK, x - 7, y - 24, 5, 8); R(g, '#fff6cf', x - 5, y - 23, 3, 6);
  R(g, INK, x - 66, y - 10, 64, 4); R(g, '#d1432f', x - 64, y - 9, 60, 2); for (let i = 0; i < 7; i++) R(g, INK, x - 4 + i, y - 8 + i, 2, 8 - i);
  wheel(x - 54, 7); wheel(x - 38, 7); wheel(x - 16, 5); R(g, '#c9cfe0', x - 54, y - 7 + Math.round(Math.sin(t * .15) * 3), 18, 2);
  for (let c = 0; c < len; c++) { const cx = x - 72 - c * 62; R(g, INK, cx - 2, y - 12, 8, 3); R(g, INK, cx - 56, y - 38, 56, 31); R(g, '#8a3a4a', cx - 54, y - 34, 52, 24); R(g, '#f1d9a0', cx - 54, y - 34, 52, 3); R(g, '#f1d9a0', cx - 54, y - 14, 52, 2); R(g, INK, cx - 59, y - 41, 62, 4); R(g, '#5b2336', cx - 57, y - 40, 58, 1); for (let i = 0; i < 4; i++) { R(g, INK, cx - 51 + i * 13, y - 30, 10, 12); R(g, '#ffe48a', cx - 50 + i * 13, y - 29, 8, 10); R(g, '#fff6cf', cx - 50 + i * 13, y - 29, 8, 3); } wheel(cx - 44, 5); wheel(cx - 12, 5); }
}
