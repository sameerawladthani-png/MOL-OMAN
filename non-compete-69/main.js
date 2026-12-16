// «عدم المنافسة · المادة (٦٩)»: a painted explainer notebook, one page per rule, with Arabic narration (ElevenLabs).
// Pure function of t. Stroke engine: engine.js (from the Lemo-Opuscar watercolor demo, MIT).
const T = [0, 7.5, 20, 32.5, 42.5, 55, 67.5, 80], END = 95;   // 72 BPM, 3/4: bar = 2.5 s
const TR = [null, 'wipe', 'turn', 'turn', 'mist', 'turn', 'turn', 'turn'];
const VO = [0.4, T[1] + .9, T[2] + .9, T[3] + 1.0, T[4] + .9, T[5] + .9, T[6] + .6, T[7] + 2.4];   // narration starts (ElevenLabs, voice/NN.wav)
window.DUR = END;

const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const VERM = '#c8442a', TPAPER = '#f3ead8', BROWN = '#6a4a33', GOLD = '#c99a3e', OCHRE = '#d9a45c', TEAL = '#2f7f86', TEAL2 = '#5fa8a6', RUST = '#b5652e', SKIN = '#d9a77c';
let PAPERIMG;
const AR = '"Aref Ruqaa"', AM = 'Amiri';
const RX = 1790;                                     // right margin of the text column

// ---------- drawing helpers ----------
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
const line = (pts, w, col, a = .85, nb = 0) => mk(pts, w, col, { prof: 'even', nb, a });
function drawRev(c, sp, p, dir = 'left', seed = 0) {
  if (p <= 0) return;
  if (p >= 1) { c.drawImage(sp.cv, sp.x0, sp.y0); return; }
  c.save(); revClip(c, sp, p, dir, seed); c.drawImage(sp.cv, sp.x0, sp.y0); c.restore();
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

// hand-written Arabic, revealed right to left like writing; records its screen box for TEXTS
let TXT = [];
function handAr(c, id, txt, x, y, p, o = {}) {
  if (p <= 0) return;
  const size = o.size || 52;
  c.save(); c.font = `${o.w || 700} ${size}px ${o.font || AR}`; c.direction = 'rtl'; c.textAlign = 'right'; c.textBaseline = 'middle';
  const w = c.measureText(txt).width, xr = o.center ? x + w / 2 : x;
  c.save(); c.beginPath(); c.rect(xr + 10 - (w + 24) * eo(p), y - size * 1.3, (w + 24) * eo(p) + 6, size * 2.6); c.clip();
  c.shadowColor = rgba(TPAPER, .95); c.shadowBlur = 16; c.fillStyle = rgba(o.col || INK, o.a ?? .92);
  c.fillText(txt, xr, y); c.fillText(txt, xr, y); c.restore();
  const m = c.getTransform(), A = m.transformPoint(new DOMPoint(xr - w, y - size * .75)), B = m.transformPoint(new DOMPoint(xr, y + size * .75));
  TXT.push({ id, text: txt, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y) });
  c.restore();
}
function textW(txt, size, font = AR, w = 700) { ctx.save(); ctx.font = `${w} ${size}px ${font}`; const v = ctx.measureText(txt).width; ctx.restore(); return v; }
// a vermilion seal with paper-coloured text
function stamp(c, x, y, s, p, txt = '٦٩', id = null, hw = 40, fs = 50, rot = -.06) {
  if (p <= 0) return;
  const k = 1 + .25 * (1 - eo(seg(p, 0, .5))), a = eo(seg(p, 0, .35));
  c.save(); c.translate(x, y); c.scale(k * s, k * s); c.rotate(rot);
  c.globalAlpha = a; withSeed(77, () => washPoly(c, [[-hw, -40], [hw, -40], [hw, 40], [-hw, 40]], VERM, .88, 3, 2.5));
  c.font = `700 ${fs}px ${AM}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = rgba(TPAPER, .95); c.fillText(txt, 0, 4);
  if (id) { const m = c.getTransform(), A = m.transformPoint(new DOMPoint(-hw, -40)), B = m.transformPoint(new DOMPoint(hw, 40));
    TXT.push({ id, text: txt, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y) }); }
  c.restore();
}
function badge(c, x, y, n, p) {                      // ink circle with a numeral, marks a numbered case
  if (p <= 0) return; const a = ss(p);
  c.save(); c.globalAlpha = a; withSeed(80 + n, () => washPoly(c, ell(x, y, 30, 30, 24, .12), INK2, .85, 3, 1.5));
  c.font = `700 40px ${AM}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = rgba(TPAPER, .96); c.fillText(['١', '٢'][n - 1], x, y + 3); c.restore();
}

// ---------- pictograms (drawn in page coordinates) ----------
function person(c, x, y, s, shirt) {
  const head = ell(x, y - 150 * s, 40 * s, 42 * s, 30, .06);
  const body = [[x - 82 * s, y], ...qctrl(x - 82 * s, y, x - 80 * s, y - 95 * s, x, y - 98 * s, 8), ...qctrl(x, y - 98 * s, x + 80 * s, y - 95 * s, x + 82 * s, y, 8), [x + 82 * s, y]];
  washPoly(c, body, shirt, .8, 3, 2.5); washPoly(c, head, SKIN, .8, 3, 1.5);
  drawS(c, mk(head, 4, BROWN, { prof: 'even', nb: 0, a: .55 }));
  drawS(c, mk(body.slice(1, -1), 4, mixc(shirt, '#000000', .35), { prof: 'even', nb: 0, a: .55 }));
  washPoly(c, ell(x, y - 175 * s, 42 * s, 18 * s, 20, .1, Math.PI, Math.PI * 2), '#3d3129', .7, 2, 1);   // hair
}
function contractSprite(cx, cy, w, h, seed) {
  return comp([cx - w / 2 - 30, cy - h / 2 - 30, cx + w / 2 + 30, cy + h / 2 + 30], c => {
    const R = [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
    washPoly(c, R.map(([x, y]) => [x + 8, y + 10]), '#b9a57f', .25, 2, 1);
    washPoly(c, R, '#fbf6ec', .97, 3, 1.5);
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) drawS(c, line([R[a], R[b]], 3, '#a8916c', .6));
    drawS(c, line([[cx + w * .3, cy - h * .36], [cx - w * .3, cy - h * .36]], 12, BROWN, .8, 2));
    for (let i = 0; i < 6; i++) { const y = cy - h * .2 + i * h * .085, x1 = cx + w * .36, x0 = cx - w * .36 + (i === 5 ? w * .3 : rnd(0, w * .12)); drawS(c, line([[x1, y], [x0, y]], 5, '#9a8a74', .65)); }
  }, seed);
}
function signature(x, y, w, seed) { return withSeed(seed, () => { const P = []; for (let i = 0; i <= 24; i++) { const u = i / 24; P.push([x + w / 2 - w * u, y + 10 * Math.sin(u * 14 + seed) * (1 - u * .4) - 6 * u]); } return mk(P, 3.5, INK, { prof: 'tip', nb: 0, a: .85 }); }); }
function keyStrokes(x, y, s) {                     // ring at the right, shaft to the left, bit at the end
  const L = [];
  L.push(mk(ell(x + 170 * s, y, 78 * s, 78 * s, 36, .05), 34 * s, GOLD, { prof: 'even', nb: 5, a: .88 }));
  L.push(mk(qcurve(x + 92 * s, y, x - 190 * s, y + 2, 4, 14), 30 * s, GOLD, { prof: 'even', nb: 5, a: .88 }));
  L.push(mk([[x - 160 * s, y], [x - 160 * s, y + 70 * s]], 28 * s, GOLD, { prof: 'even', nb: 4, a: .88 }));
  L.push(mk([[x - 100 * s, y], [x - 100 * s, y + 52 * s]], 26 * s, GOLD, { prof: 'even', nb: 4, a: .88 }));
  L.push(mk(ell(x + 170 * s, y, 96 * s, 96 * s, 36), 3, '#8a6428', { prof: 'even', nb: 0, a: .6 }));
  L.push(mk(ell(x + 170 * s, y, 60 * s, 60 * s, 30), 3, '#8a6428', { prof: 'even', nb: 0, a: .6 }));
  L.push(mk([[x + 76 * s, y - 15 * s], [x - 205 * s, y - 13 * s]], 3, '#8a6428', { prof: 'even', nb: 0, a: .6 }));
  return L;
}
function hourglass(c, x, y) {
  const G = [[x - 80, y - 150], [x + 80, y - 150], [x + 9, y], [x + 80, y + 150], [x - 80, y + 150], [x - 9, y]];
  washPoly(c, G, '#cfe2e4', .5, 3, 1.5);
  washPoly(c, [[x - 56, y - 92], [x + 56, y - 92], [x + 7, y - 8], [x - 7, y - 8]], OCHRE, .85, 3, 1.5);
  washPoly(c, [[x - 76, y + 146], [x + 76, y + 146], [x + 34, y + 102], [x, y + 88], [x - 34, y + 102]], OCHRE, .85, 3, 1.5);
  drawS(c, mk([...G, G[0]], 3.5, '#5d7a80', { prof: 'even', nb: 0, a: .6 }));
  for (const yy of [y - 168, y + 168]) drawS(c, line([[x - 115, yy], [x + 115, yy]], 22, BROWN, .9, 4));
  for (const xx of [x - 98, x + 98]) drawS(c, line([[xx, y - 160], [xx, y + 160]], 9, '#7a5234', .85));
}
function pinPts(x, y, s) { const P = ell(x, y - 70 * s, 62 * s, 62 * s, 30, 0, Math.PI * .78, Math.PI * 2.22); return [...P, [x, y + 40 * s]]; }
function pin(c, x, y, s, col = TEAL) {
  washPoly(c, ell(x, y + 46 * s, 46 * s, 12 * s, 24), '#8a7a66', .25, 2, 1);
  washPoly(c, pinPts(x, y, s), col, .85, 3, 1.5);
  washPoly(c, ell(x, y - 72 * s, 24 * s, 24 * s, 24), '#fbf6ec', .95, 2, .5);
  drawS(c, mk([...pinPts(x, y, s)], 3, mixc(col, '#000000', .4), { prof: 'even', nb: 0, a: .5 }));
}
function briefcase(c, x, y) {
  drawS(c, mk(qctrl(x - 55, y - 88, x - 55, y - 150, x, y - 150, 10).concat(qctrl(x, y - 150, x + 55, y - 150, x + 55, y - 88, 10)), 16, '#5a3b28', { prof: 'even', nb: 3, a: .9 }));
  const R = [[x - 160, y - 90], [x + 160, y - 90], [x + 160, y + 110], [x - 160, y + 110]];
  washPoly(c, R.map(([a, b]) => [a + 8, b + 10]), '#8a7a66', .25, 2, 1);
  washPoly(c, R, '#9a6640', .85, 3, 2);
  washPoly(c, [[x - 160, y - 90], [x + 160, y - 90], [x + 160, y - 20], [x - 160, y - 20]], '#7e5032', .5, 2, 1.5);
  drawS(c, line([[x - 160, y - 18], [x + 160, y - 18]], 6, '#4a3424', .8));
  washPoly(c, [[x - 22, y - 34], [x + 22, y - 34], [x + 22, y - 2], [x - 22, y - 2]], GOLD, .95, 2, .5);
  drawS(c, mk([...R, R[0]], 4, '#4a3424', { prof: 'even', nb: 0, a: .6 }));
}
function calendar(c, x, y) {
  const R = [[x - 100, y - 125], [x + 100, y - 125], [x + 100, y + 130], [x - 100, y + 130]];
  washPoly(c, R.map(([a, b]) => [a + 8, b + 10]), '#8a7a66', .22, 2, 1);
  washPoly(c, R, '#fbf6ec', .97, 3, 1);
  washPoly(c, [[x - 100, y - 125], [x + 100, y - 125], [x + 100, y - 72], [x - 100, y - 72]], TEAL2, .85, 3, 1);
  drawS(c, mk([...R, R[0]], 3.5, BROWN, { prof: 'even', nb: 0, a: .6 }));
  for (const xx of [x - 48, x + 48]) drawS(c, line([[xx, y - 150], [xx, y - 104]], 10, INK2, .85));
}
// the scales: angle th > 0 tips the left pan down; coins = how many coins lie in the left pan
function scales(c, x, y, th, coins, seed) {
  withSeed(seed, () => {
    washPoly(c, [[x - 130, y + 260], [x + 130, y + 260], [x + 60, y + 220], [x - 60, y + 220]], '#7a5234', .85, 3, 1.5);
    drawS(c, line([[x, y + 222], [x, y - 150]], 18, '#8a6428', .9, 3));
    washPoly(c, ell(x, y - 166, 20, 20, 20), GOLD, .9, 2, .5);
    const by = y - 150, L = 290;
    const left = [x - L * Math.cos(th), by + L * Math.sin(th)], right = [x + L * Math.cos(th), by - L * Math.sin(th)];
    drawS(c, line([left, right], 14, '#7a5234', .9, 3));
    for (const [px, py, side] of [[...left, -1], [...right, 1]]) {
      const ry = py + 200;
      for (const d of [-90, 90]) drawS(c, line([[px, py], [px + d, ry]], 3, '#5a3b28', .75));
      const pan = [[px - 105, ry], ...ell(px, ry, 105, 46, 24, 0, 0, Math.PI).reverse(), [px + 105, ry]];
      washPoly(c, pan, GOLD, .88, 3, 1); drawS(c, line([[px - 108, ry], [px + 108, ry]], 7, '#8a6428', .85));
      if (side < 0) for (let k = 0; k < coins; k++) { const cx = px + [-40, 38, 0, -20, 22, 0][k % 6], cy = ry - 12 - (k < 3 ? 0 : k < 5 ? 24 : 48);
        washPoly(c, ell(cx, cy, 36, 13, 20), '#e0b850', .95, 2, .5); drawS(c, mk(ell(cx, cy, 36, 13, 20), 3, '#8a6428', { prof: 'even', nb: 0, a: .7 })); }
    }
  });
}

// ---------- page model ----------
// els: {sp,t0,t1,dir,seed} | {L,t0,t1,sp} | {f(c,t)}; tx: {id,txt,x,y,t0,d,size,font,w,center,col}
function elDraw(c, e, t) {
  if (e.f) return e.f(c, t);
  if (e.L) { const p = seg(t, e.t0, e.t1); if (p <= 0) return; if (p >= 1 && e.sp) c.drawImage(e.sp.cv, e.sp.x0, e.sp.y0); else drawList(c, e.L, p); return; }
  drawRev(c, e.sp, seg(t, e.t0, e.t1), e.dir, e.seed || 0);
}
const strokesEl = (L, t0, t1) => ({ L, t0, t1, sp: sprite(L) });
function newPage(i) { const t = T[i], t1 = T[i + 1] ?? END; return { i, t, els: [], tx: [], cam: tt => [960, 540, 1 + .018 * eio(seg(tt, t, t1))] }; }
function say(pg, id, txt, x, y, t0, o = {}) {
  const font = o.font || AM, size = o.size || 52, w = o.w || 700;
  pg.tx.push({ id, txt, x, y, t0, d: clamp([...txt].length * .035, .5, 1.5), size, font, w, ...o });
}
function heading(pg, txt, t0, y = 160, size = 72) {
  say(pg, 'h' + pg.i, txt, RX, y, t0, { font: AR, size });
  const wd = textW(txt, size), U = withSeed(900 + pg.i, () => mk(qcurve(RX, y + size * .72, RX - wd * .72, y + size * .78, -6, 14), 11, OCHRE, { a: .7, nb: 3 }));
  pg.els.push({ t0: t0 + .7, t1: t0 + 1.4, f: (c, tt) => drawS(c, U, eio(seg(tt, t0 + .7, t0 + 1.4))) });
}
function drawPage(c, pg, t, cam) {
  const [cx, cy, s] = cam || pg.cam(t);
  c.save(); c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-cx, -cy);
  c.drawImage(PAPERIMG, 0, 0, W, H);
  for (const e of pg.els) elDraw(c, e, t);
  for (const x of pg.tx) handAr(c, x.id, x.txt, x.x, x.y, seg(t, x.t0, x.t0 + x.d), x);
  c.restore();
}

// ---------- page 0: title ----------
let BLOOM;
function buildTitle() {
  const pg = newPage(0);
  pg.cam = tt => [960, 540, lerp(1.1, 1, eio(seg(tt, 0, 6)))];
  pg.els.push({ f: (c, tt) => { const b = eo(seg(tt, 1.2, 3.6)); if (b <= 0) return; c.save(); c.translate(960, 460); c.scale(.3 + .7 * b, .3 + .7 * b); c.globalAlpha = Math.min(1, b * 1.6); c.drawImage(BLOOM.cv, BLOOM.x0, BLOOM.y0); c.restore(); } });
  say(pg, 'tag', 'توعية عمالية', 960, 225, .3, { font: AR, size: 50, center: true, a: .75 });
  say(pg, 'title', 'عدم المنافسة', 960, 440, .8, { font: AR, size: 190, center: true, d: 1.6 });
  const wd = textW('عدم المنافسة', 190), U = withSeed(5, () => mk(qcurve(960 + wd / 2, 568, 960 - wd / 2, 574, -10, 20), 16, OCHRE, { a: .75, nb: 4 }));
  pg.els.push({ f: (c, tt) => drawS(c, U, eio(seg(tt, 2.4, 3.2))) });
  say(pg, 'sub', 'المادة (٦٩) من قانون العمل العُماني', 960, 670, 3.5, { size: 62, center: true });
  pg.seal = [960 - wd / 2 - 110, 470];
  pg.els.push({ f: (c, tt) => stamp(c, pg.seal[0], pg.seal[1], 1.5, seg(tt, 4.5, 5.0), '٦٩', 'seal0') });
  return pg;
}

// ---------- page 1: when may it be agreed ----------
function buildWhen() {
  const pg = newPage(1), t = pg.t;
  heading(pg, 'متى يجوز شرط عدم المنافسة؟', t + .9);
  pg.els.push(strokesEl(withSeed(101, () => keyStrokes(420, 360, 1.1)), t + 3.4, t + 4.6));
  say(pg, 'l-key', 'أسرار العمل', 430, 520, t + 5.6, { font: AR, size: 58, center: true });
  const ppl = comp([140, 560, 720, 840], c => { person(c, 300, 820, .78, RUST); person(c, 560, 820, .78, TEAL2); person(c, 430, 800, .9, OCHRE); }, 102);
  pg.els.push({ sp: ppl, t0: t + 6.6, t1: t + 7.5, dir: 'up', seed: 3 });
  say(pg, 'l-ppl', 'عملاء المنشأة', 430, 920, t + 7.7, { font: AR, size: 58, center: true });
  say(pg, 'w1', 'إذا كان عمل العامل يُتيح له:', RX, 330, t + 2.6);
  say(pg, 'w2', '• الاطلاع على أسرار العمل،', RX, 430, t + 4.7);
  say(pg, 'w3', '• أو معرفة عملاء المنشأة،', RX, 520, t + 6.8);
  say(pg, 'w4', 'بما يؤهّله لمنافسة صاحب العمل', RX, 640, t + 8.8);
  return pg;
}

// ---------- page 2: an agreement, valid after the contract ends ----------
function buildAgree() {
  const pg = newPage(2), t = pg.t;
  heading(pg, 'اتفاقٌ بين الطرفين', t + .9);
  pg.els.push({ sp: contractSprite(490, 470, 230, 300, 201), t0: t + 1.3, t1: t + 2.1, dir: 'up', seed: 1 });
  pg.els.push({ sp: comp([80, 380, 320, 720], c => person(c, 190, 700, 1, TEAL2), 202), t0: t + 1.8, t1: t + 2.6, dir: 'up', seed: 2 });
  pg.els.push({ sp: comp([680, 380, 920, 720], c => person(c, 800, 700, 1, OCHRE), 203), t0: t + 2.2, t1: t + 3.0, dir: 'up', seed: 4 });
  const S1 = signature(560, 575, 80, 2), S2 = signature(430, 575, 80, 5);
  pg.els.push({ t0: t + 3.1, t1: t + 3.7, f: (c, tt) => { drawS(c, S1, seg(tt, t + 3.1, t + 3.4)); drawS(c, S2, seg(tt, t + 3.4, t + 3.7)); } });
  say(pg, 'l-w', 'العامل', 190, 760, t + 2.7, { font: AR, size: 54, center: true });
  say(pg, 'l-e', 'صاحب العمل', 800, 760, t + 3.1, { font: AR, size: 54, center: true });
  say(pg, 'a1', 'يتفق العامل وصاحب العمل على أن العامل:', RX, 320, t + 1.0);
  say(pg, 'a2', '• لا ينافس صاحب العمل،', RX, 420, t + 2.3);
  say(pg, 'a3', '• ولا يشترك في عملٍ ينافسه،', RX, 510, t + 4.7);
  say(pg, 'a4', 'وذلك بعد انتهاء العقد', RX, 620, t + 7.0, { col: TEAL });
  // the timeline: time runs right to left
  const TL = withSeed(204, () => [
    mk(qcurve(1790, 935, 1010, 937, 2, 16), 46, OCHRE, { prof: 'even', nb: 5, a: .78 }),
    mk([[995, 890], [995, 980]], 7, INK2, { prof: 'even', nb: 0, a: .85 }),
    mk(qcurve(980, 935, 300, 937, -2, 16), 46, TEAL2, { prof: 'even', nb: 5, a: .78 }),
    mk([[300, 937], [330, 900]], 8, '#2f6f84', { prof: 'even', nb: 0, a: .85 }),
    mk([[300, 937], [330, 974]], 8, '#2f6f84', { prof: 'even', nb: 0, a: .85 })]);
  pg.els.push(strokesEl(TL, t + 6.6, t + 7.8));
  say(pg, 't-a', 'مدة العقد', 1400, 870, t + 7.4, { font: AR, size: 50, center: true });
  say(pg, 't-b', 'فترة عدم المنافسة', 640, 870, t + 8.0, { font: AR, size: 50, center: true, col: '#1f5a62' });
  return pg;
}

// ---------- page 3: what it must name ----------
function buildName() {
  const pg = newPage(3), t = pg.t;
  heading(pg, 'يجب أن يُحدِّد الاتفاق:', t + 1.0);
  pg.els.push({ sp: comp([1340, 300, 1620, 700], c => hourglass(c, 1480, 500), 301), t0: t + 3.3, t1: t + 4.1, dir: 'up', seed: 1 });
  pg.els.push({ f: (c, tt) => { const a = ss(seg(tt, t + 4.1, t + 4.5)); if (a <= 0) return; c.save(); c.setLineDash([6, 10]); c.lineDashOffset = -tt * 60; c.strokeStyle = rgba(OCHRE, .9 * a); c.lineWidth = 4; c.beginPath(); c.moveTo(1480, 495); c.lineTo(1480, 590); c.stroke(); c.restore(); } });
  say(pg, 'n1', 'الزمان', 1480, 760, t + 4.1, { font: AR, size: 66, center: true });
  pg.els.push({ sp: comp([850, 270, 1070, 640], c => pin(c, 960, 560, 1.9), 302), t0: t + 4.3, t1: t + 5.0, dir: 'up', seed: 2 });
  say(pg, 'n2', 'المكان', 960, 760, t + 5.0, { font: AR, size: 66, center: true });
  pg.els.push({ sp: comp([260, 320, 620, 640], c => briefcase(c, 440, 520), 303), t0: t + 5.3, t1: t + 6.0, dir: 'up', seed: 3 });
  say(pg, 'n3', 'نوع العمل', 440, 760, t + 6.0, { font: AR, size: 66, center: true });
  return pg;
}

// ---------- page 4: the limits of place and time ----------
function buildLimits() {
  const pg = newPage(4), t = pg.t;
  heading(pg, 'حدود الشرط', t + .9);
  const blob = ell(1400, 430, 270, 165, 60, .28);
  pg.els.push({ sp: comp([1060, 220, 1760, 640], c => {
    washPoly(c, ell(1400, 440, 340, 200, 50, .3), '#e2d3b2', .35, 2, 3);
    washPoly(c, blob, '#a9c08a', .55, 3, 3); washPoly(c, ell(1390, 440, 160, 90, 40, .3), '#8fae6e', .3, 2, 2);
  }, 401), t0: t + .9, t1: t + 1.8, dir: 'left', seed: 1 });
  pg.els.push({ f: (c, tt) => { const p = seg(tt, t + 1.8, t + 2.5); if (p <= 0) return; const m = Math.max(2, Math.round(blob.length * p));
    c.save(); c.setLineDash([16, 12]); c.strokeStyle = rgba(INK2, .8); c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); blob.slice(0, m).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore(); } });
  pg.els.push({ sp: comp([1340, 320, 1460, 480], c => pin(c, 1400, 430, .9), 402), t0: t + 2.1, t1: t + 2.5, dir: 'up', seed: 2 });
  say(pg, 'p1', 'المكان', 1400, 680, t + 2.2, { font: AR, size: 60, center: true });
  say(pg, 'p2', 'لا يتجاوز النطاق الجغرافي', 1400, 775, t + 2.4, { size: 48, center: true });
  say(pg, 'p3', 'الذي يمارس فيه صاحب العمل نشاطه', 1400, 845, t + 3.9, { size: 48, center: true });
  pg.els.push({ sp: comp([280, 260, 760, 600], c => { calendar(c, 640, 440); calendar(c, 400, 440); }, 403), t0: t + 6.0, t1: t + 6.8, dir: 'left', seed: 3 });
  say(pg, 'c1', '١', 640, 470, t + 6.4, { size: 120, center: true, d: .5 });
  say(pg, 'c2', '٢', 400, 470, t + 6.8, { size: 120, center: true, d: .5 });
  const BAR = withSeed(404, () => mk([[220, 290], [222, 600]], 20, VERM, { prof: 'even', nb: 4, a: .9 }));
  pg.els.push({ t0: t + 8.3, t1: t + 8.7, f: (c, tt) => drawS(c, BAR, eio(seg(tt, t + 8.3, t + 8.7))) });
  say(pg, 'c3', 'حدٌّ أقصى', 220, 250, t + 8.5, { font: AR, size: 44, center: true, col: VERM });
  say(pg, 'q1', 'المدة', 500, 680, t + 7.2, { font: AR, size: 60, center: true });
  say(pg, 'q2', 'لا تزيد على سنتين (٢)', 500, 775, t + 7.6, { size: 48, center: true });
  return pg;
}

// ---------- page 5: when the employer cannot hold to it ----------
function buildVoid() {
  const pg = newPage(5), t = pg.t;
  heading(pg, 'متى لا يحق لصاحب العمل التمسك بالشرط؟', t + .9, 160, 64);
  const sp = contractSprite(420, 610, 260, 330, 501), tear0 = t + 6.9, jag = y => 420 + 18 * Math.sin(y / 17) + 10 * Math.sin(y / 7.3);
  say(pg, 'k0', 'شرط عدم المنافسة', 420, 380, t + 1.8, { font: AR, size: 50, center: true });
  pg.els.push({ t0: t + 1.4, t1: t + 2.2, f: (c, tt) => {
    const p = seg(tt, t + 1.4, t + 2.2); if (p <= 0) return; const q = eio(seg(tt, tear0, tear0 + .7));
    if (q <= 0) return drawRev(c, sp, p, 'up', 5);
    for (const side of [-1, 1]) { c.save(); c.translate(side * 46 * q, 14 * q * (side < 0 ? 1 : .4)); c.translate(420, 780); c.rotate(side * .07 * q); c.translate(-420, -780);
      c.beginPath(); c.moveTo(side < 0 ? 0 : 1000, sp.y0 - 10); for (let y = sp.y0 - 10; y <= sp.y1 + 10; y += 6) c.lineTo(jag(y), y); c.lineTo(side < 0 ? 0 : 1000, sp.y1 + 10); c.closePath(); c.clip();
      c.drawImage(sp.cv, sp.x0, sp.y0); c.restore(); } } });
  pg.badges = [[1765, 420, 1, t + 3.8], [1765, 650, 2, t + 7.8]];
  pg.els.push({ f: (c, tt) => { for (const [x, y, n, t0] of pg.badges) badge(c, x, y, n, seg(tt, t0, t0 + .4)); } });
  say(pg, 'v1', 'إذا أنهى صاحب العمل العقد', 1710, 420, t + 3.9);
  say(pg, 'v2', 'دون أن يقع من العامل ما يبرر ذلك', 1710, 500, t + 4.9);
  say(pg, 'v3', 'إذا وقع من صاحب العمل', 1710, 650, t + 7.9);
  say(pg, 'v4', 'ما يبرر إنهاء العامل للعقد', 1710, 730, t + 9.2);
  return pg;
}

// ---------- page 6: breach, compensation, and the void ----------
function buildBreach() {
  const pg = newPage(6), t = pg.t, tip0 = t + 6.4;
  heading(pg, 'إذا أخلّ العامل بالشرط', t + .9);
  pg.coins = tt => Math.min(6, Math.floor(seg(tt, tip0, tip0 + 1.4) * 6.99));
  pg.th = tt => .03 * Math.sin(tt * 1.6) * (1 - seg(tt, tip0, tip0 + .3)) + .3 * eio(seg(tt, tip0 + .3, tip0 + 1.8)) + .01 * Math.sin(tt * 2.2) * seg(tt, tip0 + 1.8, tip0 + 2.4);
  pg.els.push({ t0: t + 1.0, t1: t + 2.0, f: (c, tt) => { const p = seg(tt, t + 1.0, t + 2.0); if (p <= 0) return;
    c.save(); if (p < 1) revClip(c, { x0: 60, y0: 280, x1: 840, y1: 860 }, p, 'up', 2); scales(c, 450, 560, pg.th(tt), pg.coins(tt), 601); c.restore(); } });
  say(pg, 'b1', 'يحق لصاحب العمل طلب التعويض', RX, 320, t + 2.7);
  say(pg, 'b2', 'دون المبالغة في طلبه', RX, 405, t + 4.7);
  say(pg, 'b3', 'فإن بالغ بقصد إجبار العامل على البقاء لديه', RX, 560, t + 5.8, { col: '#5a2a1c' });
  say(pg, 'b4', 'اعتُبر الاتفاق باطلاً', RX, 650, t + 10.0, { col: '#5a2a1c' });
  pg.voidAt = t + 11.0;
  pg.els.push({ f: (c, tt) => stamp(c, 610, 245, 1.7, seg(tt, pg.voidAt, pg.voidAt + .5), 'باطل', 'void', 74, 54, -.12) });
  return pg;
}

// ---------- page 7: the reference card ----------
function buildCard() {
  const pg = newPage(7), t = pg.t;
  pg.cam = () => [960, 540, 1];
  say(pg, 'e0', 'عدم المنافسة', 960, 150, t + .8, { font: AR, size: 96, center: true });
  say(pg, 'e1', 'المادة (٦٩) من قانون العمل', 960, 285, t + 1.3, { size: 56, center: true });
  say(pg, 'e2', 'الصادر بالمرسوم السلطاني رقم ٥٣/٢٠٢٣', 960, 360, t + 1.8, { size: 46, w: 400, center: true });
  const DV = withSeed(701, () => mk(qcurve(1260, 440, 660, 444, -6, 16), 10, OCHRE, { a: .7, nb: 3 }));
  pg.els.push({ t0: t + 2.2, t1: t + 2.8, f: (c, tt) => drawS(c, DV, eio(seg(tt, t + 2.2, t + 2.8))) });
  say(pg, 'e3', 'للاستفسار أو تقديم شكوى:', 960, 530, t + 2.5, { font: AR, size: 56, center: true });
  say(pg, 'e4', 'الخدمات الإلكترونية لوزارة العمل', 960, 615, t + 3.0, { size: 50, center: true });
  say(pg, 'e5', 'أو دوائر العمل في المحافظات', 960, 690, t + 3.5, { size: 50, center: true });
  say(pg, 'e6', 'هذه المعلومات لأغراض التوعية فقط ولا تُعد استشارة قانونية ملزمة، ويُرجع للنص الرسمي أو الجهة المختصة بالوزارة.', 960, 905, t + 3.5, { size: 38, w: 400, center: true, a: .85, d: 1.5 });
  pg.els.push({ f: (c, tt) => stamp(c, 1530, 300, 1.3, seg(tt, t + 4.6, t + 5.1), '٦٩', 'seal7') });
  return pg;
}

// ---------- the frame ----------
// the maker's mark: a small, quiet "SAMEER" in the bottom-left corner for the whole film
function mark(c, t) {
  const a = .5 * ss(seg(t, .2, 1.0));
  if (a <= 0) return;
  c.save(); c.font = `700 30px ${AM}`; c.direction = 'ltr'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.letterSpacing = '6px';
  c.shadowColor = rgba(TPAPER, .95); c.shadowBlur = 10; c.fillStyle = rgba(INK, a); c.fillText('SAMEER', 60, 1042);
  const w = c.measureText('SAMEER').width; c.restore();
  TXT.push({ id: 'mark', text: 'SAMEER', x0: 60, y0: 1042 - 22, x1: 60 + w, y1: 1042 + 22 });
}
function footer(c, t) {
  if (t < T[1] + 1.0 || t >= T[7]) return;
  const a = ss(seg(t, T[1] + 1.0, T[1] + 1.6)) * (1 - ss(seg(t, T[7] - .8, T[7] - .3)));
  handAr(c, 'footer', 'المادة (٦٩) · قانون العمل العُماني', 1860, 1042, 1, { font: AM, size: 30, w: 400, a: .55 * a });
}
function slideOver(c, t, a, b, t0) {           // the new page slides over from the right
  const p = eio(seg(t, t0, t0 + .9)), off = W * (1 - p);
  drawPage(c, a, t);
  c.save(); const g = c.createLinearGradient(off - 70, 0, off, 0); g.addColorStop(0, 'rgba(70,45,25,0)'); g.addColorStop(1, 'rgba(70,45,25,.28)'); c.fillStyle = g; c.fillRect(off - 70, 0, 70, H); c.restore();
  c.save(); c.translate(off, 0); c.beginPath(); c.rect(0, 0, W, H); c.clip(); drawPage(c, b, t); c.restore();
}
let PAGES;
function render(t) {
  TXT = [];
  const c = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  let i = 0; while (i < T.length - 1 && t >= T[i + 1]) i++;
  const pg = PAGES[i], tr = TR[i];
  if (i > 0 && t < T[i] + .9 && tr === 'wipe') {
    drawPage(c, PAGES[i - 1], t); const p = eio(seg(t, T[i], T[i] + .9)), f = W + 90 - (W + 180) * p, wv = y => 30 * Math.sin(y / 70 + 1) + 14 * Math.sin(y / 23);
    c.save(); c.beginPath(); c.moveTo(W + 200, -20); for (let y = -20; y <= H + 20; y += 10) c.lineTo(f + wv(y), y); c.lineTo(W + 200, H + 20); c.closePath(); c.clip(); drawPage(c, pg, t); c.restore();
  } else if (i > 0 && t < T[i] + .9 && tr === 'turn') slideOver(c, t, PAGES[i - 1], pg, T[i]);
  else {
    drawPage(c, pg, t);
    if (tr === 'mist') { const a = 1 - ss(seg(t, T[i], T[i] + .6)); if (a > 0) { c.globalAlpha = a; c.drawImage(PAPERIMG, 0, 0, W, H); c.globalAlpha = 1; TXT = TXT.filter(x => a < .5); } }
    if (TR[i + 1] === 'mist') {
      const p = eio(seg(t, T[i + 1] - .8, T[i + 1]));
      if (p > 0) { const f = H + 80 - (H + 200) * p; c.save(); c.beginPath(); c.moveTo(-20, H + 40); for (let x = -20; x <= W + 20; x += 10) c.lineTo(x, f + 34 * Math.sin(x / 110 + 2) + 16 * Math.sin(x / 37)); c.lineTo(W + 20, H + 40); c.closePath(); c.clip(); c.drawImage(PAPERIMG, 0, 0, W, H); c.restore();
        TXT = TXT.filter(x => x.y1 < f - 40); }
    }
  }
  footer(c, t);
  mark(c, t);
  render.last = t;
}
window.render = render;
window.TEXTS = t => { if (render.last !== t) render(t); return TXT.map(x => ({ ...x })); };

// ---------- sound events ----------
function buildEvents() {
  const EV = [];
  PAGES.forEach((pg, i) => {
    for (const e of pg.els) { if (e.t0 === undefined || e.t1 - e.t0 < .05) continue;
      const cx = e.sp ? (e.sp.x0 + e.sp.x1) / 2 : 960; EV.push({ t: e.t0, type: 'brush', d: e.t1 - e.t0, pan: clamp((cx - 960) / 1200, -.7, .7), page: i }); }
    for (const x of pg.tx) EV.push({ t: x.t0, type: 'pen', d: x.d, pan: clamp((x.x - 960) / 1400, -.6, .6) });
  });
  EV.push({ t: 1.2, type: 'brush', d: 2.4, pan: 0 }, { t: 4.5, type: 'stamp' });
  for (let i = 1; i < T.length; i++) EV.push({ t: TR[i] === 'mist' ? T[i] - .8 : T[i], type: TR[i], d: .9 });
  EV.push({ t: T[2] + 3.1, type: 'sign', d: .6 });
  EV.push({ t: T[5] + 6.9, type: 'tear', d: .7 });
  const p6 = PAGES[6];
  for (let k = 1; k <= 6; k++) EV.push({ t: T[6] + 6.4 + (k - .5) * 1.4 / 7, type: 'coin', k });
  EV.push({ t: T[6] + 6.7, type: 'creak', d: 1.5 }, { t: p6.voidAt, type: 'stamp', big: 1 }, { t: T[7] + 4.6, type: 'stamp' });
  T.forEach((t, i) => EV.push({ t, type: 'sec', i }));
  VO.forEach((t, i) => EV.push({ t, type: 'vo', i }));
  return EV.sort((a, b) => a.t - b.t);
}

// ---------- init ----------
(async () => {
  PAPERIMG = new Image(); PAPERIMG.src = 'paper.jpg'; await PAPERIMG.decode();
  await Promise.all([document.fonts.load(`700 60px ${AR}`, 'عدم'), document.fonts.load(`700 52px ${AM}`, 'المادة ٦٩'), document.fonts.load(`400 34px ${AM}`, 'هذه ٥٣')]);
  BLOOM = comp([-700, -380, 700, 380], c => {
    const P = []; for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, r = 560 * (.82 + .3 * fbm(i * .21 + 3)); P.push([Math.cos(a) * r * 1.1, Math.sin(a) * r * .55]); }
    washPoly(c, P, '#f0d4a0', .45, 3, 10);
    washPoly(c, P.map(([x, y]) => [x * .55, y * .55 + 10]), '#cfe0dc', .3, 3, 8);
  }, 3);
  PAGES = [buildTitle(), buildWhen(), buildAgree(), buildName(), buildLimits(), buildVoid(), buildBreach(), buildCard()];
  window.EV = buildEvents();
  window.READY = true;
})();
