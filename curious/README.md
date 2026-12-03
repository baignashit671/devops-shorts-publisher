# Curious Universe — daily science Shorts

Channel: Curious Universe (@CuriousUniverse786), ID `UCn0yhDpf0yy_wtlcQUqtZyw`, US audience, English, science only.
Same 3D faceless-shorts style and craft kit (`../kit/`) as the DevOps Genius Zone science Shorts, but a separate channel,
separate token, separate log.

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
YT_CLIENT_ID / YT_CLIENT_SECRET are shared with the DevOps pipeline. If Google shows "access blocked / app not verified",
add that Google account as a Test user in the OAuth consent screen of the same Google Cloud project.
