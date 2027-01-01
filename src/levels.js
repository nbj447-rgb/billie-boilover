// ---------------------------------------------------------------
// levels.js: eight levels, each built from a few lines of calls.
// Columns and rows are 16-pixel tiles. Row numbers grow downwards.
// ---------------------------------------------------------------
function build(name, theme, W, H, song, make) {
  const tiles = new Uint8Array(W * H), ents = [], gates = [];
  const L = { name, theme, W, H, song, tiles, ents, gates, start: [2, 2] };
  let opal = 0;
  const box = (x0, x1, y0, y1, t) => { for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) tiles[y * W + x] = t; };
  const ent = (k, tx, ty, o) => ents.push(Object.assign({ k, tx, ty }, o));
  make({
    L, box,
    g: (x0, x1, y, y2 = H - 1) => box(x0, x1, y, y2, SOLID),
    cut: (x0, x1, y0, y1) => box(x0, x1, y0, y1, AIR),
    p: (x0, x1, y) => box(x0, x1, y, y, PLAT),
    sp: (x0, x1, y) => box(x0, x1, y, y, PRICK),
    d: (x0, x1, y0, y1) => box(x0, x1, y0, y1, DIRT),
    cr: (x0, x1, y) => box(x0, x1, y, y, CRUM),
    f: (x0, x1, y0, y1) => box(x0, x1, y0, y1, FALSEW),
    cv: (x0, x1, y, dir) => box(x0, x1, y, y, dir > 0 ? CONR : CONL),
    leaves: (x, y, n, dx = 1, dy = 0) => { for (let i = 0; i < n; i++) ent('leaf', x + i * dx, y + i * dy); },
    arc: (x, y, n, h) => { for (let i = 0; i < n; i++) ent('leaf', x + i, y - Math.sin((i + 0.5) / n * Math.PI) * h); },
    o: (x, y) => ent('opal', x, y, { n: opal++ }),
    drop: (x, y) => ent('drop', x, y), cup: (x, y) => ent('cup', x, y),
    foe: (k, x, y, o) => ent(k, x, y, o),
    mp: (x0, y0, x1, y1, w, per, ph = 0) => ents.push({ k: 'mover', x0, y0, x1, y1, w: w * TS, h: 8, per, ph }),
    v: (x, y, hh, on = 1, off = 0, ph = 0) => ent('vent', x, y, { hh, on, off, ph }),
    valve: (x, y, id) => ent('valve', x, y, { id }),
    gate: (x, y0, y1, id) => { box(x, x, y0, y1, GATE); gates.push({ x, y0, y1, id }); },
    pump: (x, y) => ent('pump', x, y),
    sign: (x, y, text) => ent('sign', x, y, { text }),
    start: (x, y) => { L.start = [x, y]; },
    exit: (x, y) => ent('exit', x, y)
  });
  return L;
}

const LEVELS = [
  build('Dusty Siding', 'dust', 130, 22, 'track', b => {
    b.start(3, 15); b.g(0, 21, 16); b.g(12, 15, 14);
    b.sign(6, 15, 'Press {J} to jump. Hold it to jump higher.');
    b.leaves(8, 15, 3); b.arc(11, 12, 6, 1.5); b.arc(21, 14, 5, 2);
    b.g(25, 40, 16); b.sign(28, 15, 'Press {P} to puff steam. Critters swell up like balloons, and you can bounce on them.');
    b.foe('spin', 34, 15);
    b.leaves(38, 13, 1); b.leaves(38, 11, 1); b.leaves(38, 9, 1);
    b.p(38, 39, 13); b.g(41, 50, 11); b.leaves(42, 10, 3);
    b.sign(46, 10, 'In the air, press {J} again and hold it. Your steam carries you until the gauge runs out.');
    b.arc(51, 9, 7, 2.5);
    b.g(51, 57, 18); b.cut(44, 50, 15, 17); b.f(44, 50, 15, 17); b.o(45, 17); b.leaves(46, 17, 3); b.leaves(52, 17, 4);
    b.p(55, 57, 15);
    b.g(58, 75, 12); b.pump(60, 11); b.foe('spin', 68, 11); b.sp(72, 73, 11); b.leaves(65, 11, 4); b.arc(71, 9, 4, 1);
    b.p(78, 80, 11); b.p(84, 86, 9); b.p(90, 92, 11); b.drop(82, 7); b.leaves(78, 10, 3); b.leaves(84, 8, 3); b.leaves(90, 10, 3);
    b.o(85, 4); b.foe('moth', 88, 6);
    b.g(95, 129, 14); b.g(99, 109, 5, 10); b.p(95, 97, 11); b.p(95, 97, 8); b.o(105, 4); b.leaves(100, 4, 4);
    b.sign(97, 13, 'Loose dirt blows away. Give it a puff.');
    b.d(100, 101, 11, 13); b.d(106, 106, 11, 13); b.leaves(102, 13, 4); b.pump(108, 13);
    b.foe('spin', 114, 13); b.foe('spin', 118, 13, { dir: 1 }); b.leaves(112, 13, 7); b.exit(124, 13);
  }),

  build('Windmill Paddock', 'paddock', 150, 27, 'track', b => {
    b.start(3, 19); b.g(0, 18, 20); b.g(10, 18, 18); b.leaves(5, 19, 4); b.foe('spin', 14, 17);
    b.mp(20, 18, 27, 18, 3, 330); b.arc(20, 15, 10, 1.5);
    b.g(31, 49, 18); b.pump(33, 17); b.foe('moth', 38, 14); b.sign(35, 17, 'Lamp moths hang about in the air. A swollen one makes a fine step.');
    b.leaves(37, 17, 4);
    b.p(43, 45, 15); b.p(47, 49, 12); b.leaves(43, 14, 3); b.leaves(47, 11, 3);
    b.g(50, 53, 9); b.leaves(50, 8, 4);
    b.mp(55, 9, 55, 4, 3, 260); b.p(60, 63, 4); b.o(62, 3); b.leaves(60, 3, 1);
    b.g(54, 75, 20); b.cut(48, 53, 18, 19); b.f(48, 53, 18, 19); b.g(48, 49, 18, 18); b.o(49, 19); b.leaves(50, 19, 2);
    b.foe('spin', 59, 19); b.sp(64, 66, 19); b.foe('spin', 69, 19); b.arc(63, 17, 5, 1); b.leaves(56, 19, 3);
    b.p(69, 71, 17); b.p(73, 75, 15); b.leaves(69, 16, 3);
    b.g(76, 95, 13); b.pump(78, 12); b.foe('moth', 84, 9); b.foe('spin', 90, 12); b.leaves(80, 12, 8);
    b.mp(97, 12, 102, 12, 3, 280); b.p(106, 108, 11); b.drop(104, 8); b.mp(110, 9, 110, 14, 3, 260); b.foe('moth', 108, 6, { rx: 30 });
    b.leaves(106, 10, 3); b.arc(97, 9, 7, 1);
    b.g(115, 149, 14); b.pump(117, 13); b.p(123, 127, 8); b.foe('moth', 121, 10, { rx: 12 }); b.o(125, 7); b.leaves(123, 7, 2); b.leaves(126, 7, 2);
    b.foe('spin', 130, 13); b.sp(134, 135, 13); b.arc(133, 11, 4, 1); b.foe('spin', 139, 13); b.leaves(128, 13, 4); b.exit(144, 13);
  }),

  build('Opal Diggings', 'mine', 122, 36, 'deep', b => {
    b.g(0, 121, 0); b.start(3, 9);
    b.cut(1, 24, 4, 9); b.leaves(7, 9, 5); b.foe('spin', 14, 9);
    b.cut(19, 24, 10, 18); b.p(19, 21, 12); b.p(22, 24, 15); b.leaves(22, 14, 3);
    b.cut(6, 40, 14, 18); b.p(19, 21, 12); b.p(22, 24, 15);
    b.sign(26, 18, 'Mind your lid. Drop bears let go when you walk underneath.');
    b.foe('bear', 31, 14); b.d(13, 14, 14, 18); b.foe('bear', 10, 14); b.o(7, 18); b.leaves(8, 18, 4);
    b.leaves(28, 18, 6); b.d(36, 37, 14, 18); b.pump(39, 18);
    b.cut(41, 58, 11, 27); b.p(44, 46, 17); b.p(50, 54, 15); b.valve(53, 14, 1); b.leaves(44, 16, 3);
    b.sign(51, 14, 'Puff the valve wheel to open the gate it is piped to.');
    b.foe('moth', 48, 13, { rx: 12 });
    b.mp(41, 27, 41, 19, 2, 340); b.foe('spin', 50, 27); b.leaves(46, 27, 8);
    b.cut(33, 40, 24, 27); b.f(33, 40, 24, 27); b.o(34, 27); b.leaves(35, 27, 4);
    b.cut(59, 80, 23, 27); b.gate(60, 23, 27, 1); b.pump(62, 27);
    b.foe('bear', 66, 23); b.sp(69, 70, 27); b.arc(68, 25, 4, 1); b.foe('bear', 75, 23); b.leaves(72, 27, 6);
    b.cut(81, 102, 8, 31); b.p(81, 82, 28); b.v(85, 31, 13); b.leaves(85, 20, 8, 0, 1);
    b.sp(90, 96, 31); b.foe('moth', 93, 27); b.o(101, 31); b.leaves(98, 31, 2); b.mp(99, 31, 99, 21, 2, 340); b.p(94, 97, 21);
    b.sign(83, 31, 'Bore vents push up hard. Step in and ride.');
    b.p(88, 91, 18); b.cr(93, 95, 15); b.p(98, 102, 12); b.leaves(88, 17, 4); b.leaves(93, 14, 3);
    b.cut(103, 119, 8, 11); b.pump(104, 11); b.foe('bear', 110, 8); b.leaves(106, 11, 7); b.exit(116, 11);
  }),

  build('Salt Lake Jetty', 'salt', 160, 22, 'lake', b => {
    b.start(3, 15); b.g(0, 22, 16); b.foe('liz', 16, 15); b.leaves(6, 15, 5);
    b.sign(9, 15, 'Frilled lizards bolt at you in a straight line. Hop over, or puff first.');
    b.cr(23, 34, 16); b.leaves(24, 15, 10); b.g(26, 30, 20); b.o(28, 19);
    b.g(35, 44, 16); b.pump(37, 15);
    b.g(46, 48, 20); b.v(47, 19, 11, 130, 60); b.p(51, 54, 11); b.leaves(47, 9, 5, 0, 1); b.leaves(51, 10, 4);
    b.g(56, 58, 20); b.v(57, 19, 11, 130, 60, 95); b.p(60, 62, 12); b.leaves(57, 9, 5, 0, 1);
    b.g(64, 84, 13); b.foe('liz', 73, 12); b.foe('spin', 80, 12); b.leaves(67, 12, 4); b.pump(66, 12); b.sp(77, 77, 12);
    b.cr(87, 89, 12); b.cr(92, 94, 10); b.cr(97, 99, 12); b.foe('moth', 91, 7, { rx: 8 }); b.o(93, 3); b.leaves(87, 11, 3); b.leaves(97, 11, 3);
    b.g(101, 120, 14); b.pump(103, 13); b.foe('liz', 115, 13); b.v(109, 13, 9); b.p(111, 114, 5); b.leaves(111, 4, 4); b.leaves(109, 6, 6, 0, 1);
    b.p(121, 124, 4); b.o(123, 3); b.drop(117, 5);
    b.drop(124, 11); b.arc(121, 11, 7, 1.5);
    b.g(128, 159, 14); b.pump(129, 13); b.foe('liz', 137, 13); b.sp(142, 143, 13); b.foe('liz', 147, 13); b.leaves(131, 13, 5); b.arc(141, 11, 4, 1); b.exit(154, 13);
  }),

  build('Boiler Works', 'works', 142, 30, 'deep', b => {
    b.start(3, 23); b.g(0, 20, 24); b.g(0, 141, 0, 3); b.leaves(5, 23, 4); b.cv(11, 19, 24, -1); b.leaves(12, 23, 6);
    b.sign(7, 23, 'Belts carry you along. Lean against them.');
    b.g(21, 34, 27); b.sp(21, 34, 26); b.cv(23, 26, 22, 1); b.cv(29, 32, 22, -1); b.leaves(23, 21, 4); b.leaves(29, 21, 4);
    b.g(35, 62, 24); b.pump(36, 23); b.g(48, 49, 4, 19); b.gate(48, 20, 23, 1); b.gate(49, 20, 23, 1);
    b.p(38, 40, 21); b.p(43, 45, 18); b.p(37, 40, 15); b.valve(37, 14, 1); b.foe('bear', 43, 4); b.foe('spin', 42, 23); b.leaves(43, 17, 3); b.leaves(38, 14, 2);
    b.p(44, 47, 11); b.o(46, 10); b.leaves(44, 10, 2);
    b.pump(52, 23); b.foe('liz', 58, 23); b.leaves(54, 23, 5);
    b.g(63, 76, 28); b.sp(63, 76, 27); b.p(64, 64, 26); b.v(64, 25, 13, 130, 50); b.p(66, 68, 18); b.p(71, 71, 26); b.v(71, 25, 13, 130, 50, 90); b.p(73, 75, 16);
    b.p(67, 69, 9); b.o(68, 8); b.leaves(66, 17, 3); b.leaves(64, 13, 5, 0, 1); b.leaves(71, 13, 5, 0, 1);
    b.g(77, 101, 18); b.pump(79, 17); b.g(97, 98, 4, 13); b.gate(97, 14, 17, 2); b.gate(98, 14, 17, 2);
    b.cut(82, 94, 22, 26); b.cut(86, 88, 18, 21); b.valve(83, 26, 2); b.v(87, 26, 11); b.d(90, 91, 22, 26); b.o(94, 26); b.leaves(92, 26, 2); b.leaves(84, 26, 2);
    b.sign(81, 17, 'The next gate is piped from below.');
    b.foe('moth', 92, 13); b.leaves(90, 17, 5);
    b.g(99, 141, 18); b.cv(104, 110, 18, 1); b.sp(111, 112, 17); b.cv(114, 119, 18, -1); b.foe('spin', 117, 17); b.leaves(104, 17, 6); b.arc(110, 15, 4, 1);
    b.pump(122, 17); b.foe('liz', 129, 17); b.foe('bear', 126, 4); b.leaves(124, 17, 5); b.exit(136, 17);
  }),

  build('The Runaway Goods', 'goods', 168, 19, 'run', b => {
    const car = (x0, x1, y) => b.g(x0, x1, y, 15);
    b.start(4, 10); car(2, 14, 11); b.leaves(7, 10, 5);
    b.sign(6, 10, 'You are on the roof of a moving train. Mind the gaps!');
    car(18, 30, 11); b.foe('spin', 25, 10); b.leaves(20, 10, 4); b.arc(14, 9, 5, 1.5);
    b.foe('moth', 32, 7, { rx: 8 }); b.o(33, 2);
    car(34, 43, 9); b.leaves(36, 8, 5); b.foe('bear', 40, 0);
    car(47, 59, 12); b.g(51, 53, 10, 11); b.pump(48, 11); b.foe('liz', 57, 11); b.leaves(51, 9, 3);
    car(63, 75, 10); b.foe('spin', 67, 9); b.foe('spin', 72, 9); b.leaves(65, 9, 8); b.arc(59, 9, 5, 1.5);
    car(80, 91, 12); b.pump(81, 11); b.sp(85, 86, 11); b.arc(84, 9, 4, 1); b.leaves(88, 11, 3);
    b.p(92, 94, 14); car(95, 106, 8); b.p(93, 94, 11); b.cut(97, 105, 11, 14); b.f(95, 105, 11, 14); b.o(104, 14); b.leaves(98, 14, 5); b.leaves(97, 7, 5);
    b.mp(107, 8, 107, 13, 3, 260); b.drop(110, 7);
    car(112, 124, 12); b.pump(113, 11); b.foe('spin', 118, 11); b.p(116, 120, 6); b.o(118, 5); b.leaves(116, 5, 2); b.leaves(119, 5, 2);
    b.mp(125, 11, 130, 9, 3, 300); b.foe('moth', 129, 6);
    car(135, 145, 10); b.foe('liz', 142, 9); b.leaves(137, 9, 5);
    b.cr(146, 149, 10); car(150, 165, 11); b.foe('spin', 155, 10); b.leaves(152, 10, 5); b.exit(161, 10);
  }),

  build("The Bowerbird's Bower", 'bower', 30, 15, 'boss', b => {
    b.start(4, 11); b.g(0, 29, 12); b.g(0, 0, 0); b.g(29, 29, 0);
    b.p(2, 6, 8); b.p(23, 27, 8);
    b.foe('boss', 24, 2);
    b.L.arena = { floor: 12, perch: 4, lx: 3, rx: 25 };
    b.sign(7, 11, 'He only comes down to strut. That is the time to puff him.');
  }),

  build('The Lost Siding', 'cloud', 96, 26, 'lake', b => {
    b.start(3, 17); b.g(0, 8, 18); b.leaves(5, 17, 4);
    b.sign(6, 17, 'Nobody has used this siding for years. Only the moths remember it.');
    b.p(11, 14, 16); b.leaves(11, 15, 4); b.foe('moth', 17, 13, { rx: 6 }); b.leaves(18, 11, 4, 1, -1);
    b.p(22, 25, 9); b.leaves(22, 8, 4); b.drop(28, 7);
    b.p(31, 33, 10); b.foe('moth', 37, 11, { rx: 10 }); b.leaves(37, 9, 3, 1, -1); b.p(41, 44, 5); b.leaves(41, 4, 4); b.o(43, 1);
    b.p(47, 50, 13); b.leaves(47, 12, 4); b.pump(49, 12); b.mp(52, 13, 57, 17, 3, 300); b.o(59, 22); b.p(58, 61, 23); b.v(61, 22, 9); b.leaves(61, 14, 8, 0, 1);
    b.p(63, 66, 14); b.foe('moth', 69, 11, { rx: 8 }); b.cr(72, 74, 9); b.cr(77, 79, 7); b.o(78, 2); b.foe('moth', 75, 5, { rx: 6 }); b.leaves(72, 8, 3); b.leaves(77, 6, 3);
    b.g(83, 95, 12); b.leaves(84, 11, 6); b.exit(92, 11);
  })
];
if (typeof module !== 'undefined') module.exports = {};
