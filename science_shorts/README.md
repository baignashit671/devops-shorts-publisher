# How Things Run — GitHub-made science Shorts (10 a day)

Extra daily science Shorts made fully inside GitHub Actions. **Cost: ₹0, no Claude usage.**
The 5 premium Deep Dive 3D Shorts made by the Claude scheduled tasks keep running as before (publish-short.yml).

| step | what | file |
|---|---|---|
| 1 | Gemini (free tier) picks a fresh topic for the slot's category, avoiding everything in `results/` + `_published.md`, learning from the top performers in `stats/latest.json` | `generate.py` |
| 2 | a second Gemini pass fact-checks every number and safety line | `generate.py` |
| 3 | US SEO: title ≤ 58 chars + #shorts, keyword first, 70-120 word description with sources, 3-5 hashtags, 12-15 tags, category 28 | `generate.py` + `scripts/seo_check.py` |
| 4 | render: Kokoro `am_michael` narrator (same voice as the Deep Dive Shorts), 3D Fluent Emoji (Microsoft, MIT), 10 animated scene types, word-synced captions with one yellow word, whooshes / booms / riser / ticks + music bed, -14 LUFS | `render.py` + `template.html` |
| 5 | upload (channel guard), topic playlist, `results/<name>.json`, `_published.md`, script saved in `scripts/` | `.github/workflows/science-shorts.yml` |

## Schedule and ramp
10 cron slots, ranked by US viewing time (7:45 PM ET is rank 1). `config.json` sets how many ranks run each day:
3 a day from 10 Dec 2026, 7 a day from 17 Dec, 10 a day from 24 Dec (with the 5 Claude Shorts: 8 → 12 → 15 a day).
- Pause everything: set `"paused": true` in `config.json` (edit on GitHub → commit).
- Change the ramp: edit `"ramp"` (pairs of [days since start, slots]).
- Each slot rotates through space / body / survival / nature / engineering so the same day never repeats a category back to back.

## Run by hand
Actions → **Science Shorts (GitHub-made)** → Run workflow. Defaults to **private** so you can check it first;
`upload=false` only renders (download the MP4 from the run's artifacts). `topic` lets you force a subject.

## Scene types (Gemini picks 8-10 per Short, at least 5 different)
hook (always first) · stat (counter) · compare (bars, log scale for huge gaps) · zoom (magnifier) · steps (3 cards on cue words) ·
myth (myth struck out → fact) · meter (danger gauge) · journey (arc from A to B) · reveal (the twist, once) · cta (always last).
Five colour themes (lab, ember, deep, ice, toxic) and three background patterns rotate, so videos don't look like one template.

## Local test
```bash
pip install -r science_shorts/requirements.txt && python -m playwright install chromium
python science_shorts/render.py science_shorts/samples/lightning-hits-your-car.json -o out --tts silent --stills 1,5,10
```
Needs `science_shorts/models/` (Kokoro files) and `science_shorts/assets/fluent/` (see the workflow's download step).
