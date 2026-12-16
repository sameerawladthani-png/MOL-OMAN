// A professional bio (سيرة مهنية) of ربيع بن سعيد أولادثاني: a vertical watercolor reel, 1080x1920.
// Facts come only from the profile he supplied: birth year, 38 years of public service, posts and years, certificates.
// It is a career profile: no campaign, election, candidacy or place-specific content.
// Stroke engine: engine.js (from the Lemo-Opuscar watercolor demo, MIT). 100 BPM, 4/4: bar = 2.4 s. Pure function of t.
// Narration: ElevenLabs eleven_v4, voice "Muafaq" (voice/eleven/NN.mp3), sped up x1.06 into voice/NN.wav.
const BAR = 2.4;
const T = [0, 9.6, 21.6, 33.6, 45.6, 57.6], END = 69.6;
const VO = [1.4, T[1] + .5, T[2] + .5, T[3] + .5, T[4] + .5, T[5] + .9];   // narration starts
// word times inside each take (seconds, after the x1.06 speed-up), from the ElevenLabs word timestamps
const W2 = [4.04, 5.92, 8.64], W3 = [0, 2.3, 6.64], W4 = [3.17, 3.96, 5.02, 6.08, 6.98, 8.08];
const ROWT = { 2: W2.map(w => .5 + w - .15), 3: W3.map(w => .5 + w - .1) };   // each post appears as it is spoken
window.DUR = END;

const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const BLUE = '#1d5fa6', TEAL = '#14998a', NAVY = '#123a72', SKY = '#2f8ccc', MINT = '#7fcbbd', INKC = '#18304d', GOLD = '#d9a03a', PAPERC = '#f5f4ef', WHITE = '#ffffff';
const CA = 'Cairo', AM = 'Amiri';
let PAPERIMG, PORT;
const SAFE_R = 960;                                   // keep text left of the app's side buttons

// ---------- helpers ----------
function washPoly(c, pts, fill, a, passes = 3, jit = 5) {
  for (let p = 0; p < passes; p++) {
    c.beginPath(); pts.forEach(([x, y], i) => { const yy = y + (i % 3 === 0 ? rnd(-jit, jit) : 0), xx = x + (i % 4 === 1 ? rnd(-jit, jit) * .5 : 0); i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); });
    c.closePath(); c.globalAlpha = a / passes * 1.6; c.fillStyle = fill; c.fill();
  }
  c.globalAlpha = 1;
}
function comp(box, fn, seed) {
  const [x0, y0, x1, y1] = box, cvs = document.createElement('canvas');
  cvs.width = Math.max(1, x1 - x0); cvs.height = Math.max(1, y1 - y0);
  const c = cvs.getContext('2d'); c.translate(-x0, -y0);
  withSeed(seed, () => fn(c));
  return { cv: cvs, x0, y0, x1, y1 };
}
const ell = (cx, cy, rx, ry, n = 40, wob = 0, a0 = 0, a1 = Math.PI * 2) => { const P = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), k = 1 + wob * (fbm(i * .37 + cx * .01) - .5); P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } return P; };
const wline = (pts, w = 9, a = .95) => mk(pts, w, WHITE, { prof: 'even', nb: 0, a, rough: .15 });
// a rounded square turned 45 degrees (the profile's diamond)
function diamondPts(cx, cy, r, rr = .22, n = 10) {
  const P = [], V = [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]];
  for (let k = 0; k < 4; k++) {
    const A = V[(k + 3) % 4], B = V[k], C = V[(k + 1) % 4];
    const p0 = [lerp(B[0], A[0], rr), lerp(B[1], A[1], rr)], p1 = [lerp(B[0], C[0], rr), lerp(B[1], C[1], rr)];
    P.push(...qctrl(p0[0], p0[1], B[0], B[1], p1[0], p1[1], n));
  }
  return P;
}
function revClip(c, box, p, dir, seed = 0) {
  const { x0, y0, x1, y1 } = box, wv = u => 22 * Math.sin(u / 83 + seed) + 11 * Math.sin(u / 31 + seed * 2.3) + 6 * Math.sin(u / 13 + seed);
  c.beginPath();
  if (dir === 'left' || dir === 'right') {
    const span = x1 - x0 + 140, f = dir === 'left' ? x1 + 70 - span * p : x0 - 70 + span * p, e = dir === 'left' ? x1 + 120 : x0 - 120;
    c.moveTo(e, y0 - 20); for (let y = y0 - 20; y <= y1 + 20; y += 10) c.lineTo(f + wv(y), y); c.lineTo(e, y1 + 20);
  } else {
    const span = y1 - y0 + 140, f = dir === 'up' ? y1 + 70 - span * p : y0 - 70 + span * p, e = dir === 'up' ? y1 + 120 : y0 - 120;
    c.moveTo(x0 - 20, e); for (let x = x0 - 20; x <= x1 + 20; x += 10) c.lineTo(x, f + wv(x)); c.lineTo(x1 + 20, e);
  }
  c.closePath(); c.clip();
}
function drawRev(c, sp, p, dir = 'up', seed = 0) {
  if (p <= 0) return;
  if (p >= 1) { c.drawImage(sp.cv, sp.x0, sp.y0); return; }
  c.save(); revClip(c, sp, p, dir, seed); c.drawImage(sp.cv, sp.x0, sp.y0); c.restore();
}

// Arabic text, revealed right to left with a small rise; records its screen box for TEXTS
let TXT = [];
function textW(txt, size, font = CA, w = 800) { ctx.save(); ctx.font = `${w} ${size}px ${font}`; const v = ctx.measureText(txt).width; ctx.restore(); return v; }
function fitSize(txt, size, maxW, font, w) { const tw = textW(txt, size, font, w); return tw > maxW ? size * maxW / tw : size; }
function handAr(c, id, txt, x, y, p, o = {}) {
  if (p <= 0) return;
  const font = o.font || CA, wt = o.w || 800, size = o.maxW ? fitSize(txt, o.size || 52, o.maxW, font, wt) : (o.size || 52);
  c.save(); c.font = `${wt} ${size}px ${font}`; c.direction = 'rtl'; c.textAlign = 'right'; c.textBaseline = 'middle';
  const w = c.measureText(txt).width, xr = o.center ? x + w / 2 : x, yy = y + 18 * (1 - eo(p));
  c.save(); c.beginPath(); c.rect(xr + 10 - (w + 24) * eo(p), yy - size * 1.3, (w + 24) * eo(p) + 6, size * 2.6); c.clip();
  c.shadowColor = o.shadow || rgba(PAPERC, .9); c.shadowBlur = o.blur ?? 14; c.fillStyle = rgba(o.col || INKC, o.a ?? .95);
  c.fillText(txt, xr, yy); if (!o.shadow) c.fillText(txt, xr, yy); c.restore();
  const m = c.getTransform(), A = m.transformPoint(new DOMPoint(xr - w, y - size * .75)), B = m.transformPoint(new DOMPoint(xr, y + size * .75));
  TXT.push({ id, text: txt, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y) });
  c.restore();
}
// a diagonal brand bar "/" painted from its lower-left end; (x,y) = lower-left end
function barStroke(x, y, len, w, col, a = .9, seed = 1) {
  return withSeed(seed, () => mk(qcurve(x, y, x + len * .7071, y - len * .7071, rnd(-6, 6), 14), w, col, { prof: 'even', nb: Math.round(w / 9), a, rough: .12 }));
}
// ink splatter around a point (impact)
function splat(c, x, y, p, cols, seed, R = 260, n = 34) {
  if (p <= 0) return;
  withSeed(seed, () => { for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), r = R * Math.sqrt(rnd(.08, 1)) * eo(p), s = rnd(4, 16) * (1 - .3 * p), col = pick(cols);
    const al = .85 * (1 - ss(seg(p, .75, 1)) * .25);
    washPoly(c, ell(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * .8, s, s * rnd(.7, 1.1), 12, .3), col, al, 2, .5);
  } });
}

// ---------- page model ----------
function elDraw(c, e, t) {
  if (e.f) return e.f(c, t);
  if (e.L) { const p = seg(t, e.t0, e.t1); if (p <= 0) return; if (p >= 1 && e.sp) c.drawImage(e.sp.cv, e.sp.x0, e.sp.y0); else drawList(c, e.L, p); return; }
  drawRev(c, e.sp, seg(t, e.t0, e.t1), e.dir, e.seed || 0);
}
const strokesEl = (L, t0, t1) => ({ L, t0, t1, sp: sprite(L) });
function newPage(i) { const t = T[i], t1 = T[i + 1] ?? END; return { i, t, els: [], tx: [], cam: tt => [W / 2, H / 2, 1 + .035 * eio(seg(tt, t, t1))] }; }
function say(pg, id, txt, x, y, t0, o = {}) {
  pg.tx.push({ id, txt, x, y, t0, d: o.d ?? clamp([...txt].length * .03, .35, .9), ...o });
}
function drawPage(c, pg, t) {
  const [cx, cy, s] = pg.cam(t);
  c.save(); c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-cx, -cy);
  c.drawImage(PAPERIMG, -40, -60, W + 80, H + 120);
  for (const e of pg.els) elDraw(c, e, t);
  for (const x of pg.tx) handAr(c, x.id, x.txt, x.x, x.y, seg(t, x.t0, x.t0 + x.d), x);
  c.restore();
}
// brand bars painted in the corners of a page
function cornerBars(pg, t0, seed, set) {
  const L = set.map(([x, y, len, w, col, a], k) => barStroke(x, y, len, w, col, a, seed + k));
  pg.els.push(strokesEl(L, t0, t0 + .7));
}
// a watercolor diamond (two washes, blue and teal) revealed upwards
function diamondSprite(cx, cy, r, seed) {
  return comp([cx - r - 40, cy - r - 40, cx + r + 40, cy + r + 40], c => {
    const P = diamondPts(cx, cy, r);
    washPoly(c, P, BLUE, .82, 3, 3);
    c.save(); c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip();
    const g = c.createLinearGradient(cx - r, cy + r, cx + r, cy - r); g.addColorStop(0, rgba(TEAL, .95)); g.addColorStop(.55, rgba(TEAL, .35)); g.addColorStop(1, rgba(TEAL, 0));
    c.fillStyle = g; c.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    for (let i = 0; i < 9; i++) washPoly(c, ell(cx + rnd(-r, r) * .6, cy + rnd(-r, r) * .6, rnd(60, 160), rnd(40, 120), 24, .4), pick([NAVY, SKY, TEAL]), .12, 2, 6);
    c.restore();
    drawS(c, mk([...P, P[0], P[1]], 4, NAVY, { prof: 'even', nb: 0, a: .35 }));
  }, seed);
}
function portrait(c, cx, bottom, s, p) {
  if (p <= 0 || !PORT) return;
  const w = PORT.width * s, h = PORT.height * s, k = .94 + .06 * eo(p);
  c.save(); c.globalAlpha = ss(p); c.translate(cx, bottom + 30 * (1 - eo(p))); c.scale(k, k);
  c.drawImage(PORT, -w / 2, -h, w, h); c.restore();
}

// ---------- icons: white brush pictograms inside a watercolor disc ----------
const ICONS = {
  infra(x, y) {           // two buildings and a road
    const L = [];
    L.push(wline([[x - 70, y + 52], [x + 72, y + 52]], 9));
    L.push(wline([[x - 58, y + 50], [x - 58, y - 50], [x - 8, y - 50], [x - 8, y + 50]], 8));
    L.push(wline([[x + 8, y + 50], [x + 8, y - 8], [x + 58, y - 8], [x + 58, y + 50]], 8));
    for (const yy of [-28, -2, 24]) L.push(wline([[x - 44, y + yy], [x - 22, y + yy]], 7));
    L.push(wline([[x + 24, y + 16], [x + 42, y + 16]], 7));
    L.push(wline([[x + 4, y - 30], [x + 34, y - 72], [x + 70, y - 72]], 6));                 // crane arm
    return L;
  },
  fort(x, y) {            // a fort tower with merlons and a palm
    const L = [];
    L.push(wline([[x - 70, y + 55], [x + 72, y + 55]], 9));
    L.push(wline([[x - 52, y + 54], [x - 46, y - 34], [x + 6, y - 34], [x + 12, y + 54]], 8));
    for (let k = 0; k < 3; k++) { const xx = x - 46 + k * 21; L.push(wline([[xx, y - 34], [xx, y - 50], [xx + 11, y - 50], [xx + 11, y - 34]], 6)); }
    L.push(wline([[x - 20, y + 54], [x - 20, y + 22], [x - 14, y + 16], [x - 8, y + 22], [x - 8, y + 54]], 6));
    L.push(mk(qcurve(x + 46, y + 54, x + 42, y - 30, 8, 8), 7, WHITE, { prof: 'even', nb: 0, a: .95 }));    // palm trunk
    for (const a of [-2.6, -2.1, -1.4, -.8, -.3]) L.push(mk(polar(x + 42, y - 32, a, 40, 8), 8, WHITE, { prof: 'leaf', nb: 0, a: .95 }));
    return L;
  },
  rings(x, y) {           // two linked rings: partnership
    return [mk(ell(x - 26, y, 44, 44, 34), 10, WHITE, { prof: 'even', nb: 0, a: .95 }), mk(ell(x + 26, y, 44, 44, 34), 10, WHITE, { prof: 'even', nb: 0, a: .95 })];
  },
  people(x, y) {          // three people
    const L = [];
    for (const [dx, dy, s] of [[-42, 8, .8], [42, 8, .8], [0, -4, 1]]) {
      L.push(mk(ell(x + dx, y + dy - 34 * s, 16 * s, 16 * s, 20), 8, WHITE, { prof: 'even', nb: 0, a: .95 }));
      L.push(wline(qctrl(x + dx - 30 * s, y + dy + 46 * s, x + dx, y + dy - 22 * s, x + dx + 30 * s, y + dy + 46 * s, 10), 8));
    }
    return L;
  },
  field(x, y) {           // a playing ground
    const L = [], R = [[x - 66, y - 44], [x + 66, y - 44], [x + 66, y + 44], [x - 66, y + 44]];
    L.push(wline([...R, R[0], R[1]], 8));
    L.push(wline([[x, y - 44], [x, y + 44]], 6));
    L.push(mk(ell(x, y, 20, 20, 24), 6, WHITE, { prof: 'even', nb: 0, a: .95 }));
    L.push(wline([[x - 66, y - 20], [x - 46, y - 20], [x - 46, y + 20], [x - 66, y + 20]], 5));
    L.push(wline([[x + 66, y - 20], [x + 46, y - 20], [x + 46, y + 20], [x + 66, y + 20]], 5));
    return L;
  },
  growth(x, y) {          // rising bars and an arrow
    const L = [];
    L.push(wline([[x - 66, y + 54], [x + 66, y + 54]], 8));
    [[-48, 22], [-14, -4], [20, -30]].forEach(([dx, top]) => L.push(wline([[x + dx, y + 52], [x + dx, y + top]], 20)));
    L.push(wline([[x - 62, y - 6], [x - 20, y - 36], [x + 10, y - 20], [x + 58, y - 62]], 7));
    L.push(wline([[x + 34, y - 62], [x + 60, y - 64], [x + 58, y - 38]], 7));
    return L;
  },
  shop(x, y) {            // a small shop with an awning
    const L = [];
    L.push(wline([[x - 62, y + 54], [x + 62, y + 54]], 8));
    L.push(wline([[x - 54, y - 14], [x - 54, y + 54]], 7)); L.push(wline([[x + 54, y - 14], [x + 54, y + 54]], 7));
    L.push(wline([[x - 66, y - 26], [x - 54, y - 58], [x + 54, y - 58], [x + 66, y - 26]], 7));
    const sc = []; for (let k = 0; k <= 4; k++) { const x0 = x - 66 + k * 33; sc.push(...ell(x0 + 16.5, y - 26, 16.5, 12, 8, 0, Math.PI, 0)); }
    L.push(wline(sc, 6));
    L.push(wline([[x - 12, y + 54], [x - 12, y + 10], [x + 18, y + 10], [x + 18, y + 54]], 6));
    return L;
  },
  vision(x, y) {          // a flag planted on a summit
    const L = [];
    L.push(wline([[x - 72, y + 54], [x - 22, y - 20], [x, y + 6], [x + 26, y - 34], [x + 74, y + 54]], 8));
    L.push(wline([[x - 72, y + 56], [x + 74, y + 56]], 8));
    L.push(wline([[x + 26, y - 34], [x + 26, y - 82]], 6));
    L.push(wline([[x + 26, y - 82], [x + 62, y - 72], [x + 26, y - 60]], 6));
    return L;
  },
  team(x, y) {            // people under an arch: working as one team
    const L = ICONS.people(x, y + 16);
    L.push(wline(ell(x, y + 6, 82, 70, 24, 0, Math.PI * 1.08, Math.PI * 1.92), 7));
    return L;
  },
};
function iconDisc(cx, cy, r, col, kind, seed) {
  const L = withSeed(seed, () => ICONS[kind](cx, cy));
  const disc = comp([cx - r - 30, cy - r - 30, cx + r + 30, cy + r + 30], c => {
    washPoly(c, ell(cx + 8, cy + 12, r, r, 40, .05), NAVY, .18, 2, 1);
    washPoly(c, ell(cx, cy, r, r, 48, .06), col, .9, 3, 2);
    washPoly(c, ell(cx - r * .3, cy - r * .3, r * .55, r * .45, 30, .2), WHITE, .12, 2, 2);
  }, seed);
  return { disc, L, sp: sprite(L) };
}
Object.assign(ICONS, {
  clip(x, y) {            // a clipboard with ticks: coordination and follow-up
    const L = [];
    L.push(wline([[x - 46, y - 56], [x - 46, y + 64], [x + 46, y + 64], [x + 46, y - 56], [x - 46, y - 56]], 8));
    L.push(wline([[x - 20, y - 66], [x - 20, y - 48], [x + 20, y - 48], [x + 20, y - 66], [x - 20, y - 66]], 7));
    for (const yy of [-20, 10, 40]) { L.push(wline([[x - 30, y + yy], [x - 22, y + yy + 8], [x - 10, y + yy - 8]], 6)); L.push(wline([[x + 2, y + yy], [x + 32, y + yy]], 6)); }
    return L;
  },
  chat(x, y) {            // two speech bubbles: public relations
    const L = [];
    L.push(mk([...ell(x - 18, y - 18, 50, 34, 30, 0, Math.PI * .62, Math.PI * 2.5), [x - 52, y + 32]], 8, WHITE, { prof: 'even', nb: 0, a: .95 }));
    L.push(mk([...ell(x + 26, y + 30, 44, 30, 30, 0, Math.PI * 1.62, Math.PI * 3.42), [x + 62, y + 70]], 8, WHITE, { prof: 'even', nb: 0, a: .95 }));
    for (const dx of [-36, -18, 0]) L.push(mk(ell(x + dx, y - 18, 4, 4, 8), 6, WHITE, { prof: 'even', nb: 0, a: .95 }));
    return L;
  },
  gear(x, y) {            // a gear: administration and maintenance
    const L = [mk(ell(x, y, 46, 46, 40), 10, WHITE, { prof: 'even', nb: 0, a: .95 }), mk(ell(x, y, 16, 16, 20), 8, WHITE, { prof: 'even', nb: 0, a: .95 })];
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; L.push(wline([[x + Math.cos(a) * 50, y + Math.sin(a) * 50], [x + Math.cos(a) * 70, y + Math.sin(a) * 70]], 14)); }
    return L;
  },
  brief(x, y) {           // a briefcase: acting director
    const L = [];
    L.push(wline([[x - 66, y - 30], [x + 66, y - 30], [x + 66, y + 56], [x - 66, y + 56], [x - 66, y - 30]], 8));
    L.push(wline([[x - 22, y - 32], [x - 22, y - 56], [x + 22, y - 56], [x + 22, y - 32]], 7));
    L.push(wline([[x - 66, y + 6], [x + 66, y + 6]], 6));
    L.push(wline([[x - 10, y - 2], [x + 10, y - 2], [x + 10, y + 16], [x - 10, y + 16], [x - 10, y - 2]], 6));
    return L;
  },
});

// ---------- page 0: who he is ----------
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
function buildMan() {
  const pg = newPage(0), t = pg.t;
  pg.cam = tt => [W / 2, H / 2, lerp(1.08, 1.02, eo(seg(tt, 0, T[1])))];
  say(pg, 'tag', 'سيرة مهنية', W / 2, 290, .2, { size: 58, w: 800, center: true, col: TEAL, a: .9 });
  const D = diamondSprite(540, 720, 340, 31);
  pg.els.push({ sp: D, t0: t + .3, t1: t + 1.0, dir: 'up', seed: 3 });
  cornerBars(pg, t + .45, 41, [[90, 1180, 300, 56, TEAL, .9], [700, 600, 300, 44, BLUE, .9], [-60, 1300, 260, 70, NAVY, .85], [800, 1880, 360, 80, BLUE, .85]]);
  pg.els.push({ f: (c, tt) => portrait(c, 540, 1080, 1.72, seg(tt, t + .6, t + 1.4)) });
  say(pg, 'n1', 'ربيع بن سعيد', W / 2, 1200, VO[0] + .1, { size: 100, w: 800, center: true, col: NAVY });
  say(pg, 'n2', 'أولادثاني', W / 2, 1335, VO[0] + .9, { size: 130, w: 900, center: true, col: BLUE });
  say(pg, 'n3', 'من مواليد عام ١٩٦٢', W / 2, 1480, VO[0] + 2.4, { size: 58, w: 700, center: true, col: INKC, a: .88 });
  return pg;
}

// ---------- page 1: 38 years of public service ----------
function buildService() {
  const pg = newPage(1), t = pg.t, v = VO[1];
  cornerBars(pg, t + .1, 51, [[-80, 330, 360, 90, TEAL, .85], [820, 1700, 360, 70, BLUE, .85]]);
  const c0 = v - .1, c1 = v + 1.3;
  pg.els.push({ f: (c, tt) => { const p = seg(tt, c0, c1); if (p <= 0) return; const n = Math.round(38 * eo(p));
    c.save(); c.translate(540, 450); const k = 1 + .12 * (1 - ss(seg(tt, c1, c1 + .3))) * (tt > c1 ? 1 : 0); c.scale(k, k);
    c.font = `900 330px ${CA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = rgba(BLUE, .95 * ss(seg(tt, c0, c0 + .2)));
    c.shadowColor = rgba(PAPERC, .9); c.shadowBlur = 20; c.fillText(ar(n), 0, 0);
    const m = c.getTransform(), A = m.transformPoint(new DOMPoint(-200, -150)), B = m.transformPoint(new DOMPoint(200, 150));
    TXT.push({ id: 'n38', text: ar(38), x0: A.x, y0: A.y, x1: B.x, y1: B.y }); c.restore(); } });
  pg.els.push({ f: (c, tt) => splat(c, 540, 450, seg(tt, c1, c1 + .5), [TEAL, MINT, GOLD], 52, 300, 30) });
  say(pg, 'yrs', 'عامًا في الخدمة العامة', W / 2, 650, c1 + .05, { size: 72, w: 800, center: true, col: NAVY });
  const X = 900, Y0 = 790, DY = 205;
  const spine = withSeed(53, () => mk(qcurve(X, Y0 - 10, X, Y0 + 3 * DY + 30, 6, 20), 12, TEAL, { prof: 'even', nb: 3, a: .8 }));
  pg.els.push({ f: (c, tt) => drawS(c, spine, eio(seg(tt, v + 2.4, v + 3.4))) });
  const M = [['١٩٨٢', 'وزارة الكهرباء والمياه'], ['٢٠٠٠', 'وزارة الإسكان والكهرباء والمياه'], ['٢٠٠٧', 'الهيئة العامة للكهرباء والمياه'], ['٢٠١١ حتى ٢٠٢١', 'الهيئة العامة للمياه']];
  const MT = [3.1, 4.15, 5.0, 7.75];
  M.forEach(([yr, org], k) => {
    const y = Y0 + k * DY, t0 = v + MT[k];
    pg.els.push({ f: (c, tt) => { const p = seg(tt, t0, t0 + .3); if (p <= 0) return; withSeed(60 + k, () => washPoly(c, ell(X, y, 26 * eo(p), 26 * eo(p), 24, .1), k === 3 ? GOLD : BLUE, .95, 3, 1)); } });
    say(pg, 'y' + k, yr, X - 60, y - 30, t0 + .05, { size: 58, w: 900, col: BLUE });
    say(pg, 'o' + k, org, X - 60, y + 42, t0 + .2, { size: 50, w: 700, col: INKC, maxW: 760 });
  });
  return pg;
}

// ---------- pages 2 and 3: the posts he held ----------
const POSTS = [
  ['clip', ['موظف تنسيق ومتابعة', 'بمكتب مدير عام الكهرباء'], '١٩٨٢ إلى ١٩٨٦'],
  ['people', ['رئيس قسم الخدمات', 'والعلاقات'], '١٩٨٦ إلى ٢٠٠١'],
  ['chat', ['رئيس قسم', 'العلاقات العامة'], '٢٠٠٠ إلى ٢٠٠١'],
  ['infra', ['رئيس قسم الخدمات'], '٢٠٠٢ إلى ٢٠٠٧'],
  ['gear', ['رئيس قسم الشؤون الإدارية', 'والخدمات والصيانة'], '٢٠٠٧ إلى ٢٠٢١'],
  ['brief', ['قائم بأعمال مدير', 'الشؤون الإدارية'], null],
];
function buildPosts(i, g0) {
  const pg = newPage(i), t = pg.t;
  if (g0 === 0) {
    say(pg, 'ph', 'المسيرة الوظيفية', W / 2, 310, t + .2, { size: 92, w: 900, center: true, col: NAVY, maxW: 900 });
    const U = withSeed(81, () => mk(qcurve(830, 385, 250, 390, -8, 16), 14, GOLD, { a: .75, nb: 3 }));
    pg.els.push({ f: (c, tt) => drawS(c, U, eio(seg(tt, t + .7, t + 1.1))) });
    say(pg, 'ps', 'بدأ مسيرته عام ١٩٨٢', W / 2, 455, VO[i] + .1, { size: 56, w: 700, center: true, col: TEAL });
  } else say(pg, 'ph' + i, 'المسيرة الوظيفية', W / 2, 320, t + .15, { size: 64, w: 800, center: true, col: NAVY, a: .75 });
  cornerBars(pg, t + .1, 90 + i, [[-90, 260, 300, 70, TEAL, .85], [880, 1760, 300, 60, BLUE, .85]]);
  for (let k = 0; k < 3; k++) {
    const g = g0 + k, [kind, lines, yrs] = POSTS[g], cy = (g0 === 0 ? 690 : 620) + k * 350, cx = 830, t0 = t + ROWT[i][k], col = g % 2 ? TEAL : BLUE;
    const I = iconDisc(cx, cy, 112, col, kind, 200 + g);
    pg.els.push({ f: (c, tt) => { const p = seg(tt, t0, t0 + .35); if (p <= 0) return; const s = .6 + .4 * eo(p) + .06 * Math.sin(Math.PI * p);
      c.save(); c.globalAlpha = ss(p * 1.5); c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy); c.drawImage(I.disc.cv, I.disc.x0, I.disc.y0); c.restore();
      const q = seg(tt, t0 + .25, t0 + .8); if (q > 0) { if (q >= 1) c.drawImage(I.sp.cv, I.sp.x0, I.sp.y0); else drawList(c, I.L, q); } } });
    const all = yrs ? [...lines, yrs] : lines, n = all.length, LH = 72;
    all.forEach((ln, j) => {
      const isYr = yrs && j === n - 1;
      say(pg, `p${g}_${j}`, ln, 670, cy + (j - (n - 1) / 2) * LH, t0 + .3 + j * .18, { size: isYr ? 50 : 56, w: isYr ? 800 : (j === 0 ? 900 : 700), col: isYr ? TEAL : (j === 0 ? NAVY : INKC), maxW: 610, d: .35 });
    });
  }
  return pg;
}

// ---------- page 4: qualifications ----------
function buildQual() {
  const pg = newPage(4), t = pg.t;
  say(pg, 'qh', 'تأهيلٌ مستمر', W / 2, 330, t + .25, { size: 110, w: 900, center: true, col: NAVY });
  say(pg, 'qs', 'شهادات ودورات في', W / 2, 455, VO[4] + 1.2, { size: 54, w: 700, center: true, col: TEAL });
  const Q = ['الإدارة الرياضية الفعّالة', 'فن التفاوض', 'الحوكمة', 'التخطيط الإداري والمتابعة', 'إدارة المشتريات والمناقصات', 'إدارة العلاقات العامة'];
  Q.forEach((q, k) => {
    const y = 610 + k * 170, t0 = VO[4] + W4[k] - .15, col = k % 2 ? TEAL : BLUE;
    const wd = Math.min(880, textW(q, 58, CA, 800) + 130), x0 = 540 - wd / 2, x1 = 540 + wd / 2;
    const pill = comp([x0 - 30, y - 80, x1 + 30, y + 80], c => {
      const P = [...ell(x1 - 62, y, 62, 62, 16, .05, -Math.PI / 2, Math.PI / 2), ...ell(x0 + 62, y, 62, 62, 16, .05, Math.PI / 2, Math.PI * 1.5)];
      washPoly(c, P.map(([a, b]) => [a + 6, b + 8]), NAVY, .15, 2, 1); washPoly(c, P, col, .9, 3, 2);
    }, 70 + k);
    pg.els.push({ sp: pill, t0, t1: t0 + .3, dir: 'left', seed: k });
    say(pg, 'q' + k, q, 540, y, t0 + .15, { size: 58, w: 800, center: true, col: WHITE, shadow: rgba(NAVY, .5), blur: 8, d: .3 });
  });
  return pg;
}

// ---------- page 5: the close ----------
const FIN_T = T[5] + 7.3;                         // after the last word: the closing chord
function buildClose() {
  const pg = newPage(5), t = pg.t, v = VO[5];
  pg.cam = tt => [W / 2, H / 2, lerp(1.06, 1, eo(seg(tt, t, t + 3)))];
  const D = diamondSprite(540, 560, 290, 33);
  pg.els.push({ sp: D, t0: t + .1, t1: t + .7, dir: 'up', seed: 9 });
  cornerBars(pg, t + .2, 111, [[-140, 640, 560, 120, NAVY, .9], [-40, 820, 420, 80, TEAL, .9], [720, 1930, 380, 100, BLUE, .88], [860, 1840, 300, 66, TEAL, .9]]);
  pg.els.push({ f: (c, tt) => portrait(c, 540, 880, 1.42, seg(tt, t + .3, t + 1.0)) });
  say(pg, 'c1', 'ربيع بن سعيد', W / 2, 1010, v + .05, { size: 96, w: 800, center: true, col: NAVY });
  say(pg, 'c2', 'أولادثاني', W / 2, 1140, v + .8, { size: 124, w: 900, center: true, col: BLUE });
  say(pg, 'c3', '٣٨ عامًا من الخبرة', W / 2, 1300, v + 2.3, { size: 86, w: 900, center: true, col: TEAL, d: .45 });
  say(pg, 'c4', 'في الخدمة العامة', W / 2, 1420, v + 4.4, { size: 62, w: 700, center: true, col: INKC, a: .9 });
  const U = withSeed(7, () => mk(qcurve(860, 1490, 220, 1496, -10, 18), 20, GOLD, { a: .8, nb: 5 }));
  pg.els.push({ f: (c, tt) => drawS(c, U, eio(seg(tt, FIN_T - .1, FIN_T + .35))) });
  pg.els.push({ f: (c, tt) => splat(c, 540, 1300, seg(tt, FIN_T, FIN_T + .6), [TEAL, BLUE, GOLD], 23, 300, 22) });
  return pg;
}

// ---------- the frame ----------
// transition: three brand bars sweep across the frame; the page cuts underneath at T[i]
const SWEEP = .5;
let SWB;
function sweep(c, t) {
  for (let i = 1; i < T.length; i++) {
    const p = seg(t, T[i] - SWEEP, T[i] + SWEEP); if (p <= 0 || p >= 1) continue;
    const u = eio(p), off = lerp(-560, 2680, u);
    SWB.forEach((b, k) => { c.save(); c.translate(off * .7071 + b.d * .7071, off * .7071 + b.d * .7071); drawS(c, b.s); c.restore(); });
  }
}
let PAGES;
function render(t) {
  TXT = [];
  const c = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  let i = 0; while (i < T.length - 1 && t >= T[i + 1]) i++;
  drawPage(c, PAGES[i], t);
  const end = seg(t, END - .6, END); if (end > 0) { c.globalAlpha = ss(end); c.drawImage(PAPERIMG, 0, 0, W, H); c.globalAlpha = 1; if (end > .5) TXT = []; }
  sweep(c, t);
  render.last = t;
}
window.render = render;
window.TEXTS = t => { if (render.last !== t) render(t); return TXT.map(x => ({ ...x })); };

// ---------- sound events ----------
function buildEvents() {
  const EV = [];
  for (let i = 1; i < T.length; i++) EV.push({ t: T[i] - SWEEP, type: 'sweep', d: 2 * SWEEP });
  PAGES.forEach((pg, i) => {
    for (const e of pg.els) if (e.t0 !== undefined && e.t1 - e.t0 >= .05) EV.push({ t: e.t0, type: 'brush', d: e.t1 - e.t0, page: i });
    for (const x of pg.tx) EV.push({ t: x.t0, type: 'pen', d: x.d });
  });
  EV.push({ t: VO[1] + 1.3, type: 'hit' }, { t: FIN_T, type: 'hit', big: 1 });
  for (let k = 0; k < 38; k++) { const tt = VO[1] - .1 + 1.4 * (1 - Math.cbrt(1 - (k + .5) / 38)); EV.push({ t: tt, type: 'tick', k }); }
  for (const i of [2, 3]) for (let k = 0; k < 3; k++) EV.push({ t: T[i] + ROWT[i][k], type: 'pop', k });
  for (let k = 0; k < 6; k++) EV.push({ t: VO[4] + W4[k] - .15, type: 'pop', k });
  T.forEach((t, i) => EV.push({ t, type: 'sec', i }));
  VO.forEach((t, i) => EV.push({ t, type: 'vo', i }));
  return EV.sort((a, b) => a.t - b.t);
}

// ---------- init ----------
(async () => {
  PAPERIMG = new Image(); PAPERIMG.src = 'paper.jpg'; await PAPERIMG.decode();
  PORT = new Image(); PORT.src = 'portrait.png'; await PORT.decode();
  await Promise.all([document.fonts.load(`900 80px ${CA}`, 'ربيع ٣٨'), document.fonts.load(`800 60px ${CA}`, 'سيرة'), document.fonts.load(`700 52px ${CA}`, 'مهنية')]);
  SWB = [[-260, 230, NAVY], [0, 300, TEAL], [270, 210, BLUE]].map(([d, w, col], k) => ({ d, s: withSeed(500 + k, () => mk(qcurve(-1400, 1400, 1400, -1400, 0, 20), w, col, { prof: 'even', nb: 6, a: .97, rough: .08 })) }));
  PAGES = [buildMan(), buildService(), buildPosts(2, 0), buildPosts(3, 3), buildQual(), buildClose()];
  window.EV = buildEvents();
  window.READY = true;
})();
