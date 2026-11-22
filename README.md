# DevOps Genius Zone — daily Shorts publisher

A Claude scheduled task makes a faceless Short every evening (faceless-shorts skill, rendered in Claude's cloud)
and pushes a branch `publish/<name>` here holding `<name>.mp4` + `metadata.json`. The **Publish Short to YouTube** workflow
uploads it with the YouTube Data API, writes `results/<name>.json` (with the link) and a `_published.md` line on `main`,
then deletes the publish branch.

- `scripts/align.py` word-timing helper the Claude run uses (Whisper is blocked in its workspace)
- `scripts/upload_youtube.py` the uploader (refuses to upload if the token belongs to another channel)
- Secrets: `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN` (scopes: youtube.upload + youtube.readonly)
- Re-run by hand: Actions → Publish Short to YouTube → Run workflow → branch `publish/<name>` (skips if already published)
- `scripts/channel_stats.py` + **Channel stats snapshot** workflow (00:05 and 13:05 UTC): writes `stats/latest.json`
  (subscribers + views/likes/comments per Short) so each daily run can learn which topics, styles and titles work
