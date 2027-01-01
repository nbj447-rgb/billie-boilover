// ---------------------------------------------------------------
// sim.js: the rules of the game. No drawing and no sound in here,
// so the same code can be run and checked outside a browser.
// Runs at a fixed 60 steps a second.
// ---------------------------------------------------------------
const TS = 16;
const AIR = 0, SOLID = 1, PLAT = 2, PRICK = 3, DIRT = 4, CRUM = 5, CONR = 6, CONL = 7, FALSEW = 8, GATE = 9;
const isSolid = t => t === SOLID || t === DIRT || t === CONR || t === CONL || t === GATE;
const PHY = {
  run: 1.75, accG: 0.17, accA: 0.13, friG: 0.24, friA: 0.07,
  jump: -4.6, gUp: 0.19, gCut: 0.5, gDown: 0.27, fall: 4.4,
  coyote: 7, buffer: 8, hoverAcc: 0.55, hoverMax: -0.75, hoverCost: 2,
  bounce: -6.2, bounceLow: -4.4, puffLen: 36, puffCool: 20, cups: 3
};
const HERO_W = 10, HERO_H = 15;

function tileAt(S, tx, ty) {
  if (tx < 0 || tx >= S.W) return SOLID;
  if (ty < 0 || ty >= S.H) return AIR;
  return S.tiles[ty * S.W + tx];
}
function hitsSolid(S, x, y, w, h) {
  const x0 = Math.floor(x / TS), x1 = Math.floor((x + w - 0.001) / TS);
  const y0 = Math.floor(y / TS), y1 = Math.floor((y + h - 0.001) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (isSolid(tileAt(S, tx, ty))) return true;
  return false;
}
function moveX(S, b, dx) {
  if (!dx) return false;
  const nx = b.x + dx;
  if (!hitsSolid(S, nx, b.y, b.w, b.h)) { b.x = nx; return false; }
  if (dx > 0) b.x = Math.max(b.x, Math.floor((nx + b.w - 0.001) / TS) * TS - b.w);
  else b.x = Math.min(b.x, (Math.floor(nx / TS) + 1) * TS);
  return true;
}
// Returns 0 (free), 1 (landed) or -1 (bumped a ceiling). b.on is the tile index stood on.
function moveY(S, b, dy) {
  const ny = b.y + dy;
  if (dy < 0) {
    if (!hitsSolid(S, b.x, ny, b.w, b.h)) { b.y = ny; return 0; }
    b.y = (Math.floor(ny / TS) + 1) * TS;
    return -1;
  }
  const feet = b.y + b.h, nf = ny + b.h;
  const x0 = Math.floor(b.x / TS), x1 = Math.floor((b.x + b.w - 0.001) / TS);
  const ty0 = Math.floor((feet - 0.001) / TS), ty1 = Math.floor(nf / TS);
  for (let ty = ty0; ty <= ty1; ty++) {
    const top = ty * TS;
    if (top < feet - 0.01 || top > nf) continue;
    let on = -1;
    for (let tx = x0; tx <= x1; tx++) {
      const t = tileAt(S, tx, ty);
      if (isSolid(t) || t === PLAT || t === CRUM) { on = ty * S.W + tx; if (t !== CRUM) break; }
    }
    if (on >= 0) { b.y = top - b.h; b.on = on; return 1; }
  }
  b.y = ny;
  return 0;
}
const hit = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

const SIZES = { spin: [14, 13], liz: [18, 11], moth: [14, 11], bear: [14, 13], boss: [24, 24], bottle: [7, 11] };
const isFoe = k => k === 'spin' || k === 'liz' || k === 'moth' || k === 'bear';

function newGame(L, cp) {
  const S = {
    L, W: L.W, H: L.H, tiles: Uint8Array.from(L.tiles), t: 0, ev: [], mode: 'play', mt: 0,
    cp: { x: L.start[0] * TS + 3, y: (L.start[1] + 1) * TS - HERO_H }, leaves: 0, opals: 0, crum: [],
    p: null, ents: L.ents.map(e => makeEnt(e)), prev: { j: false, p: false }, puff: null
  };
  if (cp) S.cp = { x: cp.x, y: cp.y };
  S.p = makeHero(S.cp);
  return S;
}
function makeHero(at) {
  return { x: at.x, y: at.y, vx: 0, vy: 0, w: HERO_W, h: HERO_H, dir: 1, gr: false, coy: 0, buf: 0, steam: 100, air: 0, hov: false, cups: PHY.cups, inv: 0, stun: 0, cool: 0, ride: -1, on: -1, still: 0 };
}
function makeEnt(d) {
  const e = Object.assign({}, d);
  if (isFoe(e.k)) {
    const [w, h] = SIZES[e.k];
    e.w = w; e.h = h;
    e.x = d.tx * TS + 8 - w / 2;
    e.y = e.k === 'moth' ? d.ty * TS + 8 - h / 2 : e.k === 'bear' ? d.ty * TS : (d.ty + 1) * TS - h;
    e.hx = e.x; e.hy = e.y; e.vx = 0; e.vy = 0; e.dir = d.dir || -1; e.st = 0; e.tm = 0; e.bal = 0;
    if (e.k === 'spin') e.vx = 0.4 * e.dir;
  } else if (e.k === 'boss') {
    e.w = 24; e.h = 24; e.x = d.tx * TS; e.y = d.ty * TS; e.st = 'wait'; e.tm = 0; e.hp = 4; e.side = 1; e.dir = -1; e.sx = e.x; e.sy = e.y; e.gx = 0;
  } else if (e.k === 'mover') {
    const q = moverPos(e, 0); e.x = q[0]; e.y = q[1]; e.px = e.x; e.py = e.y;
  } else if (e.k === 'vent') {
    e.x = d.tx * TS; e.y = (d.ty + 1 - d.hh) * TS; e.w = TS; e.h = d.hh * TS; e.live = true;
  } else {
    e.x = d.tx * TS; e.y = d.ty * TS; e.w = TS; e.h = TS; e.got = 0;
  }
  return e;
}
function moverPos(e, t) {
  const k = (1 - Math.cos((t / e.per + (e.ph || 0)) * Math.PI * 2)) / 2;
  return [(e.x0 + (e.x1 - e.x0) * k) * TS, (e.y0 + (e.y1 - e.y0) * k) * TS];
}
function emit(S, k, x, y, n) { S.ev.push({ k, x, y, n }); }

function hurt(S, fromX) {
  const p = S.p;
  if (p.inv > 0 || S.mode !== 'play') return;
  p.cups--; p.inv = 100; p.stun = 14; p.vy = -3; p.ride = -1; p.gr = false; p.hov = false;
  p.vx = (p.x + p.w / 2 < fromX ? -1 : 1) * 1.6;
  emit(S, 'hurt', p.x + 5, p.y + 7);
  if (p.cups <= 0) { S.mode = 'dead'; S.mt = 0; emit(S, 'dead', p.x + 5, p.y + 7); }
}
function respawn(S) {
  S.mode = 'play'; S.mt = 0; S.p = makeHero(S.cp); S.puff = null;
  S.p.inv = 60;
  for (let i = S.ents.length - 1; i >= 0; i--) {
    const e = S.ents[i];
    if (isFoe(e.k)) S.ents[i] = makeEnt(e);
    else if (e.k === 'boss') { const f = makeEnt(e); S.ents[i] = f; }
    else if (e.k === 'bottle') S.ents.splice(i, 1);
  }
  for (const c of S.crum) S.tiles[c.i] = CRUM;
  S.crum = [];
  emit(S, 'respawn', S.p.x + 5, S.p.y + 7);
}

function step(S, I) {
  S.t++; S.ev.length = 0;
  const p = S.p;
  const jp = I.j && !S.prev.j, pp = I.p && !S.prev.p;
  S.prev.j = I.j; S.prev.p = I.p;
  if (S.mode === 'dead') { if (++S.mt > 50) respawn(S); return; }

  // moving platforms
  for (let i = 0; i < S.ents.length; i++) {
    const e = S.ents[i];
    if (e.k !== 'mover') continue;
    e.px = e.x; e.py = e.y;
    const q = moverPos(e, S.t); e.x = q[0]; e.y = q[1];
    if (p.ride === i) {
      moveX(S, p, e.x - e.px);
      if (!hitsSolid(S, p.x, e.y - p.h, p.w, p.h)) p.y = e.y - p.h;
    }
  }

  if (S.mode === 'win') {
    S.mt++;
    p.vx *= 0.85; p.vy = Math.min(p.vy + PHY.gDown, PHY.fall);
    moveX(S, p, p.vx); if (moveY(S, p, p.vy) === 1) { p.vy = 0; p.gr = true; }
    stepEnts(S);
    return;
  }

  // ---- hero ----
  if (p.inv > 0) p.inv--;
  if (p.cool > 0) p.cool--;
  if (p.stun > 0) p.stun--;
  const ctl = p.stun === 0;
  const want = ctl ? (I.r ? 1 : 0) - (I.l ? 1 : 0) : 0;
  if (want) p.dir = want;
  const acc = p.gr ? PHY.accG : PHY.accA, fri = p.gr ? PHY.friG : PHY.friA;
  if (want) {
    const rev = p.vx * want < 0 ? 1.8 : 1;
    p.vx += want * acc * rev;
    if (Math.abs(p.vx) > PHY.run) p.vx = PHY.run * Math.sign(p.vx);
  } else if (ctl) p.vx = Math.abs(p.vx) <= fri ? 0 : p.vx - fri * Math.sign(p.vx);

  if (p.gr) { p.coy = PHY.coyote; p.steam = Math.min(100, p.steam + 5); p.air = 0; } else if (p.coy > 0) p.coy--;
  if (jp) { p.buf = PHY.buffer; if (!p.gr && p.coy === 0) p.air = 1; }
  else if (p.buf > 0) p.buf--;
  p.hov = false;
  if (ctl && p.buf > 0 && (p.gr || p.coy > 0)) {
    p.vy = PHY.jump; p.gr = false; p.coy = 0; p.buf = 0; p.air = 0; p.ride = -1; p.cut = 1;
    emit(S, 'jump', p.x + 5, p.y + p.h);
  } else if (!p.gr && p.air > 0) {
    if (I.j) { p.air++; if (p.air > 3 && p.steam > 0) { p.hov = true; p.cut = 0; } } else p.air = 0;
  }
  if (p.hov) {
    p.steam = Math.max(0, p.steam - PHY.hoverCost);
    if (p.vy > PHY.hoverMax) p.vy = Math.max(PHY.hoverMax, p.vy - PHY.hoverAcc); else p.vy += PHY.gUp;
    if (S.t % 6 === 0) emit(S, 'hover', p.x + 5, p.y + p.h);
  } else if (p.vy < 0) p.vy += p.cut && !I.j ? PHY.gCut : PHY.gUp;
  else p.vy = Math.min(PHY.fall, p.vy + PHY.gDown);

  // bore vents lift you
  for (const e of S.ents) {
    if (e.k !== 'vent') continue;
    const cyc = e.on + e.off;
    e.live = !e.off || (S.t + (e.ph || 0)) % cyc < e.on;
    if (e.live && hit(p.x, p.y, p.w, p.h, e.x + 1, e.y, e.w - 2, e.h)) {
      p.vy = Math.max(-3.1, p.vy - 0.62); p.cut = 0; p.steam = 100; p.ride = -1; p.gr = false;
    }
  }

  // move
  if (moveX(S, p, p.vx)) p.vx = 0;
  const wasGr = p.gr, oldFeet = p.y + p.h, vy0 = p.vy;
  p.on = -1;
  const r = moveY(S, p, p.vy);
  p.gr = false;
  let rode = -1;
  if (r === 1) { p.gr = true; p.vy = 0; } else if (r === -1) { p.vy = 0; }
  if (!p.gr && p.vy >= 0) {
    for (let i = 0; i < S.ents.length; i++) {
      const e = S.ents[i];
      if (e.k !== 'mover') continue;
      if (p.x + p.w > e.x && p.x < e.x + e.w && oldFeet <= Math.max(e.y, e.py) + 3 && p.y + p.h >= e.y - 1) {
        p.y = e.y - p.h; p.vy = 0; p.gr = true; rode = i; break;
      }
    }
  }
  p.ride = rode;
  if (p.gr && !wasGr && vy0 > 1.5) emit(S, 'land', p.x + 5, p.y + p.h);
  if (p.gr && p.on >= 0) {
    const t = S.tiles[p.on];
    if (t === CONR || t === CONL) moveX(S, p, t === CONR ? 0.8 : -0.8);
    if (t === CRUM) {
      const y = Math.floor(p.on / S.W), x0 = Math.floor(p.x / TS), x1 = Math.floor((p.x + p.w - 0.001) / TS);
      for (let tx = x0; tx <= x1; tx++) {
        const i = y * S.W + tx;
        if (S.tiles[i] === CRUM && !S.crum.some(c => c.i === i)) { S.crum.push({ i, t: 0 }); emit(S, 'creak', tx * TS + 8, y * TS); }
      }
    }
  }
  for (let n = S.crum.length - 1; n >= 0; n--) {
    const c = S.crum[n]; c.t++;
    const cx = (c.i % S.W) * TS, cy = Math.floor(c.i / S.W) * TS;
    if (c.t === 32) { S.tiles[c.i] = AIR; emit(S, 'crumble', cx + 8, cy + 4); }
    if (c.t > 190 && !hit(p.x, p.y, p.w, p.h, cx, cy, TS, TS)) { S.tiles[c.i] = CRUM; S.crum.splice(n, 1); }
  }
  p.still = p.gr && Math.abs(p.vx) < 0.1 ? p.still + 1 : 0;

  // puff
  if (pp && ctl && p.cool === 0) {
    p.cool = PHY.puffCool;
    S.puff = { t: 0, dir: p.dir };
    emit(S, 'puff', p.x + 5 + p.dir * 8, p.y + 7, p.dir);
  }
  if (S.puff) {
    const q = S.puff; q.t++;
    const len = Math.min(PHY.puffLen, 10 + q.t * 5);
    q.x = q.dir > 0 ? p.x + 4 : p.x + p.w - 4 - len; q.y = p.y - 4; q.w = len; q.h = 20;
    puffTiles(S, q);
    if (q.t > 8) S.puff = null;
  }

  // hazards
  const hx0 = Math.floor((p.x + 2) / TS), hx1 = Math.floor((p.x + p.w - 2.001) / TS), hy = Math.floor((p.y + p.h - 3) / TS);
  for (let tx = hx0; tx <= hx1; tx++) if (tileAt(S, tx, hy) === PRICK && (p.y + p.h - 3) % TS > 6) { hurt(S, tx * TS + 8); break; }
  if (S.mode === 'play' && p.y > S.H * TS + 20) { S.mode = 'dead'; S.mt = 0; emit(S, 'fell', p.x + 5, S.H * TS - 8); return; }

  stepEnts(S);
}

function puffTiles(S, q) {
  const x0 = Math.floor(q.x / TS), x1 = Math.floor((q.x + q.w) / TS), y0 = Math.floor((q.y + 4) / TS), y1 = Math.floor((q.y + q.h - 6) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (tileAt(S, tx, ty) !== DIRT) continue;
    // a loose pile goes all at once, upwards and downwards
    for (let y = ty; tileAt(S, tx, y) === DIRT; y--) { S.tiles[y * S.W + tx] = AIR; emit(S, 'dirt', tx * TS + 8, y * TS + 8); }
    for (let y = ty + 1; tileAt(S, tx, y) === DIRT; y++) { S.tiles[y * S.W + tx] = AIR; emit(S, 'dirt', tx * TS + 8, y * TS + 8); }
  }
}

function bounceOff(S, e) {
  const p = S.p;
  p.y = e.y - p.h; p.vy = S.prev.j ? PHY.bounce : PHY.bounceLow; p.gr = false; p.cut = 0; p.air = 0; p.coy = 0; p.ride = -1; p.steam = 100; p.buf = 0;
  e.sq = 10;
  emit(S, 'bounce', e.x + e.w / 2, e.y);
}

function stepEnts(S) {
  const p = S.p, q = S.puff;
  for (let i = 0; i < S.ents.length; i++) {
    const e = S.ents[i];
    if (e.k === 'mover' || e.k === 'vent' || e.k === 'sign') continue;
    if (isFoe(e.k)) { stepFoe(S, e); continue; }
    if (e.k === 'boss') { stepBoss(S, e); continue; }
    if (e.k === 'bottle') {
      e.vy += 0.1; e.y += e.vy;
      if (hit(e.x, e.y, e.w, e.h, p.x, p.y, p.w, p.h)) { hurt(S, e.x); e.dead = 1; }
      if (q && hit(e.x, e.y, e.w, e.h, q.x, q.y, q.w, q.h)) e.dead = 1;
      if (isSolid(tileAt(S, Math.floor((e.x + 3) / TS), Math.floor((e.y + e.h) / TS)))) e.dead = 1;
      if (e.dead) { emit(S, 'smash', e.x + 3, e.y + 8); S.ents.splice(i--, 1); }
      continue;
    }
    if (e.got) { if (e.k === 'drop' && --e.got === 0) emit(S, 'dropback', e.x + 8, e.y + 8); continue; }
    if (e.k === 'valve') {
      if (q && hit(q.x, q.y, q.w, q.h, e.x, e.y, 16, 16)) {
        e.got = 1; emit(S, 'valve', e.x + 8, e.y + 8);
        for (const g of S.L.gates) if (g.id === e.id) for (let y = g.y0; y <= g.y1; y++) { S.tiles[y * S.W + g.x] = AIR; emit(S, 'gate', g.x * TS + 8, y * TS + 8); }
      }
      continue;
    }
    if (!hit(p.x - 2, p.y - 2, p.w + 4, p.h + 4, e.x + 2, e.y + 2, 12, 12) || S.mode !== 'play') continue;
    if (e.k === 'leaf') { e.got = 1; S.leaves++; emit(S, 'leaf', e.x + 8, e.y + 8); if (S.leaves % 40 === 0 && p.cups < PHY.cups) { p.cups++; emit(S, 'cup', p.x + 5, p.y); } }
    else if (e.k === 'opal') { e.got = 1; S.opals |= 1 << e.n; emit(S, 'opal', e.x + 8, e.y + 8, e.n); }
    else if (e.k === 'drop') { if (p.steam < 100) { e.got = 200; p.steam = 100; emit(S, 'drop', e.x + 8, e.y + 8); } }
    else if (e.k === 'cup') { if (p.cups < PHY.cups) { e.got = 1; p.cups++; emit(S, 'cup', e.x + 8, e.y + 8); } }
    else if (e.k === 'pump') {
      for (const o of S.ents) if (o.k === 'pump') o.got = 0;
      e.got = 1; p.cups = PHY.cups;
      S.cp = { x: e.x + 3, y: e.y + 16 - HERO_H };
      emit(S, 'pump', e.x + 8, e.y);
    } else if (e.k === 'exit') { e.got = 1; S.mode = 'win'; S.mt = 0; emit(S, 'win', e.x + 8, e.y); }
  }
}

function stepFoe(S, e) {
  const p = S.p, q = S.puff;
  if (e.sq > 0) e.sq--;
  const near = Math.abs(e.x - p.x) < 420;
  if (!near && !e.bal) return;
  if (q && hit(q.x, q.y, q.w, q.h, e.x, e.y, e.w, e.h)) {
    if (!e.bal) { e.by = Math.min(e.y - 14, e.y); if (e.k === 'moth' || e.k === 'bear') e.by = e.y; emit(S, 'swell', e.x + e.w / 2, e.y + e.h / 2); e.vx = q.dir * 0.5; e.grow = 0; }
    else if (q.t === 1) e.vx = q.dir * 1.3;
    e.bal = 360;
  }
  if (e.bal) {
    // swollen up: harmless, floats, and good to bounce on
    e.bal--; e.grow = Math.min(8, e.grow + 1);
    e.vx *= 0.96; if (Math.abs(e.vx) > 0.02) moveX(S, e, e.vx);
    const ty = e.by + Math.sin(e.bal * 0.06) * 1.5;
    const dy = Math.max(-0.7, Math.min(0.7, ty - e.y));
    if (!hitsSolid(S, e.x, e.y + dy, e.w, e.h)) e.y += dy;
    if (S.mode === 'play' && p.vy > 0 && hit(p.x, p.y, p.w, p.h, e.x - 4, e.y - 5, e.w + 8, 13) && p.y + p.h < e.y + 9) { const keep = e.y; e.y -= 3; bounceOff(S, e); e.y = keep; }
    if (e.bal === 0) { emit(S, 'shrink', e.x + e.w / 2, e.y + e.h / 2); e.vy = 0; e.st = 0; e.tm = 0; e.vx = e.k === 'spin' ? 0.4 * e.dir : 0; if (e.k === 'bear') e.st = 2; }
    return;
  }
  if (e.k === 'spin') {
    e.vy = Math.min(4, e.vy + 0.25);
    const g = moveY(S, e, e.vy); if (g) e.vy = 0;
    if (g === 1) {
      const ahead = Math.floor((e.vx > 0 ? e.x + e.w + 1 : e.x - 1) / TS), fl = tileAt(S, ahead, Math.floor((e.y + e.h + 4) / TS));
      const edge = !(isSolid(fl) || fl === PLAT || fl === CRUM);
      if (moveX(S, e, e.vx) || edge) e.vx = -e.vx;
      e.dir = Math.sign(e.vx) || 1;
    }
  } else if (e.k === 'liz') {
    e.vy = Math.min(4, e.vy + 0.25);
    const g = moveY(S, e, e.vy); if (g) e.vy = 0;
    const dx = p.x + p.w / 2 - (e.x + e.w / 2), dy = p.y + p.h - (e.y + e.h);
    e.tm++;
    if (e.st === 0) { if (Math.abs(dx) < 100 && Math.abs(dy) < 26 && e.tm > 20) { e.st = 1; e.tm = 0; e.dir = Math.sign(dx) || 1; emit(S, 'frill', e.x + 9, e.y); } }
    else if (e.st === 1) { if (e.tm > 34) { e.st = 2; e.tm = 0; } }
    else if (e.st === 2) {
      const ahead = Math.floor((e.dir > 0 ? e.x + e.w + 2 : e.x - 2) / TS), fl = tileAt(S, ahead, Math.floor((e.y + e.h + 4) / TS));
      if (!(isSolid(fl) || fl === PLAT || fl === CRUM) || moveX(S, e, e.dir * 1.9) || e.tm > 70) { e.st = 3; e.tm = 0; }
    } else if (e.tm > 60) { e.st = 0; e.tm = 0; }
  } else if (e.k === 'moth') {
    const tx = e.hx + Math.sin(S.t * 0.018 + e.hx) * (e.rx === undefined ? 20 : e.rx), ty = e.hy + Math.sin(S.t * 0.031 + e.hx * 2) * (e.ry === undefined ? 8 : e.ry);
    e.dir = tx > e.x ? 1 : -1;
    e.x += Math.max(-0.9, Math.min(0.9, tx - e.x)); e.y += Math.max(-0.9, Math.min(0.9, ty - e.y));
  } else if (e.k === 'bear') {
    e.tm++;
    const dx = p.x + p.w / 2 - (e.x + e.w / 2);
    if (e.st === 0) { if (Math.abs(dx) < 30 && p.y > e.y && p.y - e.y < 170 && e.tm > 20) { e.st = 1; e.tm = 0; emit(S, 'rustle', e.x + 7, e.y + 6); } }
    else if (e.st === 1) { if (e.tm > 24) { e.st = 2; e.tm = 0; e.vy = 0; } }
    else if (e.st === 2) { e.vy = Math.min(4, e.vy + 0.2); if (moveY(S, e, e.vy) === 1) { e.vy = 0; e.st = 3; e.tm = 0; emit(S, 'thud', e.x + 7, e.y + 13); } }
    else if (e.st === 3) { if (e.tm > 80) { e.st = 4; e.tm = 0; } }
    else { e.y = Math.max(e.hy, e.y - 0.8); if (hitsSolid(S, e.x, e.y, e.w, e.h) || e.y <= e.hy) { e.y = e.hy; e.st = 0; e.tm = 0; } }
  }
  if (S.mode !== 'play') return;
  if (hit(p.x + 1, p.y + 1, p.w - 2, p.h - 2, e.x + 1, e.y + 2, e.w - 2, e.h - 2)) {
    // landing on soft ones is a small hop; spinifex is all prickles
    if (e.k !== 'spin' && p.vy > 0.6 && p.y + p.h < e.y + 8) { bounceOff(S, e); p.vy = PHY.bounceLow; }
    else hurt(S, e.x + e.w / 2);
  }
}

// The bowerbird. He can only be puffed while he struts on the ground.
function stepBoss(S, e) {
  const p = S.p, q = S.puff, A = S.L.arena, rage = 4 - e.hp;
  e.tm++;
  const floorY = A.floor * TS - e.h, perchY = A.perch * TS - e.h;
  const px = s => (s < 0 ? A.lx : A.rx) * TS;
  if (e.st === 'wait') { e.x = px(1); e.y = perchY; if (e.tm > 100) set('perch'); }
  else if (e.st === 'perch') { e.dir = -e.side; if (e.tm > 62 - rage * 9) { e.n = (e.n || 0) + 1; if (e.n % 3 === 0) { e.gx = Math.max(A.lx * TS + 40, Math.min(A.rx * TS - 40, p.x + (p.x < e.x ? 46 : -46))); set('dive'); } else set('fly'); emit(S, 'squawk', e.x + 12, e.y + 8); } }
  else if (e.st === 'fly') {
    const d = 118 - rage * 11, k = e.tm / d, x0 = px(e.side), x1 = px(-e.side);
    e.dir = -e.side;
    e.x = x0 + (x1 - x0) * k; e.y = perchY + Math.sin(k * Math.PI) * 22;
    const every = Math.round(d / (3 + Math.min(2, rage)));
    if (e.tm % every === Math.floor(every / 2)) { S.ents.push({ k: 'bottle', x: e.x + 9, y: e.y + 20, w: 7, h: 11, vy: 0.4 }); emit(S, 'throw', e.x + 12, e.y + 20); }
    if (k >= 1) { e.side = -e.side; set('perch'); }
  } else if (e.st === 'dive') {
    const k = Math.min(1, e.tm / 50), s = k * k * (3 - 2 * k);
    e.dir = e.gx > e.sx ? 1 : -1;
    e.x = e.sx + (e.gx - e.sx) * s; e.y = e.sy + (floorY - e.sy) * k * k;
    if (k >= 1) { set('strut'); emit(S, 'thud', e.x + 12, e.y + 24); }
  } else if (e.st === 'strut') {
    e.dir = p.x > e.x + 12 ? 1 : -1; e.y = floorY;
    if (q && hit(q.x, q.y, q.w, q.h, e.x, e.y, e.w, e.h)) {
      e.hp--; emit(S, 'bosshit', e.x + 12, e.y + 12, e.hp); set(e.hp <= 0 ? 'gone' : 'rise');
    } else if (e.tm > 130) set('rise');
  } else if (e.st === 'rise') {
    const k = Math.min(1, e.tm / 55), s = k * k * (3 - 2 * k), tx = px(e.side);
    e.x = e.sx + (tx - e.sx) * s; e.y = e.sy + (perchY - e.sy) * s; e.dir = tx > e.sx ? 1 : -1;
    if (k >= 1) set('perch');
  } else if (e.st === 'gone') {
    e.y -= 0.35 + e.tm * 0.006; e.x += Math.sin(e.tm * 0.08) * 1.2;
    if (e.tm === 170) { S.mode = 'win'; S.mt = 0; emit(S, 'win', e.x, e.y); }
    return;
  }
  if (S.mode === 'play' && e.st !== 'wait' && e.st !== 'rise' && hit(p.x + 1, p.y + 1, p.w - 2, p.h - 2, e.x + 4, e.y + 4, e.w - 8, e.h - 6)) {
    if (p.vy > 0.5 && p.y + p.h < e.y + 14) bounceOff(S, e); else if (e.st !== 'strut' || e.tm > 20) hurt(S, e.x + 12);
  }
  function set(s) { e.st = s; e.tm = 0; e.sx = e.x; e.sy = e.y; }
}
