# Curious Universe — daily science Shorts

Channel: Curious Universe (@CuriousUniverse786), ID `UCn0yhDpf0yy_wtlcQUqtZyw`, US audience, English, science only.
Same 3D faceless-shorts style and craft kit (`../kit/`) as the DevOps Genius Zone science Shorts, but a separate channel,
separate token, separate log.

## GitHub-made Shorts (extra, up to 4 a day)
`.github/workflows/curious-science-shorts.yml` makes extra Shorts with the same no-Claude pipeline as How Things Run
(`science_shorts/`, `--channel curious`). Ramp in `curious/config.json`: 2 a day from 10 Dec 2026, 3 from 17 Dec, 4 from 24 Dec
(+ the 1 Claude Short = 3 → 4 → 5 a day). Topics are never repeated across the two channels.

## Flow
1. A Claude scheduled task (daily, 4:13 PM US Eastern) makes one science Short and pushes a branch `curious/<YYYY-MM-DD>-<slug>`
   from main with `video/<slug>.mp4` + `video/metadata.json`.
2. `.github/workflows/publish-curious.yml` runs the SEO check, uploads to Curious Universe (guarded by channel ID),
   writes `curious/results/<name>.json` + a line in `curious/_published.md`, and deletes the branch.
3. `.github/workflows/curious-stats.yml` snapshots views/likes of every Short into `curious/stats/latest.json` daily.

## One-time setup (on your PC)
```
pip install google-auth-oauthlib
python scripts/get_youtube_token.py <YT_CLIENT_ID> <YT_CLIENT_SECRET>
```
Sign in with the Google account that owns Curious Universe and pick the **Curious Universe** channel.
Copy the printed token into a new repo secret **CU_YT_REFRESH_TOKEN** (Settings → Secrets and variables → Actions).
Client = "DevOps Genius Zone" desktop client in the DevOpsBot project (ID is in the workflows); its secret goes in the repo secret CU_YT_CLIENT_SECRET. Token = CU_YT_REFRESH_TOKEN (made with the Curious Universe Google account). If Google shows "access blocked / app not verified",
add that Google account as a Test user in the OAuth consent screen of the same Google Cloud project.
