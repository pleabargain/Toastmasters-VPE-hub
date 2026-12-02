"""Vote slides must list their candidates (title paragraph + names line).

Slide 20: Vote for Best Speaker  -> Leka Krishnan / Ashley Li / ACHA NIKE
Slide 30: Vote for Best Evaluator -> Goker Tercan / Silvia Farina / Jayshree Nair
Idempotent: skips if the names line is already present.
"""
from client import get_service, MEETING_DECK_ID

SPEAKER_LINE = 'Leka Krishnan \u2022 Ashley Li \u2022 ACHA NIKE'
EVAL_LINE = 'Goker Tercan \u2022 Silvia Farina \u2022 Jayshree Nair'
# (objectId, insertion index, candidates line)
INSERTS = [
    ('SLIDES_API321281626_333', 21, SPEAKER_LINE),   # slide 20
    ('SLIDES_API321281626_347', 23, EVAL_LINE),      # slide 30
]


def main():
    svc = get_service()

    import datetime
    from googleapiclient.discovery import build
    from client import _credentials
    from google.auth.transport.requests import Request
    dcreds = _credentials()
    if not dcreds.valid:
        dcreds.refresh(Request())
    drive = build('drive', 'v3', credentials=dcreds)
    stamp = datetime.datetime.now().strftime('%Y-%m-%d %H-%M-%S')
    backup = drive.files().copy(fileId=MEETING_DECK_ID,
        body={'name': f'BACKUP {stamp} - DEC7 Meeting - Luminous JLT'}).execute()
    print(f"backup: {backup['id']}")

    deck = svc.presentations().get(presentationId=MEETING_DECK_ID).execute()
    by_id = {el['objectId']: el for s in deck['slides'] for el in s.get('pageElements', [])}
    requests = []
    for oid, idx, line in INSERTS:
        sh = by_id.get(oid, {}).get('shape', {})
        txt = ''.join(te.get('textRun', {}).get('content', '')
                      for te in sh.get('text', {}).get('textElements', []))
        if line in txt:
            print(f'  {oid}: candidates already present, skip')
            continue
        requests.append({'insertText': {'objectId': oid, 'insertionIndex': idx,
                                        'text': '\n' + line}})
    if requests:
        resp = svc.presentations().batchUpdate(
            presentationId=MEETING_DECK_ID, body={'requests': requests}).execute()
        print(f"applied: {len(resp.get('replies', []))} replies")

    deck2 = svc.presentations().get(presentationId=MEETING_DECK_ID).execute()
    by_id = {el['objectId']: el for s in deck2['slides'] for el in s.get('pageElements', [])}
    for oid, _, line in INSERTS:
        sh = by_id.get(oid, {}).get('shape', {})
        txt = ''.join(te.get('textRun', {}).get('content', '')
                      for te in sh.get('text', {}).get('textElements', []))
        print(f"  {oid}: {txt!r}")


if __name__ == '__main__':
    main()
