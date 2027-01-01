// ---------------------------------------------------------------
// main.js: screens, touch controls, saving, and drawing each frame.
// ---------------------------------------------------------------
const $ = id => document.getElementById(id);
const cv = $('game'), cx = cv.getContext('2d');
let VW = 400, VH = 200, scale = 2, portrait = false, insL = 0, insR = 0, insT = 0;
let screen_ = 'title', paused = false, tick = 0;
let S = null, lvl = 0, view = null, fx = [], cam = { x: 0, y: 0 }, shake = 0, wipe = 0, wipeDir = 0, wipeThen = null, intro = 0, hero = { lag: 0, lv: 0, sq: 0, t: 0 }, levelT = 0, note = '', noteT = 0;
let mp = { x: 0, y: 0, dir: 1, t: 0, run: false }, mapReady = false, endT = 0;
const TOUCHY = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

// ---- saving ---------------------------------------------------------
const KEY = 'billie-boilover-1';
let saveOK = true;
const fresh = () => ({ v: 1, done: 0, op: 0, leaf: {}, best: {}, mx: -1, my: -1, snd: 1, res: null });
let save = fresh();
function load() {
  try { const q = localStorage.getItem(KEY); if (q) { const o = JSON.parse(q); if (o && o.v === 1) save = Object.assign(fresh(), o); } localStorage.setItem(KEY + '-t', '1'); localStorage.removeItem(KEY + '-t'); } catch (e) { saveOK = false; }
}
function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); saveOK = true; } catch (e) { saveOK = false; } }
const isDone = i => (save.done >> i & 1) === 1;
const opBase = [0, 3, 6, 9, 12, 15, -1, 18];
const opalHas = (l, n) => opBase[l] >= 0 && (save.op >> (opBase[l] + n) & 1) === 1;
const opalCount = () => { let n = 0; for (let i = 0; i < 21; i++) n += save.op >> i & 1; return n; };
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode() { let n = BigInt(save.done & 255) | BigInt(save.op >>> 0) << 8n; let c = 0; for (let i = 0; i < 4; i++) c = (c * 31 + Number(n >> BigInt(i * 8) & 255n) + 7) & 255; n |= BigInt(c) << 32n; let s = ''; for (let i = 0; i < 8; i++) s += ALPHA[Number(n >> BigInt(i * 5) & 31n)]; return s.slice(0, 4) + '-' + s.slice(4); }
function readCode(t) { t = String(t).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (t.length !== 8) return false; let n = 0n; for (let i = 0; i < 8; i++) { const k = ALPHA.indexOf(t[i]); if (k < 0) return false; n |= BigInt(k) << BigInt(i * 5); } let c = 0; for (let i = 0; i < 4; i++) c = (c * 31 + Number(n >> BigInt(i * 8) & 255n) + 7) & 255; if (Number(n >> 32n & 255n) !== c) return false; save.done |= Number(n & 255n); save.op |= Number(n >> 8n & 0x1fffffn); save.res = null; store(); return true; }

// ---- screen size -----------------------------------------------------
function resize() {
  const w = window.innerWidth, h = window.innerHeight, dpr = Math.max(1, Math.min(4, window.devicePixelRatio || 1));
  const cs = getComputedStyle($('safe')), px = k => parseFloat(cs[k]) || 0;
  const sl = px('paddingLeft'), sr = px('paddingRight'), st = px('paddingTop'), sb = px('paddingBottom');
  portrait = h > w * 1.02;
  document.body.classList.toggle('portrait', portrait); document.body.classList.toggle('touch', TOUCHY);
  let s, pw = w, ph = h;
  if (portrait) { const room = TOUCHY ? 230 + sb : 0; ph = Math.min(h - st - room, w * 1.12); s = Math.max(1, Math.round(w * dpr / 236)); if (ph * dpr / s > 240) ph = 240 * s / dpr; }
  else s = Math.max(1, Math.round(h * dpr / 200));
  if (!portrait && h * dpr / s > 240) s = Math.ceil(h * dpr / 240);
  scale = s / dpr;
  VW = Math.ceil(pw / scale); VH = Math.ceil(ph / scale);
  cv.width = VW; cv.height = VH; cx.imageSmoothingEnabled = false;
  cv.style.width = VW * scale + 'px'; cv.style.height = VH * scale + 'px'; cv.style.top = (portrait ? st : 0) + 'px';
  const pad = $('pad'); pad.style.top = portrait ? st + ph + 'px' : ''; pad.style.height = portrait ? h - st - ph + 'px' : '';
  insL = portrait ? 0 : Math.ceil(sl / scale); insR = portrait ? 0 : Math.ceil(sr / scale); insT = portrait ? 0 : Math.ceil(st / scale);
  if (view) view.sky = paintSky(THEMES[view.theme], VW, VH); if (titleArt) titleArt.sky = paintSky(THEMES.dust, VW, VH);
  draw();
}

// ---- input -------------------------------------------------------------
const keys = {}, tch = new Map();
const inp = { l: false, r: false, u: false, d: false, j: false, p: false };
const KM = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'j', KeyZ: 'j', KeyK: 'j', Enter: 'j', KeyX: 'p', KeyJ: 'p', ShiftLeft: 'p' };
const mid = id => { const r = $(id).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
function zone(x, y) {
  const w = window.innerWidth;
  if (x < w * 0.47) {
    const [lx, ly] = mid('bL'), [rx] = mid('bR'), mx = (lx + rx) / 2;
    if (screen_ === 'map') { const dx = x - mx, dy = y - ly, a = Math.abs(dx), b = Math.abs(dy); if (a < 12 && b < 12) return ''; return (a > b * 0.45 ? dx < 0 ? 'l' : 'r' : '') + (b > a * 0.45 ? dy < 0 ? 'u' : 'd' : ''); }
    return x < mx ? 'l' : 'r';
  }
  if (screen_ === 'map') return 'j';
  const [jx, jy] = mid('bJ'), [px, py] = mid('bP');
  return Math.hypot(x - jx, y - jy) - 8 <= Math.hypot(x - px, y - py) ? 'j' : 'p';
}
function readInput() {
  let z = ''; for (const v of tch.values()) z += v;
  for (const k of ['l', 'r', 'u', 'd', 'j', 'p']) inp[k] = z.includes(k) || !!keys[k];
  for (const [id, k] of [['bL', 'l'], ['bR', 'r'], ['bU', 'u'], ['bD', 'd'], ['bJ', 'j'], ['bP', 'p']]) $(id).classList.toggle('on', inp[k]);
  return inp;
}
const playing = () => !paused && (screen_ === 'level' || screen_ === 'map' || screen_ === 'end');
const onUI = e => e.target && e.target.closest && e.target.closest('button,input,a,.card');
function onTouch(e) {
  if (e.type === 'touchend' || e.type === 'touchcancel') Snd.unlock();
  if (onUI(e) && !tch.has(e.changedTouches[0].identifier)) return;
  if (e.cancelable) e.preventDefault();
  for (const t of e.changedTouches) { if (e.type === 'touchend' || e.type === 'touchcancel') tch.delete(t.identifier); else if (playing()) tch.set(t.identifier, zone(t.clientX, t.clientY)); }
  if (e.touches.length === 0) tch.clear();
  readInput();
}
for (const k of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) document.addEventListener(k, onTouch, { passive: false });
for (const k of ['gesturestart', 'gesturechange', 'contextmenu', 'selectstart', 'dragstart', 'dblclick']) document.addEventListener(k, e => { if (!(e.target.closest && e.target.closest('input,.code'))) e.preventDefault(); }, { passive: false });
if (!TOUCHY) { document.addEventListener('mousedown', e => { Snd.unlock(); if (!onUI(e) && playing()) tch.set('m', ''); }); document.addEventListener('mouseup', () => tch.delete('m')); }
document.addEventListener('click', () => Snd.unlock());
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  Snd.unlock();
  if (e.code === 'Escape' || e.code === 'KeyP') { if (screen_ === 'level' || screen_ === 'map') paused ? resume() : pause(); return; }
  if (e.code === 'KeyM' && !e.repeat) return toggleSound();
  const k = KM[e.code]; if (!k) return;
  if (!playing()) return;
  keys[k] = true; e.preventDefault();
});
document.addEventListener('keyup', e => { const k = KM[e.code]; if (k) keys[k] = false; });
function dropInput() { for (const k in keys) keys[k] = false; tch.clear(); readInput(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
window.addEventListener('pagehide', away); if (!TOUCHY) window.addEventListener('blur', () => { if (screen_ === 'level') away(); });
function away() { dropInput(); store(); if ((screen_ === 'level' || screen_ === 'map') && !paused) pause(); Snd.sleep(); }
window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 250));

// ---- menus ---------------------------------------------------------------
function show(id) { for (const q of document.querySelectorAll('.card,#title')) q.hidden = q.id !== id; $('pauseBtn').hidden = !(playing() && screen_ !== 'end'); $('pad').classList.toggle('off', !playing()); document.body.dataset.s = screen_; }
function pause() { if (wipeDir) return; paused = true; dropInput(); $('pCode').textContent = makeCode(); $('pSave').textContent = saveOK ? 'Your progress is saved on this device.' : "This browser won't save. Keep the code above to carry on later."; $('pTitle').textContent = screen_ === 'level' ? LEVELS[lvl].name : 'Paused'; $('pMap').hidden = $('pRe').hidden = screen_ !== 'level'; show('pause'); Snd.sleep(); }
function resume() { paused = false; show(null); Snd.unlock(); last = 0; }
function toggleSound() { save.snd = save.snd ? 0 : 1; Snd.set(!!save.snd); store(); labels(); }
function labels() { for (const b of document.querySelectorAll('.snd')) b.textContent = save.snd ? 'Sound: on' : 'Sound: off'; $('tPlay').textContent = save.done || save.res ? 'Keep going' : 'Play'; $('tNew').hidden = !(save.done || save.res || save.op); }
const click = (id, f) => $(id).addEventListener('click', () => { Snd.unlock(); Snd.hit('tick'); f(); });
click('tPlay', () => { if (save.res) startLevel(save.res.lv, save.res); else toMap(); });
click('tNew', () => { $('tNew').hidden = true; $('tSure').hidden = false; });
click('tYes', () => { const s = save.snd; save = fresh(); save.snd = s; store(); $('tSure').hidden = true; toMap(); });
click('tNo', () => { $('tSure').hidden = true; labels(); });
click('tCode', () => { $('cMsg').textContent = ''; $('cIn').value = ''; show('code'); });
click('cBack', () => { labels(); show('title'); });
click('cGo', () => { if (readCode($('cIn').value)) { $('cMsg').textContent = ''; $('cIn').blur(); toMap(); } else $('cMsg').textContent = "That code doesn't look right. It has eight letters and numbers."; });
click('pGo', resume); click('pRe', () => { paused = false; save.res = null; startLevel(lvl); }); click('pMap', () => { paused = false; save.res = null; store(); toMap(); });
click('pTitleBtn', () => { paused = false; toTitle(); });
click('wGo', () => { if (lvl === 6 && $('win').dataset.first === '1') startEnd(); else toMap(); });
$('pauseBtn').addEventListener('click', () => { Snd.hit('tick'); pause(); });
for (const b of document.querySelectorAll('.snd')) b.addEventListener('click', toggleSound);

function go(f) { paused = false; dropInput(); wipeDir = 1; wipe = 0; wipeThen = f; }
function toTitle() { store(); screen_ = 'title'; wipeDir = 0; wipe = 0; view = null; S = null; labels(); show('title'); Snd.unlock(); Snd.play('map'); }
function toMap() {
  show(null);
  go(() => {
    S = null; view = null; screen_ = 'map'; paused = false;
    if (!mapReady) { buildMap(); paintMap(); mapReady = true; }
    if (save.mx < 0) { mp.x = 6 * TS; mp.y = 23 * TS + 8; } else { mp.x = save.mx; mp.y = save.my; }
    mapCam(1); show(null); Snd.play('map');
  });
}
function startLevel(i, res) {
  show(null);
  go(() => {
    lvl = i; const L = LEVELS[i]; S = newGame(L, res && res.x !== undefined ? res : null);
    for (const e of S.ents) { if (e.k === 'opal' && opalHas(i, e.n)) e.ghost = 1; }
    if (res) { for (const id of res.v || []) for (const e of S.ents) if (e.k === 'valve' && e.id === id) { e.got = 1; for (const q of L.gates) if (q.id === id) for (let y = q.y0; y <= q.y1; y++) S.tiles[y * S.W + q.x] = AIR; } S.ents.forEach((e, n) => { if (e.k === 'leaf' && (res.lf || []).includes(n)) { e.got = 1; S.leaves++; } if (e.k === 'pump' && Math.abs(e.x + 3 - res.x) < 2 && Math.abs(e.y + 1 - res.y) < 2) e.got = 1; }); }
    levelT = res ? res.t || 0 : 0;
    if (!view || view.lvl !== i) { const t = THEMES[L.theme]; view = { lvl: i, theme: L.theme, sky: paintSky(t, VW, VH), layers: paintLayers(L.theme), ground: paintGround(L, false), dirt: dirtTile(t), falses: paintFalse(L) }; }
    for (const f of view.falses) f.a = 1;
    fx = []; hero = { lag: 0, lv: 0, sq: 0, t: 0 }; intro = 130; screen_ = 'level'; paused = false; levelCam(1); show(null); Snd.play(L.song);
    save.res = res || { lv: i }; store();
  });
}
function paintFalse(L) {
  const out = [], seen = new Set(); if (!L.tiles.includes(FALSEW)) return out;
  const full = paintGround(L, true);
  for (let i = 0; i < L.tiles.length; i++) {
    if (L.tiles[i] !== FALSEW || seen.has(i)) continue;
    const q = [i]; seen.add(i); let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
    while (q.length) { const k = q.pop(), x = k % L.W, y = (k / L.W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const n of [k - 1, k + 1, k - L.W, k + L.W]) if (L.tiles[n] === FALSEW && !seen.has(n)) { seen.add(n); q.push(n); } }
    const bx = x0 * TS - 14, by = y0 * TS - 14, w = (x1 - x0 + 1) * TS + 28, h = (y1 - y0 + 1) * TS + 28, c = mk(w, h); c.getContext('2d').drawImage(full, bx, by, w, h, 0, 0, w, h);
    out.push({ c, x: bx, y: by, tx0: x0 * TS, tx1: (x1 + 1) * TS, ty0: y0 * TS, ty1: (y1 + 1) * TS, a: 1 });
  }
  return out;
}

// ---- bits that fly about ---------------------------------------------------
const puffC = ['#ffffff', '#dff7f5', '#a9dedd'];
function bit(x, y, vx, vy, max, c, s, g = 0, kind = 0) { if (fx.length < 260) fx.push({ x, y, vx, vy, t: 0, max, c, s, g, kind }); }
const rnd = (a, b) => a + Math.random() * (b - a);
function burst(x, y, n, cs, sp, g = .12, s = 2, max = 30) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = rnd(.3, 1) * sp; bit(x, y, Math.cos(a) * v, Math.sin(a) * v - sp * .3, rnd(.6, 1) * max, cs[i % cs.length], s, g); } }
function events() {
  const T = THEMES[LEVELS[lvl].theme];
  for (const e of S.ev) {
    Snd.hit(e.k);
    switch (e.k) {
      case 'jump': hero.sq = -2; for (let i = 0; i < 4; i++) bit(e.x + rnd(-5, 5), e.y - 1, rnd(-.6, .6), rnd(-.3, 0), 14, T.top, 2); break;
      case 'land': hero.sq = 3; for (let i = 0; i < 5; i++) bit(e.x + rnd(-6, 6), e.y - 1, rnd(-.9, .9), rnd(-.3, 0), 16, T.top, 2); break;
      case 'hover': for (let i = 0; i < 3; i++) bit(e.x + rnd(-4, 4), e.y, rnd(-.3, .3), rnd(.9, 1.7), 20, puffC[i], 3, -.02, 1); break;
      case 'puff': for (let i = 0; i < 15; i++) bit(e.x, e.y + rnd(-3, 3), e.n * rnd(1, 3.3), rnd(-.55, .5), rnd(14, 24), puffC[i % 3], rnd(2, 5), -.02, 1); break;
      case 'swell': burst(e.x, e.y, 10, puffC, 1.4, -.02, 3, 22); break;
      case 'shrink': burst(e.x, e.y, 8, puffC, 1.1, -.02, 2, 18); break;
      case 'bounce': burst(e.x, e.y, 9, ['#ffffff', '#ffd36b'], 1.8, .05, 2, 18); hero.sq = 4; break;
      case 'leaf': burst(e.x, e.y, 6, ['#c8f08a', '#7ac74f', '#ffffff'], 1.1, 0, 1, 18); break;
      case 'drop': burst(e.x, e.y, 8, ['#8fe7ff', '#ffffff'], 1.2, .06, 2, 20); break;
      case 'opal': burst(e.x, e.y, 24, OPC, 2.2, .02, 2, 44); if (opBase[lvl] >= 0 && !opalHas(lvl, e.n)) { save.op |= 1 << (opBase[lvl] + e.n); say(opalCount() === 21 ? 'All 21 opals! Billie turns to gold.' : 'Opal found! ' + opalCount() + ' of 21'); } store(); break;
      case 'cup': burst(e.x, e.y, 10, ['#f4efe0', '#b5653a'], 1.3, .05, 2, 26); break;
      case 'pump': { burst(e.x, e.y, 12, ['#8fe7ff', '#ffffff', '#ffd36b'], 1.5, .08, 2, 28); const r = save.res = { lv: lvl, x: S.cp.x, y: S.cp.y, t: levelT, v: [], lf: [] }; S.ents.forEach((q, n) => { if (q.k === 'valve' && q.got) r.v.push(q.id); if (q.k === 'leaf' && q.got) r.lf.push(n); }); store(); say('Lamp lit. You can start again from here.'); break; }
      case 'hurt': shake = calm ? 0 : 7; burst(e.x, e.y, 10, ['#ff5a43', '#f4efe0', '#8ff0df'], 1.8, .12, 2, 26); break;
      case 'dead': burst(e.x, e.y, 22, ['#8ff0df', '#ffffff', '#ff5a43'], 2.4, .1, 3, 40); break;
      case 'fell': burst(e.x, e.y, 16, puffC, 2.2, .05, 3, 34); break;
      case 'dirt': burst(e.x, e.y, 7, [T.top2, T.body, T.top], 1.6, .14, 3, 30); break;
      case 'creak': case 'rustle': for (let i = 0; i < 4; i++) bit(e.x + rnd(-6, 6), e.y + 6, 0, rnd(.2, .8), 22, '#d9b98a', 1, .05); break;
      case 'crumble': burst(e.x, e.y, 7, ['#d9b98a', '#a67c52'], 1, .16, 3, 34); break;
      case 'valve': burst(e.x, e.y, 14, puffC, 1.8, -.02, 3, 30); say('A gate slides open.'); break;
      case 'gate': burst(e.x, e.y, 4, ['#c9cfe0', '#ffcf4f'], 1.2, .12, 2, 30); break;
      case 'thud': shake = calm ? 0 : Math.max(shake, 3); for (let i = 0; i < 8; i++) bit(e.x + rnd(-8, 8), e.y, rnd(-1.3, 1.3), rnd(-.5, 0), 20, T.top2, 2); break;
      case 'smash': burst(e.x, e.y, 9, ['#8cc6ff', '#3a80e8', '#ffffff'], 1.7, .14, 2, 24); break;
      case 'bosshit': shake = calm ? 0 : 9; burst(e.x, e.y, 24, [...puffC, '#5f7cf0'], 2.4, 0, 4, 36); break;
      case 'win': burst(e.x, e.y - 20, 26, ['#8a5f35', '#b98a52', '#4a8cf0', '#54f0a0'], 2.4, .1, 3, 50); break;
      case 'respawn': burst(e.x, e.y, 12, puffC, 1.3, -.01, 3, 26); break;
    }
  }
}
function say(s) { note = s; noteT = 150; }

// ---- each step ----------------------------------------------------------------
function levelCam(snap) {
  const p = S.p, W = S.W * TS, H = S.H * TS, arena = S.L.arena;
  const look = p.dir * Math.min(46, VW * .12), tx = Math.max(0, Math.min(W - VW, p.x + 5 - VW / 2 + look));
  const base = p.y + 8 - VH * (portrait ? .58 : .56); cam.ty = cam.ty === undefined || snap ? base : cam.ty;
  const slack = p.gr || p.ride >= 0 ? 4 : 26; if (base > cam.ty + slack) cam.ty = base - slack; if (base < cam.ty - slack) cam.ty = base + slack;
  const ty = Math.max(0, Math.min(Math.max(0, H - VH), arena ? H - VH - 20 : cam.ty));
  if (snap) { cam.x = tx; cam.y = ty; } else { cam.x += (tx - cam.x) * .09; cam.y += (ty - cam.y) * .14; if (p.y + 20 > cam.y + VH - 24 && !arena) cam.y = Math.min(Math.max(0, H - VH), p.y + 44 - VH); }
  if (W < VW) cam.x = (W - VW) / 2;
}
function update() {
  tick++;
  if (wipeDir) { wipe += wipeDir / 16; if (wipe >= 1 && wipeDir > 0) { wipe = 1; wipeDir = -1; const f = wipeThen; wipeThen = null; if (f) f(); } else if (wipe <= 0 && wipeDir < 0) { wipe = 0; wipeDir = 0; } }
  for (let i = fx.length - 1; i >= 0; i--) { const q = fx[i]; q.t++; q.vy += q.g; q.x += q.vx; q.y += q.vy; if (q.kind) { q.vx *= .92; q.vy *= .94; } if (q.t > q.max) fx.splice(i, 1); }
  if (noteT > 0) noteT--; if (shake > 0) shake--;
  const I = readInput();
  if (screen_ === 'level' && S) {
    if (wipeDir > 0) return;
    step(S, { l: I.l, r: I.r, j: I.j, p: I.p });
    events(); heroTick(S.p.vx, S.p.gr); levelCam();
    if (S.mode === 'play') levelT++; if (intro > 0) intro--;
    if (S.mode === 'win' && S.mt === 100) finish();
  } else if (screen_ === 'map') mapStep(I);
  else if (screen_ === 'end') endStep(I);
}
function heroTick(vx, gr) { hero.t++; hero.lv += (-vx * 2.2 - hero.lag) * .18; hero.lv *= .82; hero.lag += hero.lv; if (hero.sq > 0) hero.sq -= .5; else if (hero.sq < 0) hero.sq += .5; void gr; }
function finish() {
  const first = !isDone(lvl), L = LEVELS[lvl]; save.done |= 1 << lvl; save.res = null;
  const all = L.ents.filter(e => e.k === 'leaf').length, sec = Math.round(levelT / 60); save.leaf[lvl] = Math.max(save.leaf[lvl] || 0, S.leaves); if (!save.best[lvl] || sec < save.best[lvl]) save.best[lvl] = sec; store();
  $('win').dataset.first = first ? '1' : '0';
  $('wTitle').textContent = lvl === 6 ? 'Up, up and away!' : lvl === 7 ? 'The lost siding is lit' : 'Green light!';
  $('wName').textContent = L.name;
  const rows = [['Time', Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')]]; if (all) rows.push(['Tea leaves', S.leaves + ' of ' + all]); if (opBase[lvl] >= 0) rows.push(['Opals', [0, 1, 2].filter(n => opalHas(lvl, n)).length + ' of 3']);
  $('wRows').replaceChildren(...rows.map(([a, b]) => { const d = document.createElement('div'), s = document.createElement('span'), t = document.createElement('b'); s.textContent = a; t.textContent = b; d.append(s, t); return d; }));
  $('wGo').textContent = lvl === 6 && first ? 'All aboard' : 'Back to the map';
  paused = true; dropInput(); show('win');
}

// ---- the map --------------------------------------------------------------------
const mapSolid = (x, y) => { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (tx < 0 || ty < 0 || tx >= MW || ty >= MH || Map_.g[ty * MW + tx]) return true; for (const q of GAPS) if (tx >= q.x0 && tx <= q.x1 && ty >= q.y0 && ty <= q.y1 && !q.need.every(isDone)) return true; return tx >= 15 && tx <= 16 && ty === 22; };
const mapBlocked = (x, y) => mapSolid(x - 4, y - 5) || mapSolid(x + 4, y - 5) || mapSolid(x - 4, y) || mapSolid(x + 4, y);
function mapCam(snap) { const tx = Math.max(0, Math.min(MW * TS - VW, mp.x - VW / 2)), ty = Math.max(0, Math.min(MH * TS - VH, mp.y - 10 - VH / 2)); if (snap) { cam.x = tx; cam.y = ty; } else { cam.x += (tx - cam.x) * .12; cam.y += (ty - cam.y) * .12; } }
let mapJ = true, at = -1, nearMabel = false;
function mabelSays() {
  const n = opalCount();
  if (!isDone(0)) return 'G\'day Billie. A bowerbird stuffed every signal with twigs, so the night train is stuck. Blow them clear!';
  if (!isDone(7) && n >= 4) return 'Old Ted swore there was a lost siding north of the diggings. Look for a gap in the scrub.';
  if (!isDone(1) || !isDone(2)) return 'Clear the windmill paddock and the diggings, and the boom gates will lift.';
  if (!isDone(3) || !isDone(4)) return 'Jump on a swollen critter and keep the button held. Up you go!';
  if (!isDone(5)) return 'A goods train has run away on the eastern line. Mind the gaps.';
  if (!isDone(6)) return 'That bowerbird loves blue things. Wait until he struts, then puff him up.';
  return n < 21 ? 'The train is running! There are ' + (21 - n) + ' opals still out there.' : 'Every opal! You shine, Billie. Kettle\'s on.';
}
function mapStep(I) {
  if (wipeDir > 0) return;
  let dx = (I.r ? 1 : 0) - (I.l ? 1 : 0), dy = (I.d ? 1 : 0) - (I.u ? 1 : 0); const sp = dx && dy ? 1.05 : 1.45;
  if (dx) mp.dir = dx; mp.run = !!(dx || dy);
  if (dx && !mapBlocked(mp.x + dx * sp, mp.y)) mp.x += dx * sp; else if (dx && !dy) { for (const s of [-1, 1]) if (!mapBlocked(mp.x + dx * sp, mp.y + s * 6)) { mp.y += s * .9; break; } }
  if (dy && !mapBlocked(mp.x, mp.y + dy * sp)) mp.y += dy * sp; else if (dy && !dx) { for (const s of [-1, 1]) if (!mapBlocked(mp.x + s * 6, mp.y + dy * sp)) { mp.x += s * .9; break; } }
  heroTick(dx * 1.4, true); mapCam();
  at = -1; NODES.forEach((n, i) => { if (Math.abs(mp.x - (n.x * TS + 8)) < 16 && mp.y > n.y * TS - 4 && mp.y < n.y * TS + 17) at = i; });
  nearMabel = Math.hypot(mp.x - 64, mp.y - 312) < 34;
  if (I.j && !mapJ && at >= 0) { save.mx = mp.x; save.my = mp.y; store(); Snd.hit('pump'); startLevel(at); }
  mapJ = I.j; if (tick % 60 === 0) { save.mx = mp.x; save.my = mp.y; }
}

// ---- the ending --------------------------------------------------------------------
function startEnd() { show(null); paused = false; go(() => { screen_ = 'end'; endT = 0; S = null; view = null; if (!titleArt) makeTitleArt(); show(null); Snd.play('lake'); Snd.hit('whistle'); }); }
function endStep(I) { endT++; if (endT === 200) Snd.hit('whistle'); if (endT > 150 && I.j && !mapJ && !wipeDir) { Snd.hit('tick'); toMap(); } mapJ = I.j; }

// ---- drawing --------------------------------------------------------------------------
let titleArt = null;
function makeTitleArt() { titleArt = { sky: paintSky(THEMES.dust, VW, VH), layers: paintLayers('dust') }; }
function backdrop(sky, layers, x, down, theme) {
  cx.drawImage(sky, 0, 0);
  const drift = theme === 'goods' ? tick * 1.1 : 0;
  for (const l of layers) {
    const o = ((Math.round((x + drift) * l.k) % BGW) + BGW) % BGW; let y = VH - BGH;
    if (theme === 'mine') { y = -(Math.round(cam.y * l.k) % BGH); for (let q = y; q < VH; q += BGH) for (let px = -o; px < VW; px += BGW) cx.drawImage(l.c, px, q); continue; }
    if (theme !== 'works' && theme !== 'bower') y += Math.min(60, Math.round(down * l.k * .7));
    for (let px = -o; px < VW; px += BGW) cx.drawImage(l.c, px, y);
  }
}
function panel(x, y, w, h) { R(cx, INK, x + 1, y, w - 2, h); R(cx, INK, x, y + 1, w, h - 2); R(cx, '#f7f2e2', x + 1, y + 1, w - 2, h - 2); R(cx, '#d8cfb4', x + 1, y + h - 2, w - 2, 1); }
function speech(s, top) { const room = Math.min(VW - insL - insR - 20, 300), ln = wrap(s, Math.floor((room - 12) / 6)), w = Math.max(...ln.map(q => textW(q))) + 12, h = ln.length * 10 + 9, x = Math.round((VW - w) / 2); panel(x, top, w, h); ln.forEach((q, i) => text(cx, q, x + 6, top + 6 + i * 10, '#2a2140')); return h; }
const names = s => s.replace('{J}', TOUCHY ? 'the big button' : 'space').replace('{P}', TOUCHY ? 'the steam button' : 'X');

function drawLevel() {
  const L = S.L, p = S.p, T = THEMES[view.theme], H = S.H * TS, W = S.W * TS;
  let X = Math.round(cam.x), Y = Math.round(cam.y); if (shake) { X += Math.round(rnd(-1, 1) * shake * .4); Y += Math.round(rnd(-1, 1) * shake * .4); }
  backdrop(view.sky, view.layers, cam.x, Math.max(0, H - VH - cam.y), view.theme);
  cx.save(); cx.translate(-X, -Y);
  const vis = (x, w) => x + w > X - 30 && x < X + VW + 30;
  if (view.theme === 'goods') { // the line rushing by, and the wheels
    R(cx, '#1a1d3c', X - 10, H - 16, VW + 20, 60); const o = (tick * 7) % 14; for (let q = Math.floor(X / 14) * 14 - 28; q < X + VW + 28; q += 14) R(cx, '#5d4a58', q - o, H - 13, 8, 4); R(cx, '#9fb0c8', X - 10, H - 16, VW + 20, 2);
    for (let tx = Math.max(0, Math.floor(X / TS) - 2); tx < Math.min(S.W, (X + VW) / TS + 2); tx++) { const q = (tx0, r) => L.tiles[15 * S.W + tx0] === SOLID; if (q(tx) && (!q(tx - 2) || !q(tx + 2)) && q(tx - 1) && q(tx + 1)) { const wx = tx * TS + 8, wy = H - 24; disc(cx, INK, wx, wy, 8); disc(cx, '#6c7d9b', wx, wy, 6); disc(cx, INK, wx, wy, 2); const a = tick * .5; R(cx, '#f4f2dc', Math.round(wx + Math.cos(a) * 4) - 1, Math.round(wy + Math.sin(a) * 4) - 1, 2, 2); } if (!q(tx) && tx > 2 && tx < 165) R(cx, INK, tx * TS, H - 44, 16, 4); }
  }
  if (L.theme === 'salt' || L.theme === 'cloud' || L.theme === 'dust' || L.theme === 'paddock') { const y0 = H - 7, c = L.theme === 'salt' ? ['#ff9fb8', '#ffd3cf'] : L.theme === 'cloud' ? ['#d8d2f2', '#ffffff'] : ['#3d1634', '#70293a']; for (let q = Math.floor(X / 8) * 8; q < X + VW; q += 8) { const w = Math.round(Math.sin(q * .05 + tick * .04) * 2); R(cx, c[0], q, y0 + w, 8, 30); R(cx, c[1], q, y0 + w, 8, 1); } }
  for (const e of S.ents) if (e.k === 'vent' && vis(e.x, 16)) {
    const on = e.live; for (let i = 0; i < e.hh * 2; i++) { const s = (tick * 2.6 + i * 23) % (e.h + 10), k = s / e.h; if (!on && k > .12) continue; cx.globalAlpha = (1 - k) * .75 + .12; disc(cx, puffC[i % 3], Math.round(e.x + 8 + Math.sin(i * 7 + tick * .1) * (2 + k * 5)), Math.round(e.y + e.h - s), 2 + Math.round(k * 4)); } cx.globalAlpha = 1;
    R(cx, INK, e.x, e.y + e.h - 6, 16, 6); R(cx, '#8b90a8', e.x + 1, e.y + e.h - 5, 14, 2); R(cx, '#5d6280', e.x + 1, e.y + e.h - 3, 14, 3); R(cx, INK, e.x + 4, e.y + e.h - 5, 8, 1);
  }
  const sx = Math.max(0, X), sy = Math.max(0, Y), sw = Math.min(W - sx, VW + 4), sh = Math.min(H - sy, VH + 4); if (sw > 0 && sh > 0) cx.drawImage(view.ground, sx, sy, sw, sh, sx, sy, sw, sh);
  const x0 = Math.max(0, Math.floor(X / TS)), x1 = Math.min(S.W - 1, Math.floor((X + VW) / TS)), y0 = Math.max(0, Math.floor(Y / TS)), y1 = Math.min(S.H - 1, Math.floor((Y + VH) / TS));
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const k = S.tiles[ty * S.W + tx]; if (k < DIRT || k === FALSEW) continue; const x = tx * TS, y = ty * TS;
    if (k === DIRT) cx.drawImage(view.dirt, x, y); else if (k === CRUM) { const c = S.crum.find(q => q.i === ty * S.W + tx); drawCrumb(cx, x, y, c ? tick : 0); } else if (k === CONR) drawBelt(cx, x, y, 1, tick); else if (k === CONL) drawBelt(cx, x, y, -1, tick); else if (k === GATE) drawGate(cx, x, y);
  }
  let sign = null;
  for (const e of S.ents) if (e.k === 'leaf' && !e.got && vis(e.x, 16)) drawLeaf(cx, e.x, e.y, tick);
  for (const e of S.ents) {
    if (e.k === 'mover') { if (vis(e.x, e.w)) drawMover(cx, e.x, e.y, e.w, tick); continue; }
    if (!vis(e.x, e.w || 16)) continue;
    if (e.k === 'opal') { if (!e.got) drawOpal(cx, e.x, e.y, tick, e.ghost); }
    else if (e.k === 'drop') drawDrop(cx, e.x, e.y, tick, e.got);
    else if (e.k === 'cup') { if (!e.got) drawMug(cx, e.x + 2, e.y + 3); }
    else if (e.k === 'pump') drawPump(cx, e.x, e.y, e.got, tick);
    else if (e.k === 'exit') drawSignal(cx, e.x, e.y, S.mode === 'win' ? Math.min(1, S.mt / 26) : isDone(lvl) ? .29 : 0, tick);
    else if (e.k === 'sign') { drawSignpost(cx, e.x, e.y); if (Math.abs(p.x - e.x) < 34 && Math.abs(p.y - e.y) < 34) sign = e; }
    else if (e.k === 'valve') drawValve(cx, e.x, e.y, e.got, tick);
    else if (isFoe(e.k)) drawFoe(cx, e, S.t); else if (e.k === 'boss') drawBoss(cx, e, S.t); else if (e.k === 'bottle') drawBottle(cx, e.x, e.y);
  }
  if (S.mode !== 'dead' && !(p.inv > 0 && p.stun === 0 && (S.t >> 2) & 1)) {
    if (p.hov) for (let i = 0; i < 3; i++) { const l = 5 + ((tick + i * 3) % 6); R(cx, i === 1 ? '#ffffff' : '#a9dedd', Math.round(p.x + 2 + i * 3), Math.round(p.y + p.h - 2), 2, l); }
    drawHero(cx, p.x + 5, p.y + p.h, { dir: p.dir, run: p.gr && Math.abs(p.vx) > .25, air: !p.gr, vy: p.vy, hov: p.hov, t: hero.t, lag: hero.lag * p.dir, sq: Math.round(hero.sq), hurt: p.stun > 0, puff: p.cool > 9, happy: S.mode === 'win', gold: opalCount() === 21 });
  }
  for (const q of fx) { const k = q.t / q.max; if (q.kind) { cx.globalAlpha = 1 - k * .8; disc(cx, q.c, Math.round(q.x), Math.round(q.y), Math.max(1, Math.round(q.s * (.6 + k * .7)))); cx.globalAlpha = 1; } else { const s = Math.max(1, Math.round(q.s * (1 - k * .6))); R(cx, q.c, Math.round(q.x), Math.round(q.y), s, s); } }
  for (const f of view.falses) { const inn = p.x + 10 > f.tx0 && p.x < f.tx1 && p.y + 15 > f.ty0 && p.y < f.ty1; if (inn) f.seen = 1; else if (!f.seen && tick % 90 === 0 && vis(f.x, f.c.width)) { const gx = Math.abs(p.x - f.tx0) < Math.abs(p.x - f.tx1) ? f.tx0 : f.tx1; bit(gx + rnd(-2, 2), rnd(f.ty1 - 22, f.ty1 - 6), 0, -.25, 26, '#fff6cf', 2); } f.near = inn ? 24 : Math.max(0, (f.near || 0) - 1); f.a += ((f.near ? 0 : 1) - f.a) * .14; if (f.a > .02 && vis(f.x, f.c.width)) { cx.globalAlpha = f.a > .98 ? 1 : f.a; cx.drawImage(f.c, f.x, f.y); cx.globalAlpha = 1; } }
  cx.restore();
  if (view.theme === 'mine') dark(p.x + 5 - X, p.y + 4 - Y);
  hud();
  if (sign) speech(names(sign.text), 24 + insT); else if (noteT > 0 && !intro) speech(note, 24 + insT);
  if (intro > 0) { const k = intro > 110 ? (130 - intro) / 20 : intro < 20 ? intro / 20 : 1, big = textW(L.name, 2) < VW - 20 ? 2 : 1, w = textW(L.name, big); cx.globalAlpha = k; const y = Math.round(VH * .2); R(cx, INK, 0, y - 8, VW, 7 * big + 16); R(cx, '#ffcf4f', 0, y - 8, VW, 1); R(cx, '#ffcf4f', 0, y + 7 * big + 7, VW, 1); text(cx, L.name, Math.round((VW - w) / 2), y, '#f7f2e2', big); cx.globalAlpha = 1; }
}
let darkC = null;
function dark(x, y) { if (!darkC) { darkC = mk(1100, 700); const g = darkC.getContext('2d'), q = g.createRadialGradient(550, 350, 46, 550, 350, 210); q.addColorStop(0, 'rgba(12,6,28,0)'); q.addColorStop(.55, 'rgba(12,6,28,.18)'); q.addColorStop(1, 'rgba(12,6,28,.48)'); g.fillStyle = q; g.fillRect(0, 0, 1100, 700); } cx.drawImage(darkC, Math.round(x) - 550, Math.round(y) - 350); }
function hud() {
  const p = S.p, x = 6 + insL, y = 5 + insT; for (let i = 0; i < PHY.cups; i++) drawMug(cx, x + i * 15, y, i < p.cups);
  const gx = x + 49, gw = 42; R(cx, INK, gx, y + 1, gw, 8); R(cx, '#3d3a55', gx + 1, y + 2, gw - 2, 6); const w = Math.round((gw - 2) * p.steam / 100); R(cx, p.steam < 30 ? '#ff7a4c' : '#8ff0df', gx + 1, y + 2, w, 6); R(cx, '#ffffff', gx + 1, y + 2, w, 1);
  const rx = VW - insR - (portrait ? 34 : 34); let q = rx;
  if (opBase[lvl] >= 0) { for (let n = 2; n >= 0; n--) { q -= 12; const has = opalHas(lvl, n); R(cx, INK, q + 2, y, 6, 10); R(cx, INK, q, y + 2, 10, 6); R(cx, has ? OPC[n * 2] : '#3d3a55', q + 1, y + 3, 8, 4); R(cx, has ? OPC[(n * 2 + 1) % 5] : '#3d3a55', q + 3, y + 1, 4, 8); if (has) R(cx, '#fff', q + 3, y + 2, 2, 1); }
    const s = String(S.leaves); q -= textW(s) + 7; text(cx, s, q, y + 2, '#ffffff', 1, INK); drawLeaf(cx, q - 17, y - 4, 0); }
}
function drawMap() {
  const X = Math.round(cam.x), Y = Math.round(cam.y); cx.save(); cx.translate(-X, -Y); cx.drawImage(Map_.c, Math.max(0, X), Math.max(0, Y), Math.min(VW + 2, MW * TS - X), Math.min(VH + 2, MH * TS - Y), Math.max(0, X), Math.max(0, Y), Math.min(VW + 2, MW * TS - X), Math.min(VH + 2, MH * TS - Y));
  for (const q of GAPS) { const open = q.need.every(isDone), wide = q.x1 - q.x0 >= 1 && q.y0 === q.y1, x = q.x0 * TS, y = q.y0 * TS; if (wide) { R(cx, INK, x - 3, y + 1, 5, 13); R(cx, '#8b90a8', x - 2, y + 2, 3, 11); if (!open) { R(cx, INK, x - 2, y + 4, 36, 5); for (let i = 0; i < 34; i++) R(cx, (i >> 2) & 1 ? '#f4efe0' : '#d1432f', x - 1 + i, y + 5, 1, 3); } } else { const gx = x + 5; R(cx, INK, gx - 1, y - 5, 7, 8); R(cx, '#8b90a8', gx, y - 4, 5, 6); if (!open) { R(cx, INK, gx, y - 2, 5, 36); for (let i = 0; i < 34; i++) R(cx, (i >> 2) & 1 ? '#f4efe0' : '#d1432f', gx + 1, y - 1 + i, 3, 1); } } }
  const things = []; NODES.forEach((n, i) => things.push([n.y * TS, () => drawPlace(cx, i, n.x * TS + 8, n.y * TS, isDone(i), tick)]));
  things.push([311, () => drawWombat(cx, 64, 311, tick)]);
  let n = 0; for (let i = 0; i < 7; i++) n += isDone(i) ? 1 : 0; const [sx, sy] = STOPS[n]; things.push([sy * TS + 9, () => miniTrain(sx * TS + 8, sy * TS + 11, tick)]);
  things.push([mp.y, () => { R(cx, 'rgba(30,15,40,.3)', Math.round(mp.x) - 6, Math.round(mp.y) - 2, 13, 4); drawHero(cx, mp.x, mp.y, { dir: mp.dir, run: mp.run, t: hero.t, lag: hero.lag * mp.dir, gold: opalCount() === 21 }); }]);
  things.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
  cx.drawImage(Map_.over, 0, 0);
  if (at >= 0) { const nd = NODES[at], b = Math.round(Math.sin(tick * .12) * 2), x = nd.x * TS + 8, y = nd.y * TS - 54 + b; R(cx, INK, x - 5, y, 11, 4); R(cx, INK, x - 3, y + 4, 7, 2); R(cx, INK, x - 1, y + 6, 3, 2); R(cx, '#ffcf4f', x - 4, y + 1, 9, 2); R(cx, '#ffcf4f', x - 2, y + 3, 5, 2); R(cx, '#ffcf4f', x, y + 5, 1, 2); }
  cx.restore();
  text(cx, opalCount() + '/21', 22 + insL, 8 + insT, '#ffffff', 1, INK); drawOpal(cx, 4 + insL, 3 + insT, tick >> 1);
  if (at >= 0) { const L = LEVELS[at], s = L.name, y = 20 + insT, q = (isDone(at) ? 'Signal green' : TOUCHY ? 'Big button: go in' : 'Space: go in') + (opBase[at] >= 0 ? '  ' + [0, 1, 2].filter(k => opalHas(at, k)).length + '/3' : ''), w = Math.max(textW(s), textW(q)) + 16; panel(Math.round((VW - w) / 2), y, w, 30); text(cx, s, Math.round((VW - textW(s)) / 2), y + 6, '#a8392c'); text(cx, q, Math.round((VW - textW(q)) / 2), y + 17, '#2a2140'); }
  else if (nearMabel) speech('Mabel: ' + mabelSays(), 20 + insT);
}
function miniTrain(x, y, t) { x = Math.round(x); y = Math.round(y); R(cx, INK, x - 26, y - 15, 15, 13); R(cx, '#8a3a4a', x - 25, y - 12, 13, 8); R(cx, '#ffe48a', x - 23, y - 11, 3, 3); R(cx, '#ffe48a', x - 18, y - 11, 3, 3); R(cx, INK, x - 10, y - 18, 10, 16); R(cx, '#a8392c', x - 9, y - 15, 8, 11); R(cx, '#ffe48a', x - 7, y - 13, 4, 4); R(cx, INK, x - 1, y - 12, 14, 10); R(cx, '#35a39a', x, y - 11, 12, 7); R(cx, INK, x + 7, y - 17, 4, 6); for (const q of [-22, -15, -6, 3, 9]) { disc(cx, INK, x + q, y - 2, 2); } const s = (t * .2) % 16; cx.globalAlpha = 1 - s / 16; disc(cx, '#ffffff', Math.round(x + 8 - s * .4), Math.round(y - 20 - s), 2 + (s >> 3)); cx.globalAlpha = 1; }
function steamTrail(x, y, n, sp) { for (let i = 0; i < n; i++) { const s = (tick * .5 + i * (90 / n)) % 90; cx.globalAlpha = (1 - s / 90) * .85; disc(cx, puffC[i % 3], Math.round(x - s * sp + Math.sin(i * 5) * 4), Math.round(y - s * .35 - 2), 2 + Math.round(s / 11)); } cx.globalAlpha = 1; }
function drawTitle() {
  if (!titleArt) makeTitleArt(); backdrop(titleArt.sky, titleArt.layers, tick * 1.6, 0, 'dust');
  const y = VH - 16, fr = Math.min(VW - 14, Math.round(VW * .5) + 120); R(cx, '#2c1430', 0, y + 1, VW, 20); for (let i = -((tick * 2) % 12); i < VW; i += 12) R(cx, '#7a4f38', i, y + 2, 7, 3); R(cx, '#d7dbe8', 0, y, VW, 1); R(cx, '#8b90a8', 0, y + 1, VW, 1);
  steamTrail(fr - 12, y - 48, 12, 1.3); drawTrain(cx, fr, y, tick, 3);
  const b = Math.round(Math.sin(tick * .2) * .6); drawHero(cx, fr - 100, y - 40 + b, { dir: 1, t: tick, lag: -3 + Math.sin(tick * .15), happy: (tick >> 7) % 4 === 3 });
  logo(Math.round(VW / 2), portrait ? 22 : 12);
}
function logo(x, y) { const s = VW > 300 ? 4 : 3; const a = 'BILLIE', b = 'BOILOVER'; for (const [t, k, yy, col] of [[a, s - 1, y, '#8ff0df'], [b, s, y + 7 * (s - 1) + 7, '#ffd36b']]) { const w = textW(t, k), x0 = Math.round(x - w / 2); for (let q = 0; q < t.length; q++) { const bob = Math.round(Math.sin(tick * .06 + q * .7) * 1.5); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, 1], [0, 2], [1, 2], [-1, 2], [0, 3]]) text(cx, t[q], x0 + q * 6 * k + dx, yy + bob + dy, INK, k); text(cx, t[q], x0 + q * 6 * k, yy + bob, col, k); } } }
function drawEnd() {
  if (!titleArt) makeTitleArt(); backdrop(titleArt.sky, titleArt.layers, tick * 2, 0, 'dust');
  const y = VH - 16, k = Math.min(1, endT / 160), fr = Math.round(-10 + (VW * .5 + 130) * (1 - (1 - k) ** 2)); R(cx, '#2c1430', 0, y + 1, VW, 20); for (let i = -((tick * 2) % 12); i < VW; i += 12) R(cx, '#7a4f38', i, y + 2, 7, 3); R(cx, '#d7dbe8', 0, y, VW, 1);
  steamTrail(fr - 12, y - 48, 14, 1.3); drawTrain(cx, fr, y, tick, 4); drawHero(cx, fr - 100, y - 40, { dir: 1, t: tick, lag: -3, happy: 1, gold: opalCount() === 21 });
  if (endT > 90) { const n = opalCount(); const ln = ['The night train runs again!', '', 'Every signal is green, the tea is hot, and one very round bird is still drifting somewhere over the paddocks.', '', 'Opals found: ' + n + ' of 21', endT > 150 ? (TOUCHY ? 'Press the big button' : 'Press space') : '']; const L2 = []; for (const q of ln) L2.push(...wrap(q, Math.min(40, Math.floor((VW - 30) / 6)))); const w = Math.max(...L2.map(q => textW(q))) + 16, h = L2.length * 10 + 12, x = Math.round((VW - w) / 2), yy = 10 + insT; panel(x, yy, w, h); L2.forEach((q, i) => text(cx, q, Math.round((VW - textW(q)) / 2), yy + 8 + i * 10, i === 0 ? '#a8392c' : '#2a2140')); }
}
function draw() {
  cx.globalAlpha = 1;
  if (screen_ === 'level' && S && view) drawLevel(); else if (screen_ === 'map' && mapReady) drawMap(); else if (screen_ === 'end') drawEnd(); else drawTitle();
  if (wipe > 0) { const k = 1 - wipe, r = Math.round(Math.hypot(VW, VH) / 2 * k), px = S ? Math.round(S.p.x + 5 - cam.x) : VW >> 1, py = S ? Math.round(S.p.y + 7 - cam.y) : VH >> 1; cx.fillStyle = INK; for (let y = 0; y < VH; y += 2) { const d = y - py, w = d * d < r * r ? Math.round(Math.sqrt(r * r - d * d)) : 0; if (!w) cx.fillRect(0, y, VW, 2); else { cx.fillRect(0, y, Math.max(0, px - w), 2); cx.fillRect(px + w, y, VW, 2); } } }
}
let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (paused) { last = 0; return; }
  if (!last) last = now; acc += Math.min(100, now - last); last = now;
  let n = 0; while (acc >= 16.66 && n < 6) { update(); acc -= 16.667; n++; }
  if (n) draw(); Snd.pump();
}
load(); Snd.on = !!save.snd; resize(); labels(); show('title'); Snd.want = 'map'; requestAnimationFrame(frame);
// small handle used by the play-through checks
window.__billie = { step: (b, n = 1) => { for (let i = 0; i < n; i++) { keys.l = !!(b & 1); keys.r = !!(b & 2); keys.j = !!(b & 4); keys.p = !!(b & 8); keys.u = !!(b & 16); keys.d = !!(b & 32); update(); } }, draw, info: () => ({ screen: screen_, paused, lvl, mode: S && S.mode, p: S && { x: S.p.x, y: S.p.y, cups: S.p.cups }, mp, save, VW, VH, wipe }), startLevel, sim: () => S };
