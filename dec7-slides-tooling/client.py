"""Shared client for DEC7 Google Slides tooling (Luminous JLT Dubai).

HOUSE RULE (learned 2026-12-02, the hard way):
    Every entry point must call get_service() FIRST. The Slides API
    preflight runs before any other work. If the API is disabled the tool
    stops immediately with the one-click enable URL - never fall back to
    slow browser-menu clicking or manual copying.

Environment:
    HERMES_GOOGLE_TOKEN  (optional) path to the OAuth token JSON.
                        Defaults to the vpe-jlt profile token.
"""
import json
import os
import sys
from pathlib import Path

MEETING_DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc'
WORKING_DECK_ID = '1wikdH2kG_giGmoar4g6LzV_l7f2nKbwGogDoJyX2Gug'
EXPECTED_SLIDES = 40
CLOUD_PROJECT = '851936994535'
ENABLE_URL = ('https://console.developers.google.com/apis/api/'
              'slides.googleapis.com/overview?project=' + CLOUD_PROJECT)

_DEFAULT_TOKEN = (Path(os.environ.get('HERMES_HOME',
                  Path.home() / 'AppData/Local/hermes/profiles/vpe-jlt'))
                  / 'google_token.json')


def _credentials():
    from google.oauth2.credentials import Credentials
    token_path = Path(os.environ.get('HERMES_GOOGLE_TOKEN', _DEFAULT_TOKEN))
    payload = json.loads(token_path.read_text())
    # Build manually: the shipped token stores a TTL in `expiry`, which
    # newer google-auth versions cannot parse via from_authorized_user_file.
    creds = Credentials(
        token=payload['token'], refresh_token=payload['refresh_token'],
        token_uri=payload['token_uri'], client_id=payload['client_id'],
        client_secret=payload['client_secret'], scopes=payload['scopes'])
    creds.expiry = None  # force refresh on first use
    return creds


def get_service():
    """Return a Slides v1 service. Runs the API preflight first and
    exits the process with instructions if the Slides API is disabled."""
    from google.auth.transport.requests import Request
    from googleapiclient.discovery import build
    from googleapiclient.errors import HttpError

    creds = _credentials()
    if not creds.valid:
        creds.refresh(Request())
    svc = build('slides', 'v1', credentials=creds)

    # ---- PREFLIGHT: test the Slides API before anything else ----
    try:
        deck = svc.presentations().get(presentationId=MEETING_DECK_ID).execute()
    except HttpError as e:
        if getattr(e, 'resp', None) is not None and e.resp.status == 403 \
                and 'SERVICE_DISABLED' in str(e):
            print('PREFLIGHT FAIL: Google Slides API is disabled on Cloud '
                  f'project {CLOUD_PROJECT}.')
            print('Enable it (one click, as the project owner), then rerun:')
            print(f'  {ENABLE_URL}')
            sys.exit(1)
        raise
    n = len(deck.get('slides', []))
    print(f"preflight OK: '{deck.get('title')}' - {n} slides")
    if n != EXPECTED_SLIDES:
        print(f'WARNING: expected {EXPECTED_SLIDES} slides, found {n}')
    return svc
