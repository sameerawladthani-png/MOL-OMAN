# Score, foley, ambience and voice for «عُمان · لوحة لا تجفّ» → out/mix.wav (48 kHz stereo)
# Run with the library's Python: "$LIB/.venv/bin/python" mix.py   (LIB = the Lemo-Opuscar library folder)
import os, sys, json, wave
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar')
sys.path.insert(0, LIB)
from core.audio import sampler as S, pluck as P
from core.audio.sfx import SR, add, limit, compress, bp, lp, hp, noise, env_exp, t_, thump, click, whoosh

EV = json.load(open(os.path.join(HERE, 'events.json')))
DUR = EV['dur']; ev = EV['ev']
N = int((DUR + .5) * SR)
rng = np.random.default_rng(11)
def buf(): return np.zeros((N, 2), np.float32)
BEAT = 60 / 72; BAR = 3 * BEAT                         # 72 BPM, 3/4 → bar = 2.5 s
T = [e['t'] for e in ev if e['type'] == 'sec']        # 0, 5, 10, 15, 20, 25

# ---------------- music ----------------
mus = buf()
def oud(pitch, at, d=1.2, vel=.7, pan=-.15, g=1.0, **kw):
    add(mus, P.pluck('nylon_guitar', pitch, d, vel=vel, t60=1.6, bright=.45, **kw), at, g, pan)
def flute(pitch, at, d, vel=.55, pan=.25, g=.8):
    add(mus, S.note('flute', pitch, d, vel=vel, attack=.12), at, g, pan)
def drum(var, at, vel=.6, pan=.05, g=.8):
    add(mus, S.hit('frame_drum', var, vel), at, g, pan)
def drone(at, d, g=.06):
    tt = t_(d); x = np.zeros_like(tt)
    for f, a in [(73.42, 1), (110.0, .6), (146.83, .35), (220.0, .18)]:      # D2, A2, D3, A3
        x += a * np.sin(2 * np.pi * f * tt + .3 * np.sin(2 * np.pi * .13 * tt))
    e = np.minimum(1, tt / 1.5) * np.minimum(1, (d - tt) / 1.5); add(mus, (x * e).astype(np.float32), at, g, 0)

MOTIF = [(0, 'A3', .7), (BEAT, 'G3', .35), (1.5 * BEAT, 'F#3', .35), (2 * BEAT, 'Eb3', .7), (3 * BEAT, 'D3', 1.8)]
def motif(at, vel=.62):
    for dt, p, d in MOTIF: oud(p, at + dt, d + .6, vel, bend=[(0, 0)] if p != 'Eb3' else [(0, 0), (.25, -.15), (.5, 0)])
ARP = ['D3', 'A3', 'D4', 'A3', 'F#3', 'A3']
def arp(t0, bars, vel=.45, alt=False):
    for b in range(bars):
        for k, p in enumerate(ARP if not (alt and b % 2) else ['G3', 'D4', 'G4', 'D4', 'Bb3', 'D4']):
            oud(p, t0 + b * BAR + k * BEAT / 2, .9, vel * (1.0 if k == 0 else .8), pan=-.25)
def drums(t0, bars, vel=.55):
    for b in range(bars):
        s = t0 + b * BAR
        drum('large', s, vel); drum('small', s + 1.5 * BEAT, vel * .55, .2); drum('small', s + 2 * BEAT, vel * .7, .2)

drone(0, T[3] + .9, .05)                               # title → oasis
motif(.35, .55)                                        # title: the opening phrase
arp(T[1], 2, .42); drums(T[1], 2, .45)                 # mountains
arp(T[2], 2, .45, alt=True); drums(T[2], 2, .55)       # oasis
for dt, p, d in [(BAR, 'A4', .8), (BAR + BEAT, 'Bb4', .5), (BAR + 1.6 * BEAT, 'A4', .5), (BAR + 2.2 * BEAT, 'G4', .6), (2 * BAR - .2, 'F#4', 1.1)]:
    flute(p, T[2] + dt, d, .4, .35, .55)               # the flute answers, softly under the voice
flute('D5', T[3] + 1.7, 3.0, .45, .1, .7)              # sands: one held note after the silence
drone(T[3] + 1.6, 4.0, .035)
drone(T[4], T[5] + .6 - T[4], .05)                     # sea: full, gentle
arp(T[4], 2, .48); drums(T[4], 2, .5)
for dt, p, d in [(.4, 'F#5', .7), (.4 + BEAT, 'G5', .5), (.4 + 1.6 * BEAT, 'A5', 1.0), (BAR + .2, 'G5', .6), (BAR + BEAT, 'F#5', .5), (BAR + 1.6 * BEAT, 'Eb5', .6), (BAR + 2.3 * BEAT, 'D5', 1.2)]:
    flute(p, T[4] + dt, d, .5)
motif(T[5] + BAR, .6)                                  # ending: the opening phrase once more, resolving on D
oud('D2', T[5] + BAR + 3 * BEAT, 4.5, .5, pan=0)
drone(T[5] + 2.0, DUR - T[5] - 1.6, .04)
# brush lifted: the music stops before the sands and before the last line
def gate(x, a, b, f=.15):
    i0, i1 = int(a * SR), int(b * SR); g = np.ones(len(x), np.float32)
    g[i0:i1] = 0; k = int(f * SR); g[max(0, i0 - k):i0] = np.linspace(1, 0, min(k, i0)); x *= g[:, None]
gate(mus, T[3] + .9, T[3] + 1.65, .3)
gate(mus, T[5] + .7, T[5] + 1.3, .35)
mus = S.room(mus, size=.5, mix=.2)[:N]

# ---------------- ambience ----------------
amb = buf()
def bed(at, d, lo, hi, g, swell=0, pan=0):
    x = bp(noise(d), lo, hi); tt = t_(d)
    if swell: x *= .55 + .45 * np.sin(2 * np.pi * swell * tt) ** 2
    e = np.minimum(1, tt / .8) * np.minimum(1, (d - tt) / .8); add(amb, (x * e).astype(np.float32), at, g, pan)
bed(0, T[1] + .5, 80, 400, .012)                                   # quiet room, paper
bed(T[1], T[2] - T[1] + .9, 200, 1400, .03, .11)                   # mountain wind
def trickle(at, d, g=.05):
    x = np.zeros(int(d * SR), np.float32)
    for k in range(int(d * 26)):
        f, s = rng.uniform(900, 2600), int(rng.uniform(0, d - .05) * SR); dd = rng.uniform(.012, .04); tt = t_(dd)
        b = np.sin(2 * np.pi * (f + 2200 * tt) * tt) * np.exp(-tt / (dd / 3)); x[s:s + len(b)] += b[:len(x) - s] * rng.uniform(.3, 1)
    x += bp(noise(d), 1500, 5000) * .15; e = np.minimum(1, t_(d) / .4) * np.minimum(1, (d - t_(d)) / .5)
    add(amb, x * e, at, g, -.1)
trickle(T[1] + 4.0, T[2] - T[1] - 3.1)
bed(T[2], T[3] - T[2] + .9, 300, 1800, .015, .2)                   # oasis breeze
def bird(at, g=.05, pan=.3):
    for k in range(rng.integers(2, 5)):
        d = rng.uniform(.06, .13); tt = t_(d); f0 = rng.uniform(2800, 4200)
        x = np.sin(2 * np.pi * (f0 + rng.uniform(-900, 900) * tt / d) * tt) * np.sin(np.pi * tt / d) ** 2
        add(amb, x.astype(np.float32), at + k * rng.uniform(.1, .17), g, pan)
for at, pn in [(T[2] + 1.0, .4), (T[2] + 2.6, -.3), (T[2] + 3.9, .5), (T[2] + 4.6, -.2)]: bird(at, .045, pn)
bed(T[3] - .4, T[4] - T[3] + .6, 500, 4000, .035, .17)             # sands wind, J-cut under the page turn
bed(T[3] + 1.6, T[4] - T[3] - 1.6, 3000, 9000, .006)               # sand hiss
def waves(at, d, g):
    tt = t_(d); x = lp(noise(d), 900) * (.35 + .65 * np.sin(2 * np.pi * .13 * tt + 1) ** 4) + hp(noise(d), 3000) * .08 * np.sin(2 * np.pi * .13 * tt + 1.2) ** 6
    e = np.minimum(1, tt / 1.2) * np.minimum(1, (d - tt) / 2.5); add(amb, (x * e).astype(np.float32), at, g, 0)
waves(T[4] - .5, DUR - T[4] - .5, .05)                             # sea, running under the pull-back (L-cut)

# ---------------- foley from the page's events ----------------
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
for e in ev:
    ty, t = e['type'], e['t']
    if ty == 'brush': add(fol, brush(e['d'], .9), t, .09, e.get('pan', 0) * .6)
    elif ty == 'pen': add(fol, pen(e['d']), t, .08, .1)
    elif ty == 'stamp': add(fol, thump(.8, 90), t, .35); add(fol, click(.6, .4), t, .05)
    elif ty in ('turn',): add(fol, page_turn(), t, .22, .3)
    elif ty == 'wipe': add(fol, brush(.9, 1.2), t, .12, .4)
    elif ty == 'burst': add(fol, brush(1.0, 1.4), t, .13, 0)
    elif ty == 'mist': add(fol, (lp(noise(.9), 1500) * np.sin(np.pi * t_(.9) / .9)).astype(np.float32), t, .08)
    elif ty == 'lift': add(fol, click(1.6, .5), t, .05)
    elif ty == 'gull':
        d = .5; tt = t_(d); f = 1800 - 900 * tt / d; x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .3 + np.sin(2 * np.pi * np.cumsum(f) / SR)
        add(fol, (bp(x, 900, 3500) * np.sin(np.pi * tt / d) ** 2).astype(np.float32), t, .05, -.4)

# ---------------- voice ----------------
vo = np.zeros(N, np.float32)
for e in ev:
    if e['type'] != 'vo': continue
    w = wave.open(os.path.join(HERE, 'voice', f"{e['i']:02d}.wav")); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    x = resample_poly(x, 320, 147)                      # 22050 → 48000
    x = hp(x, 75)
    s = int(e['t'] * SR); vo[s:s + len(x)] += x[:N - s]
vo = compress(vo, thr=.16, ratio=2.2, att=.006, rel=.12); vo = limit(vo, .6)
# a short soft room on the voice
ir = (np.random.default_rng(3).standard_normal(int(.25 * SR)) * np.exp(-t_(.25) / .035)).astype(np.float32) * .008
vo = vo + np.convolve(vo, ir)[:N]

# ---------------- mix ----------------
rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2) + 1e-12)
vo *= .2 / rms(vo)
mus_l = mus * (.2 / rms(mus.mean(1))) * 10 ** (-12 / 20)          # music ~12 dB under the voice before ducking
act = np.zeros(N, np.float32)
for e in ev:
    if e['type'] == 'vo': w = wave.open(os.path.join(HERE, 'voice', f"{e['i']:02d}.wav")); d = w.getnframes() / w.getframerate(); act[int(e['t'] * SR):int((e['t'] + d) * SR)] = 1
k = int(.25 * SR); duck = np.convolve(act, np.ones(k) / k, 'same'); duck_fx = 1 - duck * (1 - 10 ** (-9 / 20)); duck = 1 - duck * (1 - 10 ** (-7 / 20))
out = mus_l * duck[:, None] + (amb + fol) * duck_fx[:, None]
out[:, 0] += vo * .7071 * 1.414 * .7071; out[:, 1] += vo * .7071 * 1.414 * .7071
for ch in range(2): out[:, ch] = limit(out[:, ch], .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'voice_only.wav'), np.stack([vo, vo], 1)[:int(DUR * SR)] * .7, SR)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), out[:int(DUR * SR)], SR)
print('mix', round(DUR, 2), 's · voice rms', round(float(rms(vo)), 3), '· music rms', round(float(rms(mus_l.mean(1))), 3))
