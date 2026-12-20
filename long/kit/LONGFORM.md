# LONGFORM.md: How Things Run long videos (16:9, 9-10 min)

> **FIRST read `long/kit/LEARNINGS.md` in full** (data-driven rules from the weekly review). Where it and this playbook disagree, LEARNINGS.md wins.


Same look as the channel's Deep Dive 3D Shorts (sculpted 3D people, sunlit sets, glowing x-ray bodies, macro journeys),
but built for watch time: a US viewer who clicked from a Short or from search should still be watching at minute 9.

## Format
- 16:9, 1920x1080, 24 fps. Total **9:00-10:30** (never under 8:00: mid-roll ads need 8:00+).
- Narration ~1,350-1,500 words, am_michael, speed 1.0 (≈ 2.4-2.6 words/s). Calm, confident, curious; a smart friend
  explaining, not a hype-Short voice.
- Built as **6-8 chapters**, each its own project (~60-100 s, ~150-230 words). Each chapter becomes a YouTube chapter.
- Captions: subtitle style (2-4 words, one yellow word, bottom centre). Keep everything else out of y > 900.

## Retention structure (the order matters)
1. **Cold open (chapter 1, first 30 s)**: frame 1 is the most dramatic image of the whole video. Line 1 (≤ 10 words) is
   the question in the title. Then in 3-4 lines: the stakes, a flash-forward of the craziest moment ("and by minute
   four, your body does something it's never done before"), and the promise of what they'll know by the end.
   No channel intro, no "welcome back", no "in this video". Title-card the topic only after the hook (≥ 20 s).
2. **Escalation chapters**: each chapter answers one question and opens the next. Start every chapter with a
   re-hook line (a new mini-question) and end it with a bridge/open loop ("but that's not the part that kills you").
3. **Midpoint twist (~50-60 %)**: the myth most people believe, broken with a verified fact.
4. **Pattern interrupt every 20-40 s**: new set, switch to x-ray/macro, a counter/timeline, a comparison graphic,
   a 1-s silence before a reveal, a camera whip. Never 40 s of the same picture.
5. **Payoff chapter**: the answer promised in the cold open, the single most repeatable fact.
6. **Ending (last 20 s)**: one line that ties back to the opening image, then "If you want to see what happens
   when <related topic>, watch this one next." Keep the last 20 s visually calm with free space on the right half
   (the user can add an end screen there in Studio). No "like and subscribe" begging; one subscribe line max,
   placed after the midpoint twist.

## Shots (16:9 framing)
- Shot length 3-6 s (no shot under 2 s or over 8 s), slower, smoother camera moves than Shorts; vary moves
  (push-in, orbit, crane, dolly-out, rack focus); never the same move twice in a row.
- Rule of thirds: subject on the left or right third, labels/pills/counters on the other side. Pills ≥ 40 px text.
- Faces: camera 1.0-1.6 m from the face for medium shots; never crop the top of the head in a medium shot.
- Reuse sets within a chapter (build each set once at the top of shots.js and move the camera); a chapter uses
  2-4 sets. Reuse the kit (sets.js, human.js, sdf.js, look2d.js, ease.js) instead of writing new geometry.
- Same colour rules as the Shorts: x-ray = cyan, danger = red, palette only. No gore, no blood pools, no graphic
  injuries (advertiser-friendly for full ads). Health facts accurate, no fearmongering.

## Sound
- Each chapter: tools/mix.py then REPO/kit/mix_pro.py (masters to -14 LUFS). Riser into every bridge line, one
  boom/impact per chapter max, whoosh on set changes. Music bed quieter than in Shorts (voice first).

## SEO (US search + suggested videos)
- Main keyword (2-5 words) + 4-6 secondary keywords from research (People also ask, related searches, titles of the
  most-viewed long videos on the topic: wording only, never copy).
- TITLE ≤ 60 chars, main keyword in the first 4 words, curiosity element, Title Case, no emoji, NO #shorts.
- DESCRIPTION 200-350 words: lines 1-2 = hook question with the main keyword + the promise (they show in search);
  a 3-5 sentence summary using secondary keywords; "Chapters:" then the literal line `{{CHAPTERS}}` (the workflow
  replaces it with real timestamps); "Watch the 30-second version: <url of the related Short, if one exists in
  _published.md>"; "Sources:" with 3-6 sources; "Subscribe to How Things Run for science explained in 3D.";
  last line 3 hashtags (#science + 2 specific). 
- TAGS 15-20, under 480 characters. CATEGORY 28. "playlist": one of space | body | survival | nature | engineering.

## Thumbnail (CTR is 2.42 % now: the thumbnail matters most)
- Render a dedicated frame with no captions: `QS='&res=1&nocap=1'` + `capture.mjs frames`. One subject, big
  (face with a strong emotion, or the dramatic object), on one third; dark/clean other side.
- `python3 REPO/long/kit/thumbnail.py <frame> "2-4 WORDS *ONE" long_job/thumbnail.jpg --side <free side> --font <proj>/fonts/Inter-Black.otf`
- The words ADD to the title (title asks, thumbnail teases), never repeat it. Look at it at 320x180: still readable?

## QA per chapter (cloud, no GPU: always `SOFTWARE_GL=1 QS='&res=0.6&aa=0&shadow=1024' FPS=24`)
- `capture.mjs check > check.txt` (CHECK OK) → `capture.mjs cues` → `sheet review/all.jpg 3 8`; read the sheet.
- Check: makes sense, matches the narration, framing (no cropped heads, subject readable), nothing collides with
  the caption band, no blown-out/black frames, captions right. Max 2 fix rounds per chapter.
- Do NOT run kit/lint.py (its rules are for Shorts). Instead check from check.txt: no shot < 2 s or > 8 s.
