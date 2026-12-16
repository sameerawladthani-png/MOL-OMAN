# Score, sound effects and narration for the reel «لبوشر.. نصنع الفارق» -> out/mix.wav (48 kHz stereo).
# Narration: offline Piper voice ar_JO-kareem-medium (tts/), sped up x1.06 into voice/NN.wav (see build.sh).
# An uplifting cue in D major, 100 BPM, 4/4 (bar = 2.4 s), I-vi-IV-V, built from CC0 orchestral samples.
# Run with the library's Python: "$LIB/.venv/bin/python" mix.py   (LIB = the Lemo-Opuscar library folder)
import os, sys, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar')
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, bp, lp, hp, noise, t_, thump, click

EV = json.load(open(os.path.join(HERE, 'events.json')))
DUR = EV['dur']; ev = EV['ev']
N = int((DUR + .5) * SR)
S.seed(2040)
rng = np.random.default_rng(2040)
def buf(): return np.zeros((N, 2), np.float32)
BEAT = .6; BAR = 4 * BEAT
T = [e['t'] for e in ev if e['type'] == 'sec']        # 0, 4.8, 12, 21.6, 26.4, 33.6, 40.8, 48
END_MUS = DUR - .3

mus = buf()
def nt(inst, pitch, at, d, vel=.6, pan=0., g=1., **kw):
    if at >= END_MUS: return
    add(mus, S.note(inst, pitch, min(d, END_MUS + 2 - at), vel=vel, **kw), at, g, pan)
def hit(inst, var, at, vel=.7, pan=0., g=1.):
    add(mus, S.hit(inst, var, vel), at, g, pan)

# chords per bar: D, Bm, G, A
CH = [dict(root='D', bass=['D2', 'D3'], tri=['D4', 'F#4', 'A4'], pad=['A3', 'D4', 'F#4']),
      dict(root='Bm', bass=['B1', 'B2'], tri=['B3', 'D4', 'F#4'], pad=['F#3', 'B3', 'D4']),
      dict(root='G', bass=['G1', 'G2'], tri=['G3', 'B3', 'D4'], pad=['G3', 'B3', 'D4']),
      dict(root='A', bass=['A1', 'A2'], tri=['A3', 'C#4', 'E4'], pad=['E3', 'A3', 'C#4'])]
def bar_of(t): return int(round(t / BAR))
def chord_at(b): return CH[b % 4]

def ostinato(t0, t1, vel=.42, inst='violins_spic'):     # eighth notes on the chord tones
    b0, b1 = bar_of(t0), bar_of(t1)
    for b in range(b0, b1):
        c = chord_at(b); pat = [c['tri'][0], c['tri'][2], c['tri'][1], c['tri'][2]] * 2
        for k, p in enumerate(pat):
            nt(inst, p, b * BAR + k * BEAT / 2, .28, vel * (1 if k % 4 == 0 else .78), .28)
def bassline(t0, t1, vel=.5):
    for b in range(bar_of(t0), bar_of(t1)):
        c = chord_at(b)
        for k in range(8): nt('cellos_spic', c['bass'][1], b * BAR + k * BEAT / 2, .3, vel * (1 if k % 2 == 0 else .7), -.15)
        nt('contrabass', c['bass'][0], b * BAR, BAR * .95, vel * .7, -.1, .8)
def pad(t0, t1, vel=.35, inst='violins', g=.6):
    for b in range(bar_of(t0), bar_of(t1)):
        for p in chord_at(b)['pad']: nt(inst, p, b * BAR, BAR + .05, vel, .1, g, attack=.25)
def kick_pattern(t0, t1, vel=.55, snare=True):
    for b in range(bar_of(t0), bar_of(t1)):
        s = b * BAR
        for k in (0, 2): hit('bass_drum', None, s + k * BEAT, vel, 0, 1.0)
        hit('bass_drum', None, s + 2.5 * BEAT, vel * .6, 0, .8)
        if snare:
            for k in (1, 3): hit('claps', 'group', s + k * BEAT, vel * .8, .1, .55); hit('snare', 'on', s + k * BEAT, vel * .6, -.05, .45)
        for k in range(8): hit('hihat', 'closed', s + k * BEAT / 2, vel * (.45 if k % 2 else .3), .3, .35)
MEL = [[('F#4', 0, 1), ('A4', 1, 1), ('D5', 2, 2)], [('C#5', 0, 1), ('B4', 1, 1), ('F#4', 2, 2)],
       [('G4', 0, 1), ('B4', 1, 1), ('D5', 2, 1), ('E5', 3, 1)], [('C#5', 0, 2), ('A4', 2, 2)]]
def melody(t0, t1, inst='horn', vel=.55, g=.8, pan=-.2):
    for b in range(bar_of(t0), bar_of(t1)):
        for p, beat, d in MEL[b % 4]: nt(inst, p, b * BAR + beat * BEAT, d * BEAT * .95, vel, pan, g, attack=.04)
def timp(at, vel=.8, p='D3'): nt('timpani', p, at, 2.5, vel, 0, 1.1)
def crash(at, vel=.6): hit('crash', None, at, vel, .2, .55)

# 0 to 4.8: the hook, a timpani roll into the big hit at 1.9, then the groove starts
for k in range(10): nt('timpani', 'A2', .1 + k * .13, .4, .3 + .05 * k, 0, .8)
HIT0 = next(e['t'] for e in ev if e['type'] == 'hit' and e.get('big'))
timp(HIT0, 1.0); crash(HIT0, .5); hit('bass_drum', None, HIT0, .9, 0, 1.2)
for p in ['D3', 'A3', 'D4', 'F#4']: nt('horn', p, HIT0, .7, .75, -.1, .8)
for p in ['D4', 'A4', 'D5']: nt('trumpet', p, HIT0, .5, .6, .15, .5)
ostinato(2 * BAR, T[1], .38); pad(2 * BAR - BAR, T[1], .3)
# 4.8 to 12: the man, warm strings and harp
pad(T[1], T[2], .38, 'violins', .7); pad(T[1], T[2], .34, 'violas', .5)
for b in range(bar_of(T[1]), bar_of(T[2])):
    c = chord_at(b)
    for k, p in enumerate(c['tri'] + [c['tri'][0][:-1] + str(int(c['tri'][0][-1]) + 1)] + c['tri'][::-1]):
        nt('harp', p, b * BAR + k * BEAT * .55, 1.6, .45, .3, .7)
    nt('contrabass', c['bass'][0], b * BAR, BAR, .45, -.1, .8)
timp(T[1], .7)
# 12 to 21.6: 38 years, the pulse arrives
ostinato(T[2], T[3], .42); bassline(T[2], T[3], .45); pad(T[2], T[3], .3)
for b in range(bar_of(T[2]), bar_of(T[3])): hit('bass_drum', None, b * BAR, .55); hit('bass_drum', None, b * BAR + 2 * BEAT, .45)
HIT38 = next(e['t'] for e in ev if e['type'] == 'hit' and not e.get('big'))
timp(HIT38, .9); crash(HIT38, .5)
for p in ['D4', 'F#4', 'A4', 'D5']: nt('trumpet', p, HIT38, .9, .55, .15, .45)
# 21.6 to 26.4: qualifications, the build
ostinato(T[3], T[4], .46); bassline(T[3], T[4], .5); pad(T[3], T[4], .34)
for k in range(16): hit('snare', 'on', T[4] - BAR + k * BEAT / 4, .2 + .03 * k, -.05, .5)
# 26.4 to 48: the nine goals, full groove with the horn tune
ostinato(T[4], T[7], .48); bassline(T[4], T[7], .55); pad(T[4], T[7], .34); kick_pattern(T[4], T[7], .55)
melody(T[4], T[7], 'horn', .55, .85)
melody(T[6], T[7], 'violins', .5, .45, .25)
for i in (4, 5, 6): timp(T[i], .85); crash(T[i], .45)
# 48 to the end: the close, brass statement and a held D major chord
timp(T[7], .8); crash(T[7], .35)
HIT1 = [e['t'] for e in ev if e['type'] == 'hit' and e.get('big')][1]
ostinato(T[7], T[7] + 2 * BAR, .42); bassline(T[7], T[7] + 2 * BAR, .45); pad(T[7], T[7] + 2 * BAR, .3)   # under the closing line: strings only, the brass waits for the final chord
timp(HIT1, 1.0); crash(HIT1, .75); hit('bass_drum', None, HIT1, .9, 0, 1.1)
FIN = T[7] + 2 * BAR
for p in ['D2', 'D3']: nt('contrabass' if p == 'D2' else 'cellos', p, FIN, DUR - FIN - .2, .55, -.1, .9, attack=.05)
for p in ['A3', 'D4', 'F#4', 'A4']: nt('violins' if p > 'B3' else 'violas', p, FIN, DUR - FIN - .2, .5, .1, .6, attack=.05)
for p in ['D4', 'F#4', 'A4']: nt('horn', p, FIN, DUR - FIN - .4, .55, -.1, .7, attack=.05)
timp(FIN, .9); crash(FIN, .6)
for k, p in enumerate(['D6', 'A6', 'F#6', 'D7']): nt('glockenspiel', p, FIN + .3 + k * .3, 1.5, .4, .3, .5)
mus = S.room(mus, size=.45, mix=.18)[:N]
tt = t_(N / SR)[:N]; fade = np.clip((DUR - .1 - tt) / 1.6, 0, 1)[:, None]; mus *= fade
lift = 1 + (10 ** (3.5 / 20) - 1) * np.clip((tt - T[1] + .3) / .6, 0, 1) * np.clip((T[4] - tt) / .4, 0, 1)   # middle sections a little louder
mus *= lift[:, None].astype(np.float32)

# ---------------- effects ----------------
fol = buf()
def whoosh(d):
    tt = t_(d); f = 400 + 3600 * np.sin(np.pi * tt / d) ** 2
    x = noise(d); y = np.zeros_like(x); lo = bp(x, 300, 1200); hi = bp(x, 1500, 7000)
    m = np.sin(np.pi * tt / d) ** 2; return ((lo * (1 - m) + hi * m) * np.sin(np.pi * tt / d) ** 1.5).astype(np.float32)
def brush(d, v=1.0):
    d = min(max(d, .25), 1.0); tt = t_(d); x = bp(noise(d), 1800, 6500) * (.6 + .4 * np.sin(2 * np.pi * 13 * tt))
    return (x * np.sin(np.pi * np.minimum(1, tt / d)) ** .8 * v).astype(np.float32)
def tick(k):
    d = .05; tt = t_(d); f = 2400 + 25 * k
    return ((np.sin(2 * np.pi * f * tt) * .7 + bp(noise(d), 3000, 9000) * .3) * np.exp(-tt / .008)).astype(np.float32)
POP = ['A5', 'D6', 'F#6']
for e in ev:
    ty, t = e['type'], e['t']
    if ty == 'sweep': add(fol, whoosh(e['d']), t, .22, 0)
    elif ty == 'brush': add(fol, brush(e['d'], .8), t, .05, 0)
    elif ty == 'tick': add(fol, tick(e['k']), t, .05, .1)
    elif ty == 'pop': add(fol, S.note('glockenspiel', POP[e['k'] % 3], .8, vel=.45), t, .35, .25)
    elif ty == 'hit': add(fol, thump(.9, 70), t, .35, 0)

# ---------------- narration ----------------
vo = np.zeros(N, np.float32); act = np.zeros(N, np.float32); act2 = np.zeros(N, np.float32)   # act2: the slogan lines, ducked deeper
for e in ev:
    if e['type'] != 'vo': continue
    x, sr = sf.read(os.path.join(HERE, 'voice', f"{e['i']:02d}.wav"), dtype='float32')
    assert sr == SR, sr
    if x.ndim > 1: x = x.mean(1)
    x = hp(x, 80); s0 = int(e['t'] * SR); n = min(len(x), N - s0)
    vo[s0:s0 + n] += x[:n]; act[s0:s0 + n] = 1
    if e['i'] in (0, 7): act2[s0:s0 + n] = 1

# ---------------- mix ----------------
rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2) + 1e-12)
vo *= .2 / rms(vo)
k = int(.3 * SR); duck = np.convolve(act, np.ones(k) / k, 'same')
duck_m = 1 - duck * (1 - 10 ** (-9 / 20)); duck_f = 1 - duck * (1 - 10 ** (-6 / 20))
duck2 = np.convolve(act2, np.ones(k) / k, 'same'); duck_m *= 1 - duck2 * (1 - 10 ** (-10 / 20)); duck_f *= 1 - duck2 * (1 - 10 ** (-10 / 20))
out = mus * (.2 / rms(mus.mean(1)) * 10 ** (-10 / 20)) * duck_m[:, None] + fol * duck_f[:, None]
out += vo[:, None]
for ch in range(2): out[:, ch] = limit(out[:, ch], .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), out[:int(DUR * SR)], SR)
sf.write(os.path.join(HERE, 'out', 'voice_only.wav'), vo[:int(DUR * SR)], SR)
print('mix', round(DUR, 2), 's')
