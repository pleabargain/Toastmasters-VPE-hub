"""Speech titles on their own line: 'Speech Title:' + paragraph break + title.

Applies to slides 14 and 16 (title known). Slide 18's box stays bare until
a title is provided for ACHA NIKE's speech. Also title-cases the remaining
sentence-case copy of Speech 1's title on the evaluation slide (27).
"""
from client import get_service, MEETING_DECK_ID

TITLE1 = 'The Power of Ordinary Things'
TITLE2 = 'Family Heirloom'

def main():
    svc = get_service()

    # Backup first (Drive).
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

    requests = []
    # Slide 14 box g3f0c0eb7462_2_1: 'Speech Title: The power of ordinary things\n'
    #  'Speech Title: ' [0-14], title [14-42) (final \n is not deletable)
    requests.append({'deleteText': {'objectId': 'g3f0c0eb7462_2_1',
                                    'textRange': {'type': 'FIXED_RANGE', 'startIndex': 14, 'endIndex': 42}}})
    requests.append({'insertText': {'objectId': 'g3f0c0eb7462_2_1', 'insertionIndex': 14, 'text': '\n'}})
    requests.append({'insertText': {'objectId': 'g3f0c0eb7462_2_1', 'insertionIndex': 15, 'text': TITLE1}})
    # Slide 16 box g3f0c0eb7462_2_2: 'Speech Title: Family Heirloom\n'
    #  'Speech Title: ' [0-14], title [14-29)
    requests.append({'deleteText': {'objectId': 'g3f0c0eb7462_2_2',
                                    'textRange': {'type': 'FIXED_RANGE', 'startIndex': 14, 'endIndex': 29}}})
    requests.append({'insertText': {'objectId': 'g3f0c0eb7462_2_2', 'insertionIndex': 14, 'text': '\n'}})
    requests.append({'insertText': {'objectId': 'g3f0c0eb7462_2_2', 'insertionIndex': 15, 'text': TITLE2}})
    # Title-case the evaluation-slide copy of Speech 1's title (slide 27).
    requests.append({'replaceAllText': {
        'containsText': {'text': 'The power of ordinary things', 'matchCase': True},
        'replaceText': TITLE1}})

    resp = svc.presentations().batchUpdate(
        presentationId=MEETING_DECK_ID, body={'requests': requests}).execute()
    print(f"applied: {len(resp.get('replies', []))} replies")

    # Verify the boxes now read exactly as intended.
    deck = svc.presentations().get(presentationId=MEETING_DECK_ID).execute()
    by_id = {el['objectId']: el for s in deck['slides'] for el in s.get('pageElements', [])}
    for oid in ('g3f0c0eb7462_2_1', 'g3f0c0eb7462_2_2', 'g3f0c0eb7462_2_3', 'p22_i413'):
        sh = by_id.get(oid, {}).get('shape', {})
        txt = ''.join(te.get('textRun', {}).get('content', '')
                      for te in sh.get('text', {}).get('textElements', []))
        paras = len([te for te in sh.get('text', {}).get('textElements', []) if 'paragraphMarker' in te])
        print(f"  {oid} ({paras} paragraphs): {txt!r}")

if __name__ == '__main__':
    main()
