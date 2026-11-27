# Shorts craft kit (DevOps Genius Zone)

Read this before writing a script or shots.js. The rules come from studying open-source "make films in code" skills
(cinematic-skill, vox-director, brag, huashu-art-motion, lemo-opuscar, anidoodle, manim), rewritten for our
20-30 s vertical Shorts. The tools in this folder are ours (MIT-style, no third-party prompt text copied).

## 1. Script: the beat sheet (60-80 words)
| beat | time | job |
|---|---|---|
| HOOK | 0-2 s | The payoff, the danger or the counter-intuitive fact FIRST. Never setup. ≤ 8 words. |
| CONTEXT | 2-6 s | One line: who / when / where, with the main SEO keyword. |
| ESCALATION | 6-18 s | 3-4 lines, each one raises the stakes or adds a step. One idea per line. |
| TWIST | 18-24 s | The surprise most people don't know (verified). Line starts with a turn word ("But", "The craziest part?"). |
| LOOP | last 2-3 s | A line that ends mid-thought and flows straight into the hook line. |

- Hook menu (pick one and say which in the report): surprising stat · myth callout ("Turkey isn't why you're sleepy") ·
  direct question ("What if…?") · urgent warning · secret reveal · outcome tease ("This typo cost $…").
- Put the key word LAST in its line, so the visual hit lands on it.
- One idea per line, 4-14 words. Two short lines beat one long line.
- Plan at least one beat of silence (0.3-0.5 s, a `gap` in script.json) right before the twist.

## 2. Picture rhythm
- Something visibly changes in every sentence; a new shot every 1.5-2.5 s; never more than 2.5 s with no new event
  (`kit/lint.py` checks this).
- Split long lines into a wide shot + a detail cut-in, cutting in the middle of the sentence (the biggest rhythm win).
- One hero per shot: the thing the line is about is big, lit and sharp; everything else is darker or blurred.
- Camera move budget: push-ins at most 1/3 of shots, never three push-ins in a row, never the same move in two
  adjacent shots. Mix: push, pull, orbit, crane, tilt, lateral track, static-with-motion-inside. Keep the payoff static.
- When the subject has landed, it holds still; only the background keeps breathing (particles, lights, drift).
- The next scene grows out of the current one when possible: match cut on shape/colour, foreground wipe, or the
  same object carried across the cut. Never cross-dissolve two copies of the same thing.
- Last frame should visually rhyme with frame 1 (same place, colour or object) so the loop is invisible.

## 3. Motion (use `kit/ease.js`)
- Entrances: `backOut` (overshoot ~8%, settles by 0.5 s) or `slam` (from 1.6x scale, damped spring) for hero words
  and numbers. Exits are faster than entrances: `expoIn` over ~0.18 s.
- Camera: `smooth` (6t^5-15t^4+10t^3) or `eio`; zooms across big scale changes use `logLerp`, never linear.
- Impacts: `shake(t)` (exponential decay, ~0.35 s) on crashes, slams and reveals, max 2-3 times per video.
- Hits land ON the spoken word (`Wd('word', line)`), a frame early rather than late. The camera lands on a new hero
  ~0.3 s after it appears.

## 4. Colour and text
- One dark or neutral base + 2-3 saturated accents; one colour = one meaning all video (e.g. red = failing,
  teal/green = healthy, amber = traffic/warning, yellow = caption highlight only).
- Avoid blue-purple gradient backgrounds and neon purple (reads as generic "AI slop").
- Never show the same phrase twice at once: if the caption says it, the pill shows something else (a number, a date).
- On-screen text: readable in one second on a phone, ≥ 3% of frame height, held ≥ 0.3 s per word (min 1.2 s).
- Safe zone for anything readable: y 250-1536 and not in the right 140 px of the lower half (Shorts UI). Captions
  sit at y ~1480; pills go at the top (y 150-340) or mid-frame (y 1100-1180).

## 5. Sound (`kit/mix_pro.py` after `tools/mix.py`)
- Extra cue types in data/cues.json that mix_pro.py renders: `riser` (dur 0.8-1.5 s, END it exactly on the twist
  line), `boom` (1-2 per video max, on the biggest reveal), `impact` (numbers/stamps landing), `ticks` (dur = how long a
  counter runs), `heartbeat` (3-6 beats under the tensest line), `whip` (fast scene change). tools/mix.py skips them
  ("unknown cue type") and mix_pro.py adds them.
- SFX start 0-0.1 s BEFORE the first visible frame of the thing they belong to.
- Final master: -14 LUFS integrated, true peak ≤ -1.5 dBTP (mix_pro.py does a two-pass loudnorm).
- Leave a moment of near-silence (music dips, no SFX) right before the twist; sound changes help sell cuts.

## 6. QA additions
- `python3 REPO/kit/lint.py <project> check.txt` (check.txt = output of `capture.mjs check`): fails on shots > 3 s,
  gaps > 2.5 s without an event, a first caption after 0.1 s, duration outside 18-40 s, speech faster than 3.3 words/s.
- Look at t = 0 full size: it must be the most dramatic frame, with a caption.


## The channel host (added 2026-11-26)
Every Deep Dive 3D Short uses the SAME host, "Max": `cp REPO/kit/host.js <project>/src/core/host.js`, then
`import { host } from './core/host.js'; const max = host();` wherever the style would use `new Human({})` for the main person
(kitchen/world shots AND the x-ray body: `max.setBodyMaterial(SETS.xrayMaterial()); max.spine.add(SETS.insides().group)`).
He is a normal Human (pose, walk, head, eyes, lids). Never change his look (short side-parted hair, trimmed beard, purple
hoodie with lime drawstrings). Extras / crowds may stay `new Human({...})` in other colours. Face close-ups: camera ≥ 0.6 m
from the face. Reference look: kit/host_sheet.jpg.

## Instagram: tech only (added 2026-11-27)
In `video/metadata.json` always add `"series"` and `"instagram"`:
- TECH slot (DevOps / tech / internet Shorts): `"series": "tech", "instagram": true` → also posted as an Instagram Reel on @devopsgeniuszone.
- SCIENCE slot (science, body, space, history, survival): `"series": "science", "instagram": false` → YouTube only, never Instagram.
The publish workflow posts to Instagram only when `"instagram": true` (missing = not posted). Interview Shorts are always posted (their own workflow).
