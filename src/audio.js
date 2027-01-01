// ---------------------------------------------------------------
// audio.js: all sound is made live with Web Audio. The tunes are
// original and written below as "note.length" in sixteenth steps.
// ---------------------------------------------------------------
const SONGS = {
  map: { bpm: 92, lead: 'e5.4 g5.2 a5.2 g5.4 e5.4 | d5.2 e5.2 d5.2 b4.2 g4.8 | a4.4 c5.2 e5.2 d5.4 c5.4 | b4.2 d5.2 a4.2 b4.2 g4.8 | e5.4 g5.2 b5.2 a5.4 e5.4 | f5.2 e5.2 d5.2 c5.2 a4.8 | f4.2 a4.2 d5.2 c5.2 b4.4 d5.4 | c5.6 g4.2 c5.8',
    bass: 'c3 g3|g2 d3|a2 e3|g2 d3|c3 g3|f2 c3|g2 d3|c3 g3', drum: 'k..h..h.k..h..h.', lv: 'tri' },
  track: { bpm: 132, lead: 'a4.3 c5.1 e5.2 d5.2 c5.2 a4.2 g4.4 | a4.3 c5.1 d5.2 f5.2 e5.8 | g5.3 e5.1 d5.2 c5.2 d5.4 a4.4 | c5.2 b4.2 g4.2 b4.2 a4.8 | f5.3 e5.1 d5.2 c5.2 a4.4 c5.4 | e5.3 d5.1 c5.2 b4.2 g4.4 b4.4 | a4.2 c5.2 f5.2 e5.2 d5.2 c5.2 b4.2 d5.2 | c5.2 a4.2 b4.2 g#4.2 a4.8',
    bass: 'a2 a2|d3 a2|c3 g2|e3 a2|f2 f2|c3 g2|d3 e3|a2 a2', drum: 'k.hhs.hhk.hhs.hh', lv: 'sq' },
  deep: { bpm: 104, lead: 'd4.2 -.2 a4.2 g#4.2 a4.4 -.4 | c5.2 a4.2 f4.2 e4.2 f4.4 -.4 | g4.2 -.2 a#4.2 a4.2 g4.4 e4.4 | f4.2 e4.2 c#4.2 e4.2 d4.8 | d5.2 -.2 c5.2 a4.2 a#4.4 -.4 | a4.2 f4.2 g4.2 e4.2 f4.4 d4.4 | a#4.3 a4.1 g4.2 f4.2 e4.4 g4.4 | f4.2 e4.2 c#4.2 a3.2 d4.8',
    bass: 'd2 a2|f2 c3|g2 a#2|a2 d2|d2 a2|f2 d3|g2 a2|a2 d2', drum: 'k...h..ks...h...', lv: 'sq' },
  lake: { bpm: 84, lead: 'f5.6 e5.2 c5.8 | a4.4 b4.4 e5.8 | d5.6 c5.2 a4.8 | g4.4 a4.4 c5.8 | f5.4 g5.4 a5.6 g5.2 | e5.4 c5.4 b4.8 | d5.4 f5.2 e5.2 c5.4 a4.4 | b4.4 g4.4 a4.8',
    bass: 'f2 c3|a2 e3|d3 a2|c3 g2|f2 c3|a2 e3|d3 f2|g2 c3', drum: '..h...h...h...h.', lv: 'tri', arp: 1 },
  run: { bpm: 158, lead: 'e5.2 e5.1 f#5.1 g5.2 e5.2 b4.4 d5.4 | e5.2 e5.1 f#5.1 g5.2 a5.2 b5.8 | c6.3 b5.1 a5.2 g5.2 a5.4 e5.4 | f#5.2 g5.2 f#5.2 d5.2 e5.8 | g5.2 g5.1 a5.1 b5.2 g5.2 d5.4 b4.4 | c5.2 e5.2 g5.2 e5.2 a5.8 | b5.2 a5.2 g5.2 f#5.2 g5.2 e5.2 d5.2 b4.2 | d5.2 e5.2 f#5.2 d5.2 e5.8',
    bass: 'e2 e2|e2 b2|c3 a2|d3 e2|g2 b2|c3 a2|b2 b2|d3 e2', drum: 'k.hsk.hsk.hsk.ss', lv: 'sq' },
  boss: { bpm: 146, lead: 'c5.1 -.1 c5.1 -.1 d#5.2 c5.2 f#5.4 f5.4 | d#5.2 d5.2 c5.2 g4.2 a#4.4 c5.4 | g#4.1 -.1 g#4.1 -.1 c5.2 d#5.2 g5.4 f5.4 | d#5.2 d5.2 b4.2 d5.2 c5.8',
    bass: 'c2 c2|d#2 g2|g#2 f2|g2 c2', drum: 'k.hks.hkk.hks.ss', lv: 'sq' }
};
const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const freq = n => { const m = /^([a-g])(#?)(\d)$/.exec(n); return m ? 440 * 2 ** ((SEMI[m[1]] + (m[2] ? 1 : 0) + (m[3] - 4) * 12 - 9) / 12) : 0; };
const Snd = {
  ac: null, on: true, song: null, want: null, steps: null, pos: 0, next: 0, timer: 0,
  unlock() {
    if (!this.on) return;
    try {
      if (!this.ac) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        this.ac = new A();
        this.out = this.ac.createDynamicsCompressor(); this.out.connect(this.ac.destination);
        this.fx = this.ac.createGain(); this.fx.gain.value = 0.5; this.fx.connect(this.out);
        this.mus = this.ac.createGain(); this.mus.gain.value = 0.26; this.mus.connect(this.out);
        const n = this.ac.sampleRate, b = this.ac.createBuffer(1, n, n), d = b.getChannelData(0); let s = 7;
        for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
        this.nz = b;
      }
      if (this.ac.state !== 'running') { const q = this.ac.resume(); if (q && q.catch) q.catch(() => {}); }
      if (this.want && this.want !== this.song) this.play(this.want);
    } catch (e) { this.ac = null; }
  },
  sleep() { try { if (this.ac && this.ac.state === 'running') this.ac.suspend().catch(() => {}); } catch (e) { /* no sound is fine */ } },
  set(on) { this.on = on; if (on) this.unlock(); else this.sleep(); },
  play(name) {
    this.want = name;
    if (!this.ac || !this.on || this.song === name) return;
    this.song = name; const s = SONGS[name]; if (!s) { this.steps = null; return; }
    const st = []; let at = 0;
    for (const tok of s.lead.split(/[\s|]+/)) { const [n, l] = tok.split('.'); (st[at] = st[at] || []).push([s.lv, freq(n), +l]); at += +l; }
    s.bass.split('|').forEach((bar, i) => { const [x, y] = bar.trim().split(' '); for (let q = 0; q < 16; q += 2) { const f = freq(q < 8 ? x : y); (st[i * 16 + q] = st[i * 16 + q] || []).push(['bass', q % 4 === 2 ? f * 2 : f, 1.6]); if (s.arp) (st[i * 16 + q] = st[i * 16 + q] || []).push(['arp', f * [4, 6, 8, 12][(q >> 1) & 3], 2]); } });
    for (let i = 0; i < at; i++) { const d = s.drum[i % 16]; if (d !== '.') (st[i] = st[i] || []).push([d, 0, 1]); }
    this.steps = st; this.len = at; this.pos = 0; this.next = this.ac.currentTime + 0.06; this.dt = 15 / s.bpm;
  },
  pump() {
    if (!this.ac || !this.on || !this.steps || this.ac.state !== 'running') return;
    const now = this.ac.currentTime; if (this.next < now - 0.3) this.next = now + 0.03;
    while (this.next < now + 0.14) {
      for (const [k, f, l] of this.steps[this.pos] || []) {
        const t = this.next, d = l * this.dt;
        if (k === 'sq') this.tone('square', f, f, t, d * .92, .2, this.mus);
        else if (k === 'tri') { this.tone('triangle', f, f, t, d * .95, .55, this.mus); }
        else if (k === 'arp') this.tone('sine', f, f, t, d * 1.4, .16, this.mus);
        else if (k === 'bass') this.tone('triangle', f, f, t, d, .6, this.mus);
        else if (k === 'k') this.tone('sine', 130, 42, t, .11, .8, this.mus);
        else if (k === 's') this.hiss(t, .09, .3, 1800, this.mus); else if (k === 'h') this.hiss(t, .03, .14, 6500, this.mus);
      }
      this.pos = (this.pos + 1) % this.len; this.next += this.dt;
    }
  },
  tone(type, f0, f1, t, d, v, to) {
    if (!f0) return; const a = this.ac, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setValueAtTime(v, t + d * .45); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(g); g.connect(to || this.fx); o.start(t); o.stop(t + d + .02);
  },
  hiss(t, d, v, f, to, f1) {
    const a = this.ac, s = a.createBufferSource(), g = a.createGain(), b = a.createBiquadFilter(); s.buffer = this.nz; b.type = 'bandpass'; b.Q.value = .8;
    b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(b); b.connect(g); g.connect(to || this.fx); s.start(t, (t * 7) % .6, d + .02);
  },
  last: {},
  hit(k) {
    if (!this.ac || !this.on || this.ac.state !== 'running') return;
    const t = this.ac.currentTime; if (t - (this.last[k] || -1) < .04) return; this.last[k] = t;
    const T = (a, b, c, d, e, f = 0) => this.tone(a, b, c, t + f, d, e), N = (d, v, f, f1, o = 0) => this.hiss(t + o, d, v, f, null, f1);
    switch (k) {
      case 'jump': T('square', 210, 430, .13, .16); break;
      case 'hover': N(.13, .2, 3000, 2000); break;
      case 'puff': N(.24, .75, 1100, 4200); T('sine', 420, 180, .14, .2); break;
      case 'swell': T('triangle', 170, 620, .26, .55); break;
      case 'shrink': T('triangle', 560, 140, .3, .35); break;
      case 'bounce': T('sine', 180, 720, .2, .6); T('triangle', 360, 1080, .14, .2); break;
      case 'leaf': T('square', 880, 880, .05, .11); T('square', 1320, 1320, .09, .11, .05); break;
      case 'drop': T('sine', 900, 1500, .12, .35); break;
      case 'opal': [660, 830, 990, 1320, 1660].forEach((f, i) => T('triangle', f, f, .2, .42, i * .07)); break;
      case 'cup': [520, 660, 780].forEach((f, i) => T('triangle', f, f, .14, .4, i * .08)); break;
      case 'pump': [390, 520, 660].forEach((f, i) => T('square', f, f, .1, .14, i * .09)); N(.2, .2, 1500, 700, .1); break;
      case 'hurt': T('sawtooth', 320, 90, .26, .3); N(.1, .4, 900); break;
      case 'dead': case 'fell': [440, 370, 311, 220].forEach((f, i) => T('square', f, f * .96, .15, .16, i * .11)); break;
      case 'dirt': N(.2, .6, 500, 180); break;
      case 'creak': N(.07, .3, 700); T('sawtooth', 120, 90, .07, .12); break;
      case 'crumble': N(.22, .4, 650, 200); break;
      case 'valve': [300, 400, 500, 800].forEach((f, i) => T('square', f, f, .07, .14, i * .06)); N(.4, .25, 2400, 900, .2); break;
      case 'frill': T('sawtooth', 500, 900, .12, .16); N(.12, .2, 3500); break;
      case 'rustle': N(.12, .3, 2600, 1800); break;
      case 'thud': T('sine', 140, 45, .16, .8); N(.06, .3, 400); break;
      case 'squawk': T('sawtooth', 700, 1200, .09, .2); T('sawtooth', 1100, 500, .16, .2, .1); break;
      case 'throw': T('sine', 1100, 600, .12, .16); break;
      case 'smash': N(.16, .45, 5200, 3000); T('triangle', 2200, 1500, .08, .16); break;
      case 'bosshit': T('triangle', 140, 760, .4, .7); N(.3, .5, 900, 3000); break;
      case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => T('square', f, f, i === 5 ? .5 : .12, .16, i * .11)); [330, 392, 523, 659].forEach((f, i) => T('triangle', f, f, .3, .4, i * .22)); break;
      case 'land': N(.04, .14, 500); break;
      case 'tick': T('square', 620, 620, .04, .1); break;
      case 'whistle': for (const f of [392, 494, 587]) { T('triangle', f, f * 1.01, .5, .25); T('triangle', f, f * .98, .9, .25, .6); } N(1.3, .1, 2500); break;
    }
  }
};
