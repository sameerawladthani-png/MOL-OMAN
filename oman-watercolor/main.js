// «عُمان · لوحة لا تجفّ»: a traveller's watercolour journal, four pages that paint themselves.
// Pure function of t. Stroke engine: engine.js (from the Lemo-Opuscar watercolor demo, MIT).
const T = [0, 5, 10, 15, 20, 25], END = 32.5;            // title, mountains, oasis, sands, sea, ending (72 BPM, 3/4: bar = 2.5 s)
const VO = [0.9, 5.6, 10.7, 16.6, 20.8, 26.3];
const VOD = [3.02, 3.52, 4.10, 3.19, 3.65, 2.59];
const SUBS = ['عُمان، أرضٌ ترسمها الشمسُ والماء', 'في الجبال، يجري الفَلَج بين القرى منذ قرون', 'وبين النخيل، تقف القلاع شاهدةً على التاريخ',
  'ثم تمتدّ الرمال، ذهباً لا ينتهي', 'حتى الساحل، حيث تعود المراكب إلى مسقط', 'عُمان… لوحةٌ لا تجفّ أبداً'];
const CUES = SUBS.map((text, i) => ({ t0: VO[i], t1: Math.min(i < 5 ? VO[i + 1] - .05 : END - .2, Math.max(VO[i] + VOD[i] + .6, VO[i] + 1.8)), text }));
window.DUR = END;

const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const VERM = '#c8442a', TPAPER = '#f3ead8';
let PAPERIMG;
const AR = '"Aref Ruqaa"', AM = 'Amiri';

// ---------- drawing helpers ----------
function bboxPts(polys, pad = 24) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const P of polys) for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [Math.floor(x0 - pad), Math.floor(y0 - pad), Math.ceil(x1 + pad), Math.ceil(y1 + pad)];
}
function washPoly(c, pts, fill, a, passes = 3, jit = 5) {
  for (let p = 0; p < passes; p++) {
    c.beginPath(); pts.forEach(([x, y], i) => { const yy = y + (i % 3 === 0 ? rnd(-jit, jit) : 0), xx = x + (i % 4 === 1 ? rnd(-jit, jit) * .5 : 0); i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); });
    c.closePath(); c.globalAlpha = a / passes * 1.6; c.fillStyle = fill; c.fill();
  }
  c.globalAlpha = 1;
}
// a sprite drawn once by fn(c) in page coordinates inside [x0,y0,x1,y1]
function comp(box, fn, seed) {
  const [x0, y0, x1, y1] = box, cvs = document.createElement('canvas');
  cvs.width = Math.max(1, x1 - x0); cvs.height = Math.max(1, y1 - y0);
  const c = cvs.getContext('2d'); c.translate(-x0, -y0);
  withSeed(seed, () => fn(c));
  return { cv: cvs, x0, y0, x1, y1 };
}
const vgrad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const ridgeEdge = (pts, w, col, a = .5) => { const out = []; for (let i = 0; i < pts.length - 1; i += 10) out.push(mk(pts.slice(i, Math.min(pts.length, i + 11)), w, col, { prof: 'even', nb: 3, a, rough: .35 })); return out; };

// reveal a sprite behind a wavy brush edge: dir = side the paint moves toward
function drawRev(c, sp, p, dir = 'left', seed = 0) {
  if (p <= 0) return;
  if (p >= 1) { c.drawImage(sp.cv, sp.x0, sp.y0); return; }
  const { x0, y0, x1, y1 } = sp, wv = u => 26 * Math.sin(u / 83 + seed) + 13 * Math.sin(u / 31 + seed * 2.3) + 8 * Math.sin(u / 13 + seed);
  c.save(); c.beginPath();
  if (dir === 'left' || dir === 'right') {
    const span = x1 - x0 + 140, f = dir === 'left' ? x1 + 70 - span * p : x0 - 70 + span * p, e = dir === 'left' ? x1 + 120 : x0 - 120;
    c.moveTo(e, y0 - 20); for (let y = y0 - 20; y <= y1 + 20; y += 10) c.lineTo(f + wv(y), y); c.lineTo(e, y1 + 20);
  } else {
    const span = y1 - y0 + 140, f = dir === 'up' ? y1 + 70 - span * p : y0 - 70 + span * p, e = dir === 'up' ? y1 + 120 : y0 - 120;
    c.moveTo(x0 - 20, e); for (let x = x0 - 20; x <= x1 + 20; x += 10) c.lineTo(x, f + wv(x)); c.lineTo(x1 + 20, e);
  }
  c.closePath(); c.clip(); c.drawImage(sp.cv, sp.x0, sp.y0); c.restore();
}

// hand-written Arabic note, revealed right to left like writing; records its screen box for TEXTS
let TXT = [];
function handAr(c, id, txt, x, y, p, o = {}) {
  if (p <= 0) return;
  const size = o.size || 52;
  c.save(); c.font = `${o.w || 700} ${size}px ${o.font || AR}`; c.direction = 'rtl'; c.textAlign = 'right'; c.textBaseline = 'middle';
  const w = c.measureText(txt).width, xr = o.center ? x + w / 2 : x;
  c.save(); c.beginPath(); c.rect(xr + 10 - (w + 24) * eo(p), y - size * 1.3, (w + 24) * eo(p) + 6, size * 2.6); c.clip();
  c.shadowColor = rgba(TPAPER, .95); c.shadowBlur = 16; c.fillStyle = rgba(o.col || INK, o.a ?? .9);
  c.globalAlpha *= o.alpha ?? 1; c.fillText(txt, xr, y); c.fillText(txt, xr, y); c.restore();
  const m = c.getTransform(), A = m.transformPoint(new DOMPoint(xr - w, y - size * .75)), B = m.transformPoint(new DOMPoint(xr, y + size * .75));
  TXT.push({ id, text: txt, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y) });
  c.restore();
}
function leader(c, x0, y0, x1, y1, p, bend = 20, a = .75) {
  if (p <= 0) return;
  const pts = qcurve(x0, y0, x1, y1, bend, 16), m = Math.max(1, Math.round(16 * clamp(p)));
  c.beginPath(); for (let i = 0; i <= m; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]);
  c.strokeStyle = rgba(INK, a); c.lineWidth = 2; c.lineCap = 'round'; c.stroke();
  if (p >= 1) { c.beginPath(); c.arc(x1, y1, 3.5, 0, 7); c.fillStyle = rgba(INK, a); c.fill(); }
}
// note = {id,t0,txt,x,y (right edge of text), ax,ay (target) | at(t)->[ax,ay], size, font}
function drawNote(c, n, t) {
  if (t < n.t0) return;
  const [ax, ay] = n.at ? n.at(t) : [n.ax, n.ay];
  leader(c, n.lx ?? n.x - 40, n.ly ?? n.y + (n.size || 52) * .7, ax, ay, seg(t, n.t0, n.t0 + .6), n.bend ?? 18);
  handAr(c, n.id, n.txt, n.x, n.y, seg(t, n.t0 + .3, n.t0 + 1.1), n);
}
function stamp(c, x, y, s, p) {
  if (p <= 0) return;
  const k = 1 + .25 * (1 - eo(seg(p, 0, .5))), a = eo(seg(p, 0, .35));
  c.save(); c.translate(x, y); c.scale(k * s, k * s); c.rotate(-.06);
  c.globalAlpha = a; withSeed(77, () => washPoly(c, [[-38, -38], [38, -38], [38, 38], [-38, 38]], VERM, .85, 3, 2.5));
  c.font = `700 54px ${AR}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = rgba(TPAPER, .92); c.fillText('ع', 0, 4);
  c.restore();
}

// ---------- page model ----------
// element: {sp, t0, t1, dir, seed} wash sprite | {L, t0, t1, sp} stroke list | {f(c,t)} custom
function elDraw(c, e, t) {
  if (e.f) return e.f(c, t);
  if (e.L) { const p = seg(t, e.t0, e.t1); if (p <= 0) return; if (p >= 1 && e.sp) c.drawImage(e.sp.cv, e.sp.x0, e.sp.y0); else drawList(c, e.L, p); return; }
  drawRev(c, e.sp, seg(t, e.t0, e.t1), e.dir, e.seed || 0);
}
const strokesEl = (L, t0, t1) => ({ L, t0, t1, sp: sprite(L) });
function drawPage(c, pg, t, cam) {
  const [cx, cy, s] = cam || pg.cam(t);
  c.save(); c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-cx, -cy);
  c.drawImage(PAPERIMG, 0, 0, pg.w, pg.h);
  for (const e of pg.els) elDraw(c, e, t);
  for (const n of pg.notes) drawNote(c, n, t);
  c.restore();
}

// ---------- palm (local coords, root at 0,0) ----------
function palm(h, lean) {
  const S = [], sc = h / 320, tx = lean * h, ty = -h, trunk = qctrl(0, 0, lean * h * .15, -h * .5, tx, ty, 14);
  S.push(mk(trunk, 15 * sc + 4, '#7a5a3c', { prof: 'trunk', nb: 4, a: .9 }));
  for (let i = 1; i < 13; i++) { const [x, y] = trunk[i]; S.push(mk(qcurve(x - 7 * sc, y, x + 7 * sc, y + 2, 2, 3), 2.2 * sc + .6, '#4a3424', { prof: 'even', nb: 0, a: .55 })); }
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1) - .5) * Math.PI * 1.85 + rnd(-.12, .12), len = h * rnd(.36, .48);
    const side = Math.abs(Math.cos(a)), ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * .55 + side * len * .5;
    const spine = qctrl(tx, ty, tx + Math.cos(a) * len * .55, ty + Math.sin(a) * len * .6 - len * .2, ex, ey, 10);
    S.push(mk(spine, 4 * sc + 1, '#4f6b38', { prof: 'tip', nb: 0, a: .85 }));
    for (let j = 2; j < spine.length; j++) {
      const [px, py] = spine[j], q = spine[j - 1], dir = Math.atan2(py - q[1], px - q[0]), ll = (20 + (1 - j / spine.length) * 12) * sc;
      for (const sd of [-1, 1]) { const la = dir + sd * 1.0; S.push(mk(qcurve(px, py, px + Math.cos(la) * ll, py + Math.sin(la) * ll + ll * .35, 1, 3), 6 * sc + 1, pick(['#6f8f4e', '#5d7d40', '#8ea860', '#3f5e3a']), { prof: 'leaf', nb: 0, a: rnd(.7, .92) })); }
    }
  }
  clump(S, tx, ty + 16 * sc, 12 * sc, 8, ['#b5652e', '#c8803d', '#9a5426'], { l0: 4 * sc, l1: 7 * sc, w0: 5 * sc, w1: 8 * sc, a0: .75, a1: .95 });
  return S;
}
// a palm that paints in, then sways
function palmEl(x, y, h, lean, t0, t1, ph) {
  const L = withSeed(Math.round(x * 7 + h), () => palm(h, lean)).map(s => ({ ...s, pts: s.pts.map(([a, b]) => [a + x, b + y]) }));
  const sp = sprite(L);
  return { t0, t1, f: (c, t) => {
    const p = seg(t, t0, t1); if (p <= 0) return;
    if (p < 1) return drawList(c, L, p);
    const k = .012 * ss(seg(t, t1, t1 + .8)) * (Math.sin(1.15 * t + ph) + .4 * Math.sin(2.7 * t + 2 * ph));
    c.save(); c.translate(x, y); c.transform(1, 0, k, 1, 0, 0); c.translate(-x, -y); c.drawImage(sp.cv, sp.x0, sp.y0); c.restore();
  } };
}

// ---------- PAGE 1: the Hajar mountains, tilt down to the falaj ----------
function buildMountains() {
  const t = T[1], pg = { w: 1920, h: 1760, els: [], notes: [] };
  pg.cam = tt => [960, lerp(540, 1220, eio(seg(tt, t + 2.4, t + 4.6))), 1];
  const line = (f, x0 = -60, x1 = 1980, st = 12) => { const P = []; for (let x = x0; x <= x1; x += st) P.push([x, f(x)]); return P; };
  const far = x => 470 - 170 * fbm(x / 420 + 2) - 170 * Math.exp(-(((x - 1250) / 300) ** 2)) - 40 * fbm(x / 70 + 4) - 18 * fbm(x / 23 + 6);
  const mid = x => 650 - 150 * fbm(x / 300 + 7) - 90 * Math.exp(-(((x - 640) / 300) ** 2)) - 16 * fbm(x / 45 + 9);
  const near = x => 830 + 290 * Math.exp(-(((x - 1020) / 360) ** 2)) - 80 * fbm(x / 200 + 3) - 14 * fbm(x / 40 + 1);
  pg.peak = [1250, far(1250)];
  // sky (already on the page when it is revealed)
  pg.els.push({ sp: comp([-40, -40, 1960, 1060], c => washPoly(c, [[-40, -40], [1960, -40], [1960, 1060], [-40, 1060]], vgrad(c, 0, 1060, [[0, '#bccdd4'], [.55, '#e3dccb'], [.85, '#f1d6ae'], [1, rgba('#f1d6ae', 0)]]), .55, 3, 2), 11), t0: t - 1, t1: t - .99 });
  const ridge = (f, col, edge, a, y1, seed) => { const P = line(f); const poly = [...P, [1980, y1], [-60, y1]], top = Math.min(...P.map(q => q[1]));
    return comp(bboxPts([poly]), c => { washPoly(c, poly, vgrad(c, top, y1, [[0, col], [.72, col], [1, rgba(col, 0)]]), a); for (const s of ridgeEdge(P, 5, edge, .45)) drawS(c, s); }, seed); };
  pg.els.push({ sp: ridge(far, '#b3a2a6', '#7d6b74', .55, 1250, 12), t0: t + .2, t1: t + 1.2, dir: 'left', seed: 1 });
  // a pale mist band between layers
  pg.els.push({ sp: comp([-60, 520, 1980, 760], c => washPoly(c, [[-60, 560], [1980, 540], [1980, 750], [-60, 760]], vgrad(c, 540, 760, [[0, rgba(TPAPER, 0)], [.5, rgba(TPAPER, 1)], [1, rgba(TPAPER, 0)]]), .4, 3, 8), 13), t0: t + .9, t1: t + 1.3, dir: 'left' });
  pg.els.push({ sp: ridge(mid, '#c08a5c', '#8e5538', .6, 1380, 14), t0: t + .9, t1: t + 1.9, dir: 'left', seed: 2 });
  // valley floor
  pg.els.push({ sp: comp([-60, 980, 1980, 1800], c => washPoly(c, [[-60, 1000], [1980, 1000], [1980, 1800], [-60, 1800]], vgrad(c, 1000, 1760, [[0, '#d6be92'], [1, '#bfa073']]), .5, 3, 4), 15), t0: t + 1.6, t1: t + 2.6, dir: 'down', seed: 3 });
  pg.els.push({ sp: ridge(near, '#a0613f', '#6e3e2a', .62, 1520, 16), t0: t + 1.7, t1: t + 2.7, dir: 'left', seed: 4 });
  // gullies: dry-brush strokes down the rock
  const G = withSeed(17, () => { const L = []; for (let i = 0; i < 46; i++) { const f = pick([mid, near]), x = rnd(0, 1920), y = f(x) + rnd(8, 40); L.push(mk(qcurve(x, y, x + rnd(-40, 40), y + rnd(60, 150), rnd(-12, 12), 8), rnd(6, 13), f === mid ? '#8e5538' : '#6e3e2a', { a: rnd(.35, .6) })); } return L; });
  pg.els.push(strokesEl(G, t + 1.4, t + 2.9));
  // terraces of the green mountain, on the left slope
  const TR = withSeed(18, () => { const L = []; for (let r = 0; r < 9; r++) { const y = 930 + r * 30, x0 = 60 + r * 14, x1 = 560 - r * 22 + rnd(-20, 20);
    L.push(mk(qcurve(x0, y, x1, y + rnd(-6, 8), rnd(-14, 8), 12), rnd(10, 14), pick(['#7f9a5a', '#6f8f4e', '#8ea860']), { prof: 'even', a: .85 }));
    L.push(mk(qcurve(x0 + 4, y + 9, x1 - 4, y + 11, -6, 10), 3, '#7a5234', { prof: 'even', nb: 0, a: .55 })); } return L; });
  pg.els.push(strokesEl(TR, t + 2.4, t + 3.6));
  // the falaj: a channel that runs down the valley
  const FP = []; for (let i = 0; i <= 42; i++) FP.push([1060 - i * 5 + 30 * Math.sin(i / 5), 1020 + i * 13]);
  pg.falaj = FP;
  const FL = withSeed(19, () => [mk(FP, 13, '#5fa8a6', { prof: 'even', nb: 2, a: .85 }), edgeOf(mk(FP, 13, '#5fa8a6', { prof: 'even', nb: 0 }), 1, 3, '#2f6f84', .7), edgeOf(mk(FP, 15, '#000', { prof: 'even', nb: 0 }), -1, 4, '#8a6a4a', .6)]);
  pg.els.push({ f: (c, tt) => { const p = seg(tt, t + 3.0, t + 4.2); if (p <= 0) return; for (const s of FL) drawS(c, s, p);
    if (tt > t + 4.0) { c.save(); c.beginPath(); FP.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.setLineDash([10, 26]); c.lineDashOffset = -tt * 70;
      c.strokeStyle = rgba(TPAPER, .75 * ss(seg(tt, t + 4.0, t + 4.6))); c.lineWidth = 3; c.lineCap = 'round'; c.stroke(); c.restore(); } } });
  // village and gardens where the water arrives
  const vill = comp([560, 1380, 1260, 1700], c => {
    clump_s(c, 760, 1560, 120, 70, ['#6f8f4e', '#5d7d40', '#8ea860']); clump_s(c, 1040, 1600, 110, 60, ['#6f8f4e', '#3f5e3a', '#8ea860']);
    const hs = [[640, 1520, 80, 60], [720, 1500, 100, 74], [830, 1510, 70, 52], [905, 1490, 110, 80], [1020, 1505, 84, 60], [1110, 1520, 76, 56], [700, 1590, 90, 58], [960, 1600, 96, 64]];
    for (const [x, y, w, h] of hs) house(c, x, y, w, h, '#d8b48a', '#b88a5e');
  }, 20);
  pg.els.push({ sp: vill, t0: t + 3.6, t1: t + 4.6, dir: 'up', seed: 5 });
  for (const [x, y, h, l, d] of [[600, 1560, 120, .08, 0], [1180, 1580, 140, -.1, .15], [880, 1640, 110, .05, .3]]) pg.els.push(palmEl(x, y, h, l, t + 3.9 + d, t + 4.7 + d, x));
  pg.notes.push({ id: 'peak', t0: t + .35, txt: 'جبل شمس، ٣٠٠٩ م', x: 1830, y: 120, ax: 1258, ay: pg.peak[1] + 14, size: 44, font: AM, w: 700, lx: 1440, ly: 150, bend: -20 });
  pg.notes.push({ id: 'falaj', t0: t + 3.4, txt: 'فَلَج', x: 1430, y: 1150, ax: FP[14][0] + 8, ay: FP[14][1], size: 62, lx: 1330, ly: 1180, bend: 16 });
  return pg;
}
function clump_s(c, cx, cy, r, n, cols) { const S = []; clump(S, cx, cy, r, n, cols, { l0: 8, l1: 16, w0: 7, w1: 12, sx: 1.4, sy: .45 }); for (const s of S) drawS(c, s); }
function house(c, x, y, w, h, front, side) {
  washPoly(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], front, .8, 3, 2);
  const d = w * .22; washPoly(c, [[x + w, y], [x + w + d, y - d * .35], [x + w + d, y + h - d * .35], [x + w, y + h]], side, .75, 2, 1.5);
  drawS(c, mk([[x - 2, y], [x + w * .5, y - 1], [x + w + 2, y]], 3, '#7a5234', { prof: 'even', nb: 0, a: .6 }));
  for (let i = 0; i < Math.max(1, Math.round(w / 40)); i++) { const wx = x + 12 + i * 34; drawS(c, mk([[wx, y + h * .35], [wx, y + h * .35 + 12]], 7, '#5a3b28', { prof: 'even', nb: 0, a: .8 })); }
}

// ---------- PAGE 2: palms and the fort, push in to the tower ----------
function buildOasis() {
  const t = T[2], pg = { w: 1920, h: 1080, els: [], notes: [] };
  pg.cam = tt => { const k = eio(seg(tt, t + 2.8, T[3])); return [lerp(960, 770, k), lerp(540, 520, k), lerp(1, 1.26, k)]; };
  pg.els.push({ sp: comp([-40, -40, 1960, 800], c => washPoly(c, [[-40, -40], [1960, -40], [1960, 800], [-40, 800]], vgrad(c, 0, 800, [[0, '#c9dadf'], [.6, '#efe0c4'], [.82, '#f4d9b0'], [1, rgba('#f4d9b0', 0)]]), .55, 3, 2), 21), t0: t - 1, t1: t - .99 });
  const hills = x => 520 - 110 * fbm(x / 380 + 21) - 30 * fbm(x / 70 + 2);
  { const P = []; for (let x = -60; x <= 1980; x += 12) P.push([x, hills(x)]); const poly = [...P, [1980, 820], [-60, 820]];
    pg.els.push({ sp: comp(bboxPts([poly]), c => { washPoly(c, poly, '#c3a99c', .5); for (const s of ridgeEdge(P, 4, '#9a8078', .35)) drawS(c, s); }, 22), t0: t + .9, t1: t + 1.5, dir: 'left', seed: 6 }); }
  pg.els.push({ sp: comp([-60, 720, 1980, 1120], c => washPoly(c, [[-60, 750], [1980, 735], [1980, 1120], [-60, 1120]], vgrad(c, 740, 1080, [[0, '#dcc08f'], [1, '#c39a64']]), .55, 3, 4), 23), t0: t + 1.1, t1: t + 1.7, dir: 'left', seed: 7 });
  // fort body
  const merl = (x0, x1, y, mw = 26, mh = 24) => { const P = [[x0, y]]; for (let x = x0; x < x1 - mw; x += mw * 2) P.push([x, y - mh], [x + mw, y - mh], [x + mw, y], [x + mw * 2, y]); P.push([x1, y]); return P; };
  const body = comp([440, 330, 1440, 800], c => {
    const wall = [...merl(520, 1380, 545), [1380, 775], [520, 775]]; washPoly(c, wall, '#d2a476', .72, 3, 2.5);
    const rt = [...merl(462, 660, 410, 22, 22), [660, 778], [462, 778]]; washPoly(c, rt, '#d9ae80', .75, 3, 2);
    washPoly(c, [[610, 410], [660, 410], [660, 778], [610, 778]], '#a8774f', .5, 2, 2);
    washPoly(c, [[462, 410], [490, 410], [490, 778], [462, 778]], '#e8c9a0', .35, 2, 2);
    const st = [...merl(1250, 1412, 445, 20, 22), [1412, 778], [1250, 778]]; washPoly(c, st, '#d2a476', .75, 3, 2);
    washPoly(c, [[1372, 445], [1412, 445], [1412, 778], [1372, 778]], '#a8774f', .55, 2, 2);
    washPoly(c, [[520, 700], [1380, 700], [1380, 778], [520, 778]], '#b88a5e', .3, 2, 4);
  }, 24);
  pg.els.push({ sp: body, t0: t + 1.5, t1: t + 2.4, dir: 'up', seed: 8 });
  const DT = withSeed(25, () => { const L = [];
    const door = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; door.push([950 - Math.cos(a) * 38, 700 - Math.sin(a) * 30]); }
    L.push(mk([[912, 775], ...door, [988, 775]], 10, '#5a3b28', { prof: 'even', nb: 2, a: .85 }));
    for (let x = 920; x <= 980; x += 15) L.push(mk([[x, 705], [x, 772]], 8, '#6a4a33', { prof: 'even', nb: 0, a: .8 }));
    for (const [x, y] of [[540, 520], [585, 600], [540, 680], [1290, 540], [1330, 640], [700, 610], [800, 600], [1100, 600], [1200, 610]]) L.push(mk([[x, y], [x, y + 26]], 8, '#4a3424', { prof: 'even', nb: 0, a: .85 }));
    for (const P of [[[520, 545], [1380, 545]], [[462, 410], [660, 410]], [[1250, 445], [1412, 445]]]) L.push(mk(qcurve(...P[0], ...P[1], 2, 14), 3, '#7a5234', { prof: 'even', nb: 0, a: .55 }));
    for (const x of [462, 660, 1250, 1412]) L.push(mk(qcurve(x, x < 700 ? 410 : 445, x, 778, rnd(-3, 3), 10), 3, '#7a5234', { prof: 'even', nb: 0, a: .5 }));
    return L; });
  pg.els.push(strokesEl(DT, t + 2.2, t + 3.0));
  // palm grove: a burst on the downbeat
  const palms = [[140, 930, 430, .1], [300, 980, 360, -.06], [1530, 960, 420, -.12], [1700, 990, 470, .05], [1850, 940, 380, -.08], [1100, 1010, 300, .08], [760, 1030, 260, -.1]];
  palms.forEach(([x, y, h, l], i) => pg.els.push(palmEl(x, y, h, l, t + 2.5 + i * .07, t + 3.2 + i * .07, i * 1.7)));
  const GR = withSeed(26, () => { const L = []; for (let i = 0; i < 40; i++) { const x = rnd(0, 1920), y = rnd(960, 1070); L.push(mk(qcurve(x, y, x + rnd(30, 90), y + rnd(-4, 4), rnd(-4, 4), 6), rnd(5, 10), pick(['#b08758', '#9a7449', '#c9a46f']), { a: rnd(.35, .6) })); } return L; });
  pg.els.push(strokesEl(GR, t + 1.7, t + 2.5));
  pg.notes.push({ id: 'fort', t0: t + 3.3, txt: 'قَلْعَة', x: 420, y: 300, ax: 560, ay: 420, size: 64, lx: 330, ly: 345, bend: -16 });
  return pg;
}

// ---------- PAGE 3: the Sharqiya sands, a lateral dolly ----------
function buildSands() {
  const t = T[3], pg = { w: 2900, h: 1080, els: [], notes: [] };
  pg.cam = tt => [lerp(1940, 960, eio(seg(tt, t + 1.6, T[4]))), 540, 1];
  pg.els.push({ sp: comp([-40, -40, 2940, 760], c => washPoly(c, [[-40, -40], [2940, -40], [2940, 760], [-40, 760]], vgrad(c, 0, 760, [[0, '#d6dcd5'], [.5, '#efd7b0'], [.8, '#f6e1bd'], [1, rgba('#f6e1bd', 0)]]), .55, 3, 2), 31), t0: t - 1, t1: t - .99 });
  const layers = [[560, 50, 520, '#f0cfa0', '#d7aa80'], [645, 75, 640, '#e8bb86', '#c98f62'], [740, 95, 760, '#e3ab70', '#bd7f52'], [850, 115, 900, '#d99a5c', '#ae6c44'], [970, 130, 1100, '#cf8a4c', '#9c5c38']];
  pg.crest = [];
  layers.forEach(([base, amp, lam, col, sh], k) => {
    const ph = k * .37, yf = x => { const u = (((x / lam + ph) % 1) + 1) % 1, f = u < .7 ? Math.sin(u / .7 * Math.PI / 2) : Math.cos((u - .7) / .3 * Math.PI / 2); return base - amp * f * (.65 + .45 * fbm(x / 700 + k * 3)); };
    pg.crest.push(yf);
    const P = []; for (let x = -60; x <= 2960; x += 10) P.push([x, yf(x)]);
    const poly = [...P, [2960, 1120], [-60, 1120]];
    const sp = comp(bboxPts([poly]), c => {
      washPoly(c, poly, col, .7, 3, 3);
      for (let n = -1; n < 2960 / lam + 1; n++) {           // lee faces: from crest (u=.7) to trough (u=1)
        const xa = (n + .7 - ph) * lam, xb = (n + 1 - ph) * lam; if (xb < -60 || xa > 2960) continue;
        const S = []; for (let x = xa; x <= xb; x += 8) S.push([x, yf(x)]);
        const B = []; for (let x = xb; x >= xa; x -= 8) B.push([x, Math.min(yf(xb) + 6, yf(x) + amp * .9 * (x - xa) / (xb - xa) + 30)]);
        washPoly(c, [...S, ...B], sh, .55, 3, 2);
      }
      for (const s of ridgeEdge(P, 4, sh, .5)) drawS(c, s);
      for (let i = 0; i < 26; i++) { const x = rnd(0, 2900), y = yf(x) + rnd(20, 70); drawS(c, mk(qcurve(x, y, x + rnd(60, 160), y + rnd(-8, 8), rnd(-8, 8), 8), rnd(3, 5), sh, { prof: 'even', nb: 0, a: .3 })); }
    }, 32 + k);
    pg.els.push({ sp, t0: t + 1.7 + k * .12, t1: t + 2.3 + k * .12, dir: 'left', seed: 9 + k });
  });
  // wind drifting sand off the near crest
  pg.els.push({ f: (c, tt) => { const a = .55 * ss(seg(tt, t + 2.6, t + 3.2)); if (a <= 0) return; c.save(); c.lineCap = 'round';
    for (let k = 2; k < 5; k++) { const yf = pg.crest[k]; c.beginPath(); for (let x = 0; x <= 2900; x += 14) { const y = yf(x) - 6 - 4 * Math.sin(x / 90 + k); x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.setLineDash([30 + k * 6, 120]); c.lineDashOffset = tt * (90 + k * 30); c.strokeStyle = rgba(TPAPER, a * (.4 + k * .12)); c.lineWidth = 2.5; c.stroke(); } c.restore(); } });
  // a small caravan walking along the second crest
  const camel = withSeed(41, () => { const L = []; const s = 1;
    const K = '#4a3628';
    L.push(mk(qcurve(-24, -22, 22, -22, -10, 8), 20, K, { prof: 'even', nb: 2, a: .85 }));           // body
    L.push(mk(qcurve(-10, -30, 8, -30, -12, 6), 14, K, { prof: 'even', nb: 0, a: .85 }));            // hump
    L.push(mk(qcurve(20, -24, 33, -44, 6, 6), 8, K, { prof: 'even', nb: 0, a: .85 }));               // neck
    L.push(mk([[31, -45], [43, -41]], 8, K, { prof: 'even', nb: 0, a: .85 }));                       // head
    for (const x of [-17, -10, 11, 17]) L.push(mk([[x, -16], [x + rnd(-1.5, 1.5), 6]], 4.5, K, { prof: 'even', nb: 0, a: .85 }));
    L.push(mk([[-1, -40], [-1, -55]], 8, K, { prof: 'even', nb: 0, a: .85 }));                      // rider
    L.push(mk([[-3, -60], [1, -60]], 9, K, { prof: 'even', nb: 0, a: .85 }));
    return L; });
  const cx0 = 1520, CAR = [0, 1, 2].map(i => cx0 + i * 120);
  pg.carX = tt => -12 * (tt - t);
  pg.els.push({ f: (c, tt) => { const p = seg(tt, t + 2.3, t + 3.1); if (p <= 0) return;
    for (const [i, x0] of CAR.entries()) { const x = x0 + pg.carX(tt), y = pg.crest[1](x) + 4, bob = 1.5 * Math.sin(tt * 5 + i);
      c.save(); c.translate(x, y + bob); c.scale(-1.7, 1.7); drawList(c, camel, p); c.restore(); } } });
  pg.notes.push({ id: 'sands', t0: t + 1.9, txt: 'رمال الشرقية', x: 1880, y: 230, at: tt => { const x = CAR[1] + pg.carX(tt); return [x, pg.crest[1](x) - 110]; }, size: 58, lx: 1660, ly: 275, bend: 18 });
  return pg;
}

// ---------- PAGE 4: Muscat, the sea and a dhow coming home ----------
function buildSea() {
  const t = T[4], pg = { w: 1920, h: 1080, els: [], notes: [] };
  pg.cam = () => [960, 540, 1];
  pg.els.push({ sp: comp([-40, -40, 1960, 700], c => washPoly(c, [[-40, -40], [1960, -40], [1960, 700], [-40, 700]], vgrad(c, 0, 700, [[0, '#c4dade'], [.6, '#ece2cc'], [.82, '#f5dcb6'], [1, rgba('#f5dcb6', 0)]]), .55, 3, 2), 51), t0: t - 1, t1: t - .99 });
  const m1 = x => 360 - 140 * fbm(x / 200 + 5) - 70 * fbm(x / 55 + 1) - 40 * Math.exp(-(((x - 1650) / 200) ** 2));
  const m2 = x => 470 - 70 * fbm(x / 130 + 8) - 30 * fbm(x / 40 + 3);
  for (const [f, col, ed, a, sd] of [[m1, '#8a6a66', '#6b4f4f', .6, 52], [m2, '#6f5250', '#4f3a3a', .62, 53]]) {
    const P = []; for (let x = -60; x <= 1980; x += 10) P.push([x, f(x)]); const poly = [...P, [1980, 700], [-60, 700]];
    pg.els.push({ sp: comp(bboxPts([poly]), c => { washPoly(c, poly, col, a); for (const s of ridgeEdge(P, 5, ed, .45)) drawS(c, s); }, sd), t0: t + .3 + (sd - 52) * .3, t1: t + 1.1 + (sd - 52) * .3, dir: 'left', seed: sd });
  }
  const town = comp([100, 420, 1800, 640], c => {
    const hs = []; withSeed(54, () => { for (let x = 140; x < 1480; x += rnd(55, 95)) hs.push([x, 600 - rnd(0, 18), rnd(50, 90), rnd(34, 70)]); });
    hs.forEach(([x, y, w, h]) => house(c, x, y - h, w, h, '#f4ecdc', '#bdb6ae'));
    // a dome and a slim minaret among the houses
    washPoly(c, (() => { const P = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; P.push([900 - Math.cos(a) * 48, 532 - Math.sin(a) * 46]); } return P; })(), '#f4ecdc', .95, 2, 1);
    washPoly(c, [[905, 490], [948, 530], [948, 534], [905, 534]], '#bdb6ae', .5, 2, 1);
    washPoly(c, [[1010, 420], [1026, 420], [1026, 540], [1010, 540]], '#f4ecdc', .95, 2, 1); washPoly(c, [[1020, 420], [1026, 420], [1026, 540], [1020, 540]], '#bdb6ae', .5, 2, 1);
    // a watchtower on the rock
    washPoly(c, [[1560, 600], [1610, 500], [1700, 480], [1760, 600]], '#5f4646', .7, 3, 3);
    washPoly(c, [[1630, 500], [1690, 500], [1690, 430], [1630, 430]], '#f4ecdc', .95, 2, 1); washPoly(c, [[1670, 500], [1690, 500], [1690, 430], [1670, 430]], '#bdb6ae', .55, 2, 1);
    for (let x = 1630; x < 1690; x += 15) washPoly(c, [[x, 430], [x + 8, 430], [x + 8, 420], [x, 420]], '#f4ecdc', .95, 1, 0);
  }, 55);
  pg.els.push({ sp: town, t0: t + 1.0, t1: t + 1.7, dir: 'up', seed: 12 });
  const sea = comp([-60, 580, 1980, 1120], c => {
    washPoly(c, [[-60, 600], [1980, 600], [1980, 1120], [-60, 1120]], vgrad(c, 600, 1080, [[0, '#9bcfc6'], [.35, '#5fa8a6'], [1, '#2f6f84']]), .62, 3, 3);
    for (let i = 0; i < 140; i++) { const y = 610 + Math.pow(rnd(), 1.3) * 460, x = rnd(-40, 1900), l = 20 + (y - 600) * .18;
      drawS(c, mk(qcurve(x, y, x + l, y + rnd(-2, 2), rnd(-3, 3), 6), 2 + (y - 600) * .012, '#2f6f84', { prof: 'even', nb: 0, a: rnd(.25, .5) })); }
    for (let i = 0; i < 60; i++) { const y = 605 + Math.pow(rnd(), 1.6) * 400, x = rnd(-40, 1900), l = 30 + (y - 600) * .25;
      drawS(c, mk(qcurve(x, y, x + l, y + rnd(-2, 2), rnd(-3, 3), 6), 2.5 + (y - 600) * .01, TPAPER, { prof: 'even', nb: 0, a: rnd(.5, .8) })); }
    for (let x = -60; x < 1980; x += 90) drawS(c, mk(qcurve(x, 603, x + 100, 604, 1, 6), 8, '#d9bf93', { prof: 'even', nb: 2, a: .6 }));
  }, 56);
  pg.els.push({ sp: sea, t0: t + .6, t1: t + 1.4, dir: 'left', seed: 13 });
  // the dhow (local coords: waterline at y=0, bow to the left)
  const DH = withSeed(57, () => { const L = [];
    for (let k = 0; k < 5; k++) { const y = -6 + k * 6; L.push(mk(qctrl(-205 + k * 18, -30 + k * 8, -20, 34 - k * 3, 168 - k * 6, -40 + k * 9, 14), 12, pick(['#7a5234', '#6a4a33', '#8a6040']), { prof: 'even', nb: 3, a: .85 })); }
    L.push(mk([[-210, -32], [-20, -26], [172, -44]], 4, '#3d2a1c', { prof: 'even', nb: 0, a: .9 }));
    L.push(mk([[-10, -30], [12, -330]], 7, '#3d2a1c', { prof: 'even', nb: 2, a: .9 }));                    // mast
    L.push(mk(qcurve(-235, -140, 160, -352, -10, 10), 5, '#3d2a1c', { prof: 'even', nb: 0, a: .9 }));     // yard
    const A = [-225, -142], B = [150, -348], C = [92, -48];
    for (let k = 0; k < 14; k++) { const u = (k + .5) / 14, a = [lerp(A[0], C[0], u), lerp(A[1], C[1], u)], b = [lerp(B[0], C[0], u), lerp(B[1], C[1], u)];
      L.push(mk(qcurve(a[0], a[1], b[0], b[1], -14 * (1 - u), 10), 26 * (1 - u * .5), pick(['#efe2c6', '#e8d8b8', '#f2e6cd', '#e3d2b0']), { prof: 'even', nb: 3, a: .82 })); }
    L.push(mk(qcurve(A[0], A[1], C[0], C[1], 30, 10), 5, '#bfae8c', { prof: 'even', nb: 0, a: .7 }));
    L.push(mk(qcurve(-120, -48, 92, -48, 6, 8), 10, '#cdbf9f', { prof: 'even', nb: 2, a: .7 }));
    L.push(mk(qcurve(150, -348, 92, -48, -24, 12), 5, VERM, { prof: 'even', nb: 2, a: .85 }));          // the accent: the sail's edge
    for (let k = 0; k < 6; k++) L.push(mk(qcurve(-150 + k * 50, 30 + k % 2 * 10, -110 + k * 50, 32 + k % 2 * 10, 2, 5), 4, '#3e5f6a', { prof: 'even', nb: 0, a: .4 }));
    return L; });
  pg.dhow = tt => [lerp(2160, 1180, eo(seg(tt, t + 1.2, T[5] + .6))), 790 + 3 * Math.sin(tt * 1.7)];
  pg.els.push({ f: (c, tt) => { const p = seg(tt, t + 1.2, t + 2.6); if (p <= 0) return; const [x, y] = pg.dhow(tt);
    c.save(); c.translate(x, y); c.rotate(.012 * Math.sin(tt * 1.3));
    c.globalAlpha = ss(seg(p, .25, .7)); c.fillStyle = rgba('#ecdcbc', .75); c.beginPath(); c.moveTo(-225, -142); c.quadraticCurveTo(-40, -270, 150, -348); c.quadraticCurveTo(110, -190, 92, -48); c.quadraticCurveTo(-60, -80, -225, -142); c.fill(); c.globalAlpha = 1;
    drawList(c, DH, p); c.restore(); } });
  // gulls
  pg.els.push({ f: (c, tt) => { if (tt < t + 2.0) return; const a = ss(seg(tt, t + 2.0, t + 2.6)); c.save(); c.strokeStyle = rgba(INK, .7 * a); c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const x = 600 + i * 90 - (tt - t) * (18 + i * 4), y = 230 + i * 30 + 8 * Math.sin(tt * 1.4 + i), f = 9 * Math.sin(tt * 6 + i * 2);
      c.beginPath(); c.moveTo(x - 18, y - f); c.quadraticCurveTo(x - 8, y - 10, x, y); c.quadraticCurveTo(x + 8, y - 10, x + 18, y - f); c.stroke(); } c.restore(); } });
  // the last stroke, left unfinished: the brush lifts mid-way
  const LAST = withSeed(58, () => mk(qcurve(1320, 905, 560, 925, -24, 24), 18, '#2f6f84', { nb: 6, a: .8 }));
  pg.els.push({ f: (c, tt) => { const p = .62 * eio(seg(tt, T[5] + .15, T[5] + 1.0)); if (p > 0) drawS(c, LAST, p); } });
  pg.notes.push({ id: 'muscat', t0: t + 1.8, txt: 'مَسْقَط', x: 1120, y: 140, ax: 820, ay: 545, size: 64, lx: 1000, ly: 190, bend: 14 });
  return pg;
}

// ---------- title page and the ending spread ----------
let BLOOM;
function drawTitle(c, t) {
  const s = lerp(1.18, 1, eio(seg(t, 0, 4.4)));
  c.save(); c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-W / 2, -H / 2);
  c.drawImage(PAPERIMG, 0, 0, W, H);
  const b = eo(seg(t, 1.3, 3.6)); if (b > 0) { c.save(); c.translate(960, 520); c.scale(.25 + .75 * b, .25 + .75 * b); c.globalAlpha = Math.min(1, b * 1.6); c.drawImage(BLOOM.cv, BLOOM.x0, BLOOM.y0); c.restore(); }
  handAr(c, 'title', 'عُمان', 960, 470, seg(t, .3, 1.9), { size: 250, center: true });
  stamp(c, 1215, 650, 1, seg(t, 2.6, 3.1));
  c.restore();
}
let PAGES, FINAL = [];
const M = 170, MT = 430, G = 110, SW = 2 * M + 2 * 1920 + G, SH = MT + M + 2 * 1080 + G;
const SLOT = [[M + 1920 + G, MT], [M, MT], [M + 1920 + G, MT + 1080 + G], [M, MT + 1080 + G]];   // RTL: mountains, oasis, sands, sea
function drawSpread(c, t) {
  const k = eio(seg(t, T[5] + 1.2, T[5] + 4.6)), fit = Math.min(W / SW, H / SH) * .98;
  const [px, py] = SLOT[3], cx = lerp(px + 960, SW / 2, k), cy = lerp(py + 540, SH / 2 - 10, k), s = Math.exp(lerp(0, Math.log(fit), k));
  c.save(); c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-cx, -cy);
  c.drawImage(PAPERIMG, -1400, -900, SW + 2800, SH + 1800); c.fillStyle = 'rgba(150,115,80,.16)'; c.fillRect(-1400, -900, SW + 2800, SH + 1800);
  for (let i = 0; i < 4; i++) {
    const [x, y] = SLOT[i];
    c.save(); c.shadowColor = 'rgba(60,40,25,.28)'; c.shadowBlur = 40; c.shadowOffsetY = 12; c.fillStyle = TPAPER; c.fillRect(x, y, 1920, 1080); c.restore();
    if (i < 3) c.drawImage(FINAL[i], x, y); else { c.save(); c.beginPath(); c.rect(x, y, 1920, 1080); c.clip(); c.translate(x, y); drawPage(c, PAGES[3], t, [W / 2, H / 2, 1]); c.restore(); }
  }
  // the route, in ink, right to left
  const ap = seg(t, T[5] + 3.3, T[5] + 4.1);
  if (ap > 0) for (const [x0, y0, x1, y1] of [[M + 1920 + G + 60, MT + 540, M + 1920 - 60, MT + 540], [M + 1920 + G + 60, MT + 1080 + G + 540, M + 1920 - 60, MT + 1080 + G + 540]]) {
    c.save(); c.setLineDash([18, 16]); c.lineWidth = 7; c.strokeStyle = rgba(INK, .7); c.beginPath(); const P = qcurve(x0, y0, x1, y1, 40, 20), m = Math.round(20 * ap); P.slice(0, m + 1).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore();
  }
  handAr(c, 'end-title', 'عُمان', SW / 2, MT / 2 + 10, seg(t, T[5] + 3.8, T[5] + 4.8), { size: 300, center: true });
  stamp(c, SW / 2 - 420, MT / 2 + 40, 2.6, seg(t, T[5] + 4.8, T[5] + 5.3));
  c.restore();
}

// ---------- subtitles (screen space, on the paper) ----------
function drawSubs(c, t) {
  for (const q of CUES) {
    if (t < q.t0 || t > q.t1) continue;
    const a = ss(seg(t, q.t0, q.t0 + .25)) * (1 - ss(seg(t, q.t1 - .25, q.t1)));
    c.save(); c.font = `400 46px ${AM}`; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = rgba(TPAPER, 1); c.shadowBlur = 18; c.fillStyle = rgba(INK, .78 * a);
    for (let i = 0; i < 3; i++) c.fillText(q.text, 960, 1010); c.restore();
  }
}

// ---------- transitions and the frame ----------
function slideOver(c, t, a, b, t0) {           // new page b slides over page a from the right
  const p = eio(seg(t, t0, t0 + .9)), off = W * (1 - p);
  drawPage(c, a, t);
  c.save(); const g = c.createLinearGradient(off - 70, 0, off, 0); g.addColorStop(0, 'rgba(70,45,25,0)'); g.addColorStop(1, 'rgba(70,45,25,.28)'); c.fillStyle = g; c.fillRect(off - 70, 0, 70, H); c.restore();
  c.save(); c.translate(off, 0); c.beginPath(); c.rect(0, 0, W, H); c.clip(); drawPage(c, b, t); c.restore();
}
function render(t) {
  TXT = [];
  const c = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  const [P1, P2, P3, P4] = PAGES;
  if (t < T[1]) drawTitle(c, t);
  else if (t < T[1] + .9) {
    drawTitle(c, t); const p = eio(seg(t, T[1], T[1] + .9)), f = W + 90 - (W + 180) * p, wv = y => 30 * Math.sin(y / 70 + 1) + 14 * Math.sin(y / 23);
    c.save(); c.beginPath(); c.moveTo(W + 200, -20); for (let y = -20; y <= H + 20; y += 10) c.lineTo(f + wv(y), y); c.lineTo(W + 200, H + 20); c.closePath(); c.clip(); drawPage(c, P1, t); c.restore();
  }
  else if (t < T[2]) drawPage(c, P1, t);
  else if (t < T[2] + .9) slideOver(c, t, P1, P2, T[2]);
  else if (t < T[3]) drawPage(c, P2, t);
  else if (t < T[3] + .9) slideOver(c, t, P2, P3, T[3]);
  else if (t < T[4]) {
    drawPage(c, P3, t); const p = eio(seg(t, T[4] - .8, T[4]));
    if (p > 0) { const f = H + 80 - (H + 200) * p; c.save(); c.beginPath(); c.moveTo(-20, H + 40); for (let x = -20; x <= W + 20; x += 10) c.lineTo(x, f + 34 * Math.sin(x / 110 + 2) + 16 * Math.sin(x / 37)); c.lineTo(W + 20, H + 40); c.closePath(); c.clip(); c.drawImage(PAPERIMG, 0, 0, W, H); c.restore(); }
  }
  else if (t < T[5]) {
    drawPage(c, P4, t); const a = 1 - ss(seg(t, T[4], T[4] + .6));
    if (a > 0) { c.globalAlpha = a; c.drawImage(PAPERIMG, 0, 0, W, H); c.globalAlpha = 1; }
  }
  else drawSpread(c, t);
  drawSubs(c, t);
  render.last = t;
}
window.render = render;
window.TEXTS = t => { if (render.last !== t) render(t); return TXT.map(x => ({ ...x, x0: Math.max(x.x0, -1e4), y0: x.y0 })); };

// ---------- sound events ----------
function buildEvents() {
  const EV = [];
  PAGES.forEach((pg, i) => { for (const e of pg.els) { if (e.t0 === undefined || e.t1 - e.t0 < .05) continue;
    const cx = e.sp ? (e.sp.x0 + e.sp.x1) / 2 : 960; EV.push({ t: e.t0, type: 'brush', d: e.t1 - e.t0, pan: clamp((cx - pg.w / 2) / 1200, -.7, .7), page: i }); }
    for (const n of pg.notes) EV.push({ t: n.t0 + .3, type: 'pen', d: .8 }); });
  EV.push({ t: .3, type: 'pen', d: 1.6 }, { t: 1.3, type: 'brush', d: 2.0, pan: 0 }, { t: 2.6, type: 'stamp' }, { t: T[1], type: 'wipe', d: .9 },
    { t: T[2], type: 'turn' }, { t: T[3], type: 'turn' }, { t: T[3] + 1.7, type: 'burst' }, { t: T[4] - .8, type: 'mist', d: .8 },
    { t: T[4] + 2.2, type: 'gull' }, { t: T[4] + 3.6, type: 'gull' }, { t: T[5] + 1.0, type: 'lift' },
    { t: T[5] + 4.1, type: 'pen', d: 1.0 }, { t: T[5] + 4.8, type: 'stamp' });
  VO.forEach((t, i) => EV.push({ t, type: 'vo', i }));
  T.forEach((t, i) => EV.push({ t, type: 'sec', i }));
  CUES.forEach(q => EV.push({ t: q.t0, type: 'sub', t1: q.t1, text: q.text }));
  return EV.sort((a, b) => a.t - b.t);
}

// ---------- init ----------
(async () => {
  PAPERIMG = new Image(); PAPERIMG.src = 'paper.jpg'; await PAPERIMG.decode();
  await Promise.all([document.fonts.load(`700 60px ${AR}`, 'عُمان'), document.fonts.load(`400 46px ${AM}`, 'عُمان ٣'), document.fonts.load(`700 44px ${AM}`, 'جبل ٣')]);
  BLOOM = comp([-560, -460, 560, 460], c => {
    const P = []; for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, r = 480 * (.82 + .3 * fbm(i * .21 + 3)); P.push([Math.cos(a) * r * 1.05, Math.sin(a) * r * .78]); }
    washPoly(c, P, '#f0c48a', .5, 3, 10);
    const Q = P.map(([x, y]) => [x * .55, y * .55 + 20]); washPoly(c, Q, '#e8a868', .35, 3, 8);
  }, 3);
  PAGES = [buildMountains(), buildOasis(), buildSands(), buildSea()];
  for (let i = 0; i < 3; i++) {                   // finished pages for the spread, at their last framing
    const o = document.createElement('canvas'); o.width = W; o.height = H; const c = o.getContext('2d');
    const end = [T[2], T[3], T[4]][i] - .01; drawPage(c, PAGES[i], end, PAGES[i].cam(end)); FINAL.push(o);
  }
  window.EV = buildEvents();
  window.READY = true;
})();
