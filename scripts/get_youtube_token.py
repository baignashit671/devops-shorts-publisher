"""Make a new YouTube refresh token for the YT_REFRESH_TOKEN secret (run on your own PC, opens a browser).
  pip install google-auth-oauthlib
  python get_youtube_token.py <YT_CLIENT_ID> <YT_CLIENT_SECRET>
Sign in and pick the DevOps Genius Zone channel. Scopes: upload + readonly (publishing, stats) and force-ssl
(editing titles/descriptions/tags of published videos) and yt-analytics.readonly (watch time + retention in
stats/latest.json; the YouTube Analytics API must be enabled in the same Google Cloud project). The OAuth client must be a "Desktop app" client;
a "Web application" client needs http://localhost:8765/ added as an authorised redirect URI.
"""
import sys
from google_auth_oauthlib.flow import InstalledAppFlow

cid, secret = sys.argv[1], sys.argv[2]
SCOPES = ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube.readonly',
          'https://www.googleapis.com/auth/youtube.force-ssl',
          'https://www.googleapis.com/auth/yt-analytics.readonly']  # watch time + audience retention for stats
flow = InstalledAppFlow.from_client_config({'installed': {'client_id': cid, 'client_secret': secret,
    'auth_uri': 'https://accounts.google.com/o/oauth2/auth', 'token_uri': 'https://oauth2.googleapis.com/token',
    'redirect_uris': ['http://localhost']}}, SCOPES)
creds = flow.run_local_server(port=8765, prompt='consent', access_type='offline')
print('\nGranted scopes:', creds.scopes)
print('\nPut this in the GitHub secret YT_REFRESH_TOKEN:\n')
print(creds.refresh_token)
