---
name: labour-awareness-film
description: Make or update a short Arabic awareness film about an article of the Omani Labour Law (or any MOL topic) in the painted watercolor style, with clear drawings, clear on-screen Arabic text, the SAMEER mark, and optional Arabic narration from ElevenLabs. Use when Sameer asks for a new awareness film (فيلم توعوي، توعية عن المادة …), to add or change narration (اضف صوت، ElevenLabs), to update an existing film (non-compete-69, oman-watercolor), or to re-render one.
---

# Labour-law awareness film (the Article 69 method)

The reference film is `non-compete-69/` («عدم المنافسة · المادة (٦٩)», 95 s, 1920x1080, 60 fps).
Copy that folder to start a new film; it holds every piece of the method. Read its
`main.js`, `mix.py`, `build.sh`, `TREATMENT.md`, `CREDITS` and `voice/lines.txt` before changing anything.

## 0. Before anything
- Legal content: use the `oman-labour-law` skill. Official text only (qanoon.om, mol.gov.om, mjla.gov.om).
  Article number in parentheses, e.g. «المادة (٦٩)». Never a number that is not confirmed.
- End card always carries the disclaimer: «هذه المعلومات لأغراض التوعية فقط ولا تُعد استشارة قانونية ملزمة، ويُرجع للنص الرسمي أو الجهة المختصة بالوزارة.»
  and the referral to the Ministry (e-services or the labour directorates in the governorates).
- Paid step = ask first. ElevenLabs free plan has 10,000 credits a month; check
  `account_get_usage` and tell Sameer the estimate (about 1 credit per character) before generating.

## 1. Tools (Lemo-Opuscar library)
- Library at `LIB=/root/lemo-opuscar` (install from github.com/lemomo-ai/lemo-opuscar if missing,
  following its official guide). Style: Watercolor Brush. Page contract: `window.render(t)`, `DUR`, `READY`, `EV`, `TEXTS(t)`.
- `engine.js` (watercolor engine), `paper.py` (paper texture), fonts (Amiri and the hand fonts in `fonts/`).
- Commands, run from `$LIB`:
  - `node core/render/events.mjs <proj>` (writes events.json)
  - `node core/render/readcheck.mjs <proj>` (every text must stay on screen long enough to read)
  - `node core/render/still.mjs <proj> 6 18 30 …` (style frames in `<proj>/stills/`; look at them)
  - `node core/render/video.mjs <proj> --fps 60 --workers 3 --out <proj>/out/video.mp4` (about 7 min for 95 s; run in background)
  - `sh core/render/mux.sh video.mp4 mix.wav final.mp4 60 1` (two-pass loudnorm to -14 LUFS)
- Or simply `sh <proj>/build.sh` for the whole chain.

## 2. Film structure (main.js)
- Pages: `T = [...]` page starts, `END`, `TR` transitions (wipe, turn, mist). One page per rule of the article.
  Title page, then the condition, the agreement, the three limits (time, place, kind of work), the 2-year cap,
  when the employer loses the clause, compensation and «باطل» stamp, end card.
- Each page: a big clear pictogram drawn in, then short Arabic lines via `say(pg, id, text, x, y, t, {...})`.
  Short sentences, large type, high contrast. Numbers in Arabic-Indic digits.
- Always present: the footer «المادة (NN) · قانون العمل العُماني» bottom-right and the
  maker's mark `mark(c,t)`: «SAMEER», Amiri 30 px, bottom-left at (60,1042), alpha about .5, the whole film.
  Sameer wants only the video mark, no Git tag. Drop the mark when he asks (he removed it from bushar-reel).

## 3. Narration with ElevenLabs
- Script: one line per page in `voice/lines.txt` (`NN  text`), fully voweled (تشكيل) where a word could be misread,
  wording close to the law text. Keep the on-screen text and the spoken text consistent.
- Connector: `Elevenlabs_MCP` (the direct API host is blocked here).
  1. `creative_create_flow` once, reuse its flow_id for every line.
  2. `creative_generate_speech`: model `eleven_v4`, voice "Muafaq - Calm Saudi Teacher"
     (voice_id `jf2onDfbTNQCBhHG81Ks`, confirm with `creative_list_voices`), generations_count 1, one call per line.
     Never call again to "retry": it charges again. On a concurrency limit, wait and poll.
  3. Poll `creative_get_flow_run_status`; download each take with curl from its `fallback_download_url`
     (storage.googleapis.com, link valid 2 h) to `voice/NN.mp3`.
- Speed: `ffmpeg -i NN.mp3 -af atempo=1.08 -ar 48000 -ac 1 NN.wav` (build.sh does this).
- Timing: `VO = [...]` start times in main.js; `buildEvents` pushes `{type:'vo', i}`.
  Retime the page lengths and the text and drawing times to follow the spoken words
  (a page must be longer than its line; leave about 1 s of air). Rerun events.mjs and readcheck.
- Mix (mix.py): voice normalized to rms .2, high-pass 70 Hz, music ducked -8 dB and ambience/foley -6 dB
  under the voice with .3 s smoothing; writes `out/mix.wav` and `out/voice_only.wav`.

## 3b. Free offline voice: Kareem (no credits)
- Piper `ar_JO-kareem-medium` at `/root/tts/vits-piper-ar_JO-kareem-medium`; tools in `bushar-reel/tts/`
  (`lines.py` fully voweled with pausal sukun, `best.py DIR OUT 0.95 [indexes]` keeps the take Whisper hears best).
  Speed x1.06 and trim leading silence (see bushar-reel/build.sh). Use it when ElevenLabs is not suitable,
  e.g. election or political campaign content (ElevenLabs restricts that use), or when Sameer asks for Kareem.
- A short phrase alone can come out weak («نصنع» heard as «نسمع»): take it from inside a longer, clean take instead.
- Keep big hits, crashes and whooshes off the words; duck the music deeper under key lines; check voice_only too,
  since Whisper can flip ن/م over music even at +17 dB voice-to-music.

## 4. Checks (I cannot listen, so check by machine)
- Each take: `python3 .claude/skills/labour-awareness-film/scripts/asr_lines.py voice/*.wav`
  (Whisper medium, sherpa-onnx, at `/root/tts/sherpa-onnx-whisper-medium`). Compare with lines.txt.
  Watch for meaning flips: «ليُجبر» was heard as «لا يجبر»; the fix was rewording to «بقصدِ إجبارِ».
  Re-generate only the bad line (costs one more take).
- Final film: `sh .claude/skills/labour-awareness-film/scripts/check_film.sh FILM.mp4 "<VO times>"`
  expects the right duration, no black frames, I about -14 LUFS, and every line recognized over the music.
- Look at style frames for every page before the full render.

## 4b. Vertical reels (Instagram, TikTok)
- Reference: `bushar-reel/` (1080x1920): engine.js with `W = 1080, H = 1920`, `--size 1080x1920` on still, readcheck and video.
- Safe zone: text between y 250 and 1560, left of x 960. Bold modern Arabic: Cairo (fonts/cairo-*.woff2, OFL).
- Facts only from the client's material; a supplied photo can be cut out with rembg (isnet-general-use) in a scratch venv.

## 5. Deliver
- Commit source and the final mp4 + poster.jpg on the session's branch and push; send the mp4 with SendUserFile.
- `CREDITS`: name ElevenLabs, the voice and model. Free plan = attribution required and
  non-commercial; say this to Sameer (an official ministry release needs a paid plan).
- Report in Arabic: what changed, length, credits used, and what was verified by machine only.
- No em dashes in repo text.
