# DevOps Genius Zone — daily Shorts publisher (US audience, science-only Shorts)

**Schedule (US Eastern, science only):** 5 Claude-made Shorts a day + up to 10 GitHub-made ones (`science_shorts/`, see its README; ramp 3 → 7 → 10 a day from 10 Dec 2026). The 5 Claude-made Shorts, live ~9:15 AM, 12:15 PM, 3:15 PM, 6:15 PM and 9:15 PM ET
(Claude scheduled task fires at :43 the hour before). Topics rotate space / human body / survival "what if" /
animals & nature / engineering & history. The tech Short task and the interview cron are switched off (2026-12-02):
science gets ~1,000-20,000 views per Short, tech/interview ~40-250.

**SEO on every upload:** `scripts/seo_check.py` runs before the upload and fixes metadata.json for US search
(title ends in #shorts, one hashtag line with #shorts first and 3-5 tags, ≤15 tags under 480 chars with the main keyword
first, category 28, en-US) and warns about the rest. After the upload `scripts/playlists.py` puts the Short in its topic
playlist (created automatically): Space Facts · Human Body Facts · What If? Survival Science · Animals & Nature ·
Engineering Marvels & History. **Science playlists backfill** workflow (manual) files all older Shorts into them.

A Claude scheduled task makes each faceless Short (faceless-shorts skill, rendered in Claude's cloud)
and pushes a branch `publish/<name>` here holding `<name>.mp4` + `metadata.json`. The **Publish Short to YouTube** workflow
uploads it with the YouTube Data API, writes `results/<name>.json` (with the link) and a `_published.md` line on `main`,
then deletes the publish branch.

- `scripts/align.py` word-timing helper the Claude run uses (Whisper is blocked in its workspace)
- `scripts/upload_youtube.py` the uploader (refuses to upload if the token belongs to another channel)
- Secrets: `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN` (scopes: youtube.upload + youtube.readonly + youtube.force-ssl; make a new one with `scripts/get_youtube_token.py`). **Update Shorts SEO** workflow: edits title/description/tags of published Shorts from `seo/updates.json` (runs when that file changes, or by hand). `seo/build_us_seo.py` writes that file (US-audience rules, validated limits) plus `seo/instagram_captions.md` (Reel captions to paste in the app: the Instagram API can't edit published captions). Instagram allows max 5 hashtags: the uploader enforces it
- Re-run by hand: Actions → Publish Short to YouTube → Run workflow → branch `publish/<name>` (skips if already published)
- `scripts/upload_instagram.py` posts the same video as an Instagram Reel on @devopsgeniuszone right after the YouTube upload
  (public videos only; skip one with `"instagram": false`, override the caption with `"instagram_caption"`).
  If it fails, YouTube is unaffected; the Reel link lands in `results/<name>.json` as `instagram_url`.
  Secret `IG_ACCESS_TOKEN` (system-user token, DGZ Publisher app, Unified login, never expires; calls go to graph.facebook.com),
  variable `IG_USERNAME`. **Instagram repost** workflow (manual): posts an already-published Short (by its publish commit SHA) to Instagram only. **Instagram token check** workflow (manual): reads the account and does an upload dry run, never posts.
  `GH_SECRETS_PAT` (Secrets read/write on this repo) is stored for future token rotation; nothing uses it yet.
- `scripts/channel_stats.py` + **Channel stats snapshot** workflow (00:05 and 13:05 UTC): writes `stats/latest.json`
  (subscribers + views/likes/comments per Short) so each daily run can learn which topics, styles and titles work

## kit/ (craft kit used by the daily Short runs)
- `kit/CRAFT.md` beat sheet, pacing, motion, colour, sound and QA rules (distilled from open-source film-in-code skills: cinematic-skill, vox-director, brag, huashu-art-motion, lemo-opuscar, anidoodle, manim; rewritten, no prompt text copied)
- `kit/ease.js` easing/motion helpers (smooth, backOut, expoIn/Out, slam, logLerp, shake, hit)
- `kit/mix_pro.py` extra synthesized cues (riser, boom, impact, ticks, heartbeat, whip) + two-pass loudnorm to -14 LUFS / -1.5 dBTP
- `kit/lint.py` pacing lint (shot length, event gaps, caption at frame 1, duration, words/s, push-in budget)

## Interview Shorts (second daily series)
`interview_shorts/` + **DevOps Interview Short** workflow: a mock-interview DevOps Short every day at 13:31 UTC from a 365-topic list,
script by Gemini, rendered in GitHub Actions (free edge-tts voices), uploaded with the same YouTube/Instagram scripts. See `interview_shorts/README.md`.
