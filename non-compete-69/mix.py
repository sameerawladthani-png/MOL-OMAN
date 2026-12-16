# Score, foley, ambience and narration for «عدم المنافسة · المادة (٦٩)» → out/mix.wav (48 kHz stereo).
# Narration: ElevenLabs (voice/NN.mp3), sped up ×1.08 into voice/NN.wav (see build.sh).
# Run with the library's Python: "$LIB/.venv/bin/python" mix.py   (LIB = the Lemo-Opuscar library folder)
import os, sys, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar')
sys.path.insert(0, LIB)
from core.audio import sampler as S, pluck as P
from core.audio.sfx import SR, add, limit, bp, lp, hp, noise, t_, thump, click

EV = json.load(open(os.path.join(HERE, 'events.json')))
DUR = EV['dur']; ev = EV['ev']
N = int((DUR + .5) * SR)
rng = np.random.default_rng(69)
def buf(): return np.zeros((N, 2), np.float32)
BEAT = 60 / 72; BAR = 3 * BEAT                         # 72 BPM, 3/4 → bar = 2.5 s
T = [e['t'] for e in ev if e['type'] == 'sec']        # 0, 7.5, 17.5, 27.5, 37.5, 47.5, 57.5, 67.5

# ---------------- music ----------------
mus = buf()
def oud(pitch, at, d=1.2, vel=.7, pan=-.15, g=1.0, **kw):
    add(mus, P.pluck('nylon_guitar', pitch, d, vel=vel, t60=1.6, bright=.42, **kw), at, g, pan)
def flute(pitch, at, d, vel=.5, pan=.25, g=.7):
    add(mus, S.note('flute', pitch, d, vel=vel, attack=.14), at, g, pan)
def drum(var, at, vel=.6, pan=.05, g=.7):
    add(mus, S.hit('frame_drum', var, vel), at, g, pan)
def drone(at, d, g=.05):
    tt = t_(d); x = np.zeros_like(tt)
    for f, a in [(73.42, 1), (110.0, .6), (146.83, .35), (220.0, .18)]:
        x += a * np.sin(2 * np.pi * f * tt + .3 * np.sin(2 * np.pi * .13 * tt))
    e = np.minimum(1, tt / 1.5) * np.minimum(1, (d - tt) / 1.5); add(mus, (x * e).astype(np.float32), at, g, 0)
MOTIF = [(0, 'A3', .7), (BEAT, 'G3', .35), (1.5 * BEAT, 'F#3', .35), (2 * BEAT, 'Eb3', .7), (3 * BEAT, 'D3', 1.8)]
def motif(at, vel=.55):
    for dt, p, d in MOTIF: oud(p, at + dt, d + .6, vel, bend=[(0, 0)] if p != 'Eb3' else [(0, 0), (.25, -.15), (.5, 0)])
ARPS = [['D3', 'A3', 'D4', 'A3', 'F#3', 'A3'], ['G3', 'D4', 'G4', 'D4', 'Bb3', 'D4'], ['C3', 'G3', 'C4', 'G3', 'Eb3', 'G3'], ['D3', 'A3', 'D4', 'A3', 'F#3', 'A3']]
def arp(t0, bars, vel=.34, k0=0):
    for b in range(bars):
        for k, p in enumerate(ARPS[(b + k0) % 4]):
            oud(p, t0 + b * BAR + k * BEAT / 2, .9, vel * (1.0 if k == 0 else .75), pan=-.25)
def drums(t0, bars, vel=.4):
    for b in range(bars):
        s = t0 + b * BAR; drum('large', s, vel); drum('small', s + 2 * BEAT, vel * .55, .2)

drone(0, T[1] + 1, .045); motif(.4, .5)                     # title
for i in range(1, 5):                                       # pages 1 to 4: soft arpeggio, drum on the first bar of each page
    bars = round((T[i + 1] - T[i]) / BAR); arp(T[i], bars, .32, i); drums(T[i], 1, .38)
for dt, p, d in [(BAR, 'A4', .9), (BAR + BEAT, 'Bb4', .5), (BAR + 1.6 * BEAT, 'A4', .5), (BAR + 2.2 * BEAT, 'G4', .6), (2 * BAR - .2, 'F#4', 1.4)]:
    flute(p, T[2] + dt, d, .38, .35, .5)                    # the flute answers on the agreement page
flute('D5', T[4] + 1.2, 3.2, .4, .1, .5)                    # limits: one held note
drone(T[5], T[6] - T[5] + .5, .05)                          # page 5: sparse, then the tear lands on a low D
TEAR = next(e['t'] for e in ev if e['type'] == 'tear'); VOID = next(e['t'] for e in ev if e['type'] == 'stamp' and e.get('big'))
for k in range(4): oud(['D3', 'A3', 'F#3', 'A3'][k], T[5] + k * BAR, 1.6, .38)
oud('D2', TEAR, 4.0, .55, pan=0)
arp(T[6], 2, .34, 1); drums(T[6], 1, .4)                    # page 6: arpeggio, then silence before «باطل»
arp(T[6] + 2 * BAR, 1, .3, 3)
drum('large', VOID, .75, 0, .9); oud('D2', VOID, 3.5, .5, pan=0)
drone(T[7] - .5, DUR - T[7] + .5, .04); motif(T[7] + BAR, .52); flute('D5', T[7] + 2 * BAR + .4, 4.0, .35, .1, .45)
oud('D2', T[7] + 2 * BAR, 6.0, .42, pan=0)
def gate(x, a, b, f=.15):
    i0, i1 = int(a * SR), int(b * SR); g = np.ones(len(x), np.float32)
    g[i0:i1] = 0; k = int(f * SR); g[max(0, i0 - k):i0] = np.linspace(1, 0, min(k, i0)); x *= g[:, None]
gate(mus, VOID - .75, VOID - .02, .3)                      # 0.7 s of silence before the stamp
mus = S.room(mus, size=.5, mix=.22)[:N]

# ---------------- ambience: a quiet room ----------------
amb = buf()
tt = t_(DUR); amb_x = bp(noise(DUR), 80, 500) * (.8 + .2 * np.sin(2 * np.pi * .07 * tt))
e = np.minimum(1, tt / 1.0) * np.minimum(1, (DUR - tt) / 1.5); add(amb, (amb_x * e).astype(np.float32), 0, .014, 0)

# ---------------- foley ----------------
fol = buf()
def brush(d, v=1.0):
    d = min(max(d, .25), 1.3); tt = t_(d); x = bp(noise(d), 1800, 6500) * (.6 + .4 * np.sin(2 * np.pi * 13 * tt)) + bp(noise(d), 400, 1200) * .3
    e = np.sin(np.pi * np.minimum(1, tt / d)) ** .8; return (x * e * v).astype(np.float32)
def pen(d):
    tt = t_(d); m = (rng.random(len(tt)) < .004).astype(np.float32); m = np.convolve(m, np.ones(200) / 20, 'same')
    x = bp(noise(d), 3000, 8000) * (.25 + np.clip(m, 0, 1.2)) * np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .1); return x.astype(np.float32)
def page_turn():
    d = .7; tt = t_(d); x = bp(noise(d), 600, 5000) * np.sin(np.pi * tt / d) ** 1.5 + bp(noise(d), 2500, 9000) * (rng.random(len(tt)) < .01) * 2
    return x.astype(np.float32)
def tear(d=.7):
    tt = t_(d); crack = (rng.random(len(tt)) < .03).astype(np.float32) * rng.uniform(.3, 1, len(tt))
    x = bp(noise(d), 1200, 7000) * (.3 + np.convolve(crack, np.ones(60) / 6, 'same')) * np.minimum(1, tt / .03) * (1 - tt / d) ** .6
    return x.astype(np.float32)
def coin(k):
    d = .35; tt = t_(d); x = np.zeros_like(tt)
    for f, a in [(2600 + 90 * k, 1), (4100 + 130 * k, .6), (6900, .3)]: x += a * np.sin(2 * np.pi * f * tt)
    return (x * np.exp(-tt / .07) + bp(noise(d), 3000, 9000) * np.exp(-tt / .01) * .6).astype(np.float32)
def creak(d):
    tt = t_(d); f = 140 + 30 * np.sin(2 * np.pi * .7 * tt); ph = 2 * np.pi * np.cumsum(f) / SR
    x = bp(np.sign(np.sin(ph)) * .5 + noise(d) * .2, 400, 2500) * np.sin(np.pi * tt / d) ** 2; return x.astype(np.float32)
for e in ev:
    ty, t = e['type'], e['t']
    if ty == 'brush': add(fol, brush(e['d'], .9), t, .09, e.get('pan', 0) * .6)
    elif ty == 'pen': add(fol, pen(min(e['d'], 1.5)), t, .07, e.get('pan', 0) * .5)
    elif ty == 'sign': add(fol, pen(e['d']), t, .1, -.3)
    elif ty == 'stamp': add(fol, thump(.9 if e.get('big') else .8, 85), t, .4 if e.get('big') else .32); add(fol, click(.6, .4), t, .05)
    elif ty == 'turn': add(fol, page_turn(), t, .22, .3)
    elif ty == 'wipe': add(fol, brush(.9, 1.2), t, .12, .4)
    elif ty == 'mist': add(fol, (lp(noise(.9), 1500) * np.sin(np.pi * t_(.9) / .9)).astype(np.float32), t, .08)
    elif ty == 'tear': add(fol, tear(e['d']), t, .3, -.3)
    elif ty == 'coin': add(fol, coin(e['k']), t, .07, -.35)
    elif ty == 'creak': add(fol, creak(e['d']), t, .03, -.2)

# ---------------- narration ----------------
vo = np.zeros(N, np.float32); act = np.zeros(N, np.float32)
for e in ev:
    if e['type'] != 'vo': continue
    x, sr = sf.read(os.path.join(HERE, 'voice', f"{e['i']:02d}.wav"), dtype='float32')
    assert sr == SR, sr
    if x.ndim > 1: x = x.mean(1)
    x = hp(x, 70); s0 = int(e['t'] * SR); n = min(len(x), N - s0)
    vo[s0:s0 + n] += x[:n]; act[s0:s0 + n] = 1

# ---------------- mix ----------------
rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2) + 1e-12)
vo *= .2 / rms(vo)
k = int(.3 * SR); duck = np.convolve(act, np.ones(k) / k, 'same')
duck_m = 1 - duck * (1 - 10 ** (-8 / 20)); duck_f = 1 - duck * (1 - 10 ** (-6 / 20))
out = mus * (.2 / rms(mus.mean(1)) * 10 ** (-12 / 20)) * duck_m[:, None] + (amb + fol) * duck_f[:, None]
out += vo[:, None]
for ch in range(2): out[:, ch] = limit(out[:, ch], .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), out[:int(DUR * SR)], SR)
sf.write(os.path.join(HERE, 'out', 'voice_only.wav'), vo[:int(DUR * SR)], SR)
print('mix', round(DUR, 2), 's · voice rms', round(float(rms(vo)), 3))
