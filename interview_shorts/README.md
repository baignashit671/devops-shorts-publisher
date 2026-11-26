# DevOps Genius Zone — Interview-style Shorts

Animated "mock interview" Shorts: an interviewer asks a real production question and the candidate answers it step by step.
Dark glass UI · lime/pink accents · step progress bar (Problem → Debug → Fix) · word-by-word captions · terminal typing · original flat avatars.
Output: 1080×1920 MP4, ~40–45 s, plus a cover JPG and `.meta.json` (title/description/tags).

**Cost: ₹0.** Free edge-tts voices (Ava = interviewer, Andrew = candidate) with Kokoro offline fallback, the free Gemini tier for scripts, and GitHub Actions minutes. It uses no Claude usage.

## Daily flow (`.github/workflows/interview-short.yml`)
`topics.txt` (next unused line, 365 topics) → `generate_script.py` (Gemini writes the scene JSON) → `render.py` →
the repo's own `scripts/upload_youtube.py` (channel guard) + `scripts/upload_instagram.py` (Reel, public only) →
`results/<name>.json` + `_published.md` + `interview_shorts/state/done.txt` committed on main.

- Cron: 01:17 UTC = 8:17 PM ET (US evening) = 6:47 AM IST, public. SEO follows the channel rules (title ≤ 50 chars + #shorts, keyword first, 60-110 word description, 12-15 tags).
- Run by hand: Actions → **DevOps Interview Short** → Run workflow (`script` = a path or `next`, `privacy`).
- Or edit `interview_shorts/run.txt` on main (web editor → commit) to start a run with those settings.
- Secrets used: `GEMINI_API_KEY`, `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`, `IG_ACCESS_TOKEN`; variable `IG_USERNAME`.

## Local commands
```bash
pip install -r requirements.txt && python -m playwright install chromium
python render.py scripts/q001_k8s_crashloop.json -o out                  # edge-tts voice
python render.py scripts/q001_k8s_crashloop.json -o out --tts kokoro     # offline voice (models/ folder)
python render.py scripts/q001_k8s_crashloop.json -o prev --stills 3,12,25  # quick PNG previews
python render.py scripts/x.json -o out --music bg.mp3                    # optional royalty-free music bed
```

## Script format (scenes, in order)
| type | speaker | on screen |
|---|---|---|
| `question` | interviewer | question card + "most-asked" concept card with an animated sparkline |
| `grid` | candidate | 4 option cards that light up when their `cue` word is spoken |
| `code` | candidate | terminal that types the lines (`$ ` command, `! ` error, `+ ` success, `# ` comment) + an insight note |
| `answer` | candidate | "Strong answer" card, 3 check points revealed on cue words |
| `cta` | interviewer | challenge question + subscribe button + next-episode teaser |

`step` (0/1/2) drives the stepper. `highlight` = words shown in pink. The available icons are listed in `generate_script.py`.
To write one by hand, copy `scripts/q001_k8s_crashloop.json` and edit it, then run the workflow with that path.

## Tweaks
- Colours, sizes and layout: the CSS variables at the top of `template.html`
- Voices: `VOICES` in `render.py` (e.g. `en-US-GuyNeural`, `en-US-JennyNeural`)
- Pace: `--rate +6%` (default)
- Topics: add or reorder lines in `topics.txt`. Used ones are tracked in `state/done.txt`.
