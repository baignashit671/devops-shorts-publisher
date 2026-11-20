# DevOps Genius Zone — daily Shorts publisher

A Claude scheduled task makes a faceless Short every evening (faceless-shorts skill, rendered in Claude's cloud)
and creates a GitHub Release here with `<name>.mp4` + `metadata.json`. The **Publish Short to YouTube** workflow
uploads it with the YouTube Data API, writes the link into the release notes and appends a line to `_published.md`.

- `scripts/align.py` word-timing helper the Claude run uses (Whisper is blocked in its workspace)
- `scripts/upload_youtube.py` the uploader (refuses to upload if the token belongs to another channel)
- Secrets: `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN` (scopes: youtube.upload + youtube.readonly)
- Re-publish a release by hand: Actions → Publish Short to YouTube → Run workflow → tag
