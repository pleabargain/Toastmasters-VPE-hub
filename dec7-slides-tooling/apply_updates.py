"""Apply the pending DEC7 deck updates in ONE batchUpdate (with backup first):

  1. Evaluator 1: 'Sabari vas Lagupudi' -> 'Goker Tercan' (case-sensitive:
     the TMOD slides spell it 'Sabari Vas Lagupudi' and are untouched).
  2. Speech titles: slide 14 'The power of ordinary things',
     slide 16 'Family Heirloom', plus the matching 'Evaluation of ...'
     lines on slides 27/28 and evaluator names (Jayshree Nair) on 18/29.
  3. Line-spacing fix on merged President/TMOD title shapes (115% + 6pt
     space above), mirroring the Apps Script fixLineSpacing().

Run preflight.py first (get_service() enforces it anyway).
"""
import re

from client import get_service, MEETING_DECK_ID

SPEECH1_TITLE = 'The power of ordinary things'
SPEECH2_TITLE = 'Family Heirloom'

# Fixed-index insertions computed from dump_slide.py output (2026-12-02).
# The replaceAllText below only changes text at index >= 18 inside shapes
# that are NOT insertion targets, so these indexes stay valid.
INSERTS = [
    # (objectId, insertionIndex, text)
    ('g3f0c0eb7462_2_1', 14, SPEECH1_TITLE),   # slide 14: 'Speech Title: '
    ('g3f0c0eb7462_2_2', 14, SPEECH2_TITLE),   # slide 16: 'Speech Title: '
    ('p15_i394', 1, 'Jayshree Nair'),          # slide 18: evaluator-3 name line
    ('p22_i413', 15, SPEECH1_TITLE),           # slide 27: evaluation title line
    ('p23_i415', 15, SPEECH2_TITLE),           # slide 28: evaluation title line
    ('p24_i417', 18, 'Jayshree Nair'),         # slide 29: evaluator-3 name line
]

SPACING_TARGETS = [
    re.compile(r'president.*inessa|inessa.*president', re.I | re.S),
    re.compile(r'toastmaster of the day.*sabari|sabari.*toastmaster of the day', re.I | re.S),
    re.compile(r'tmod wrap.*sabari|sabari.*tmod wrap', re.I | re.S),
]


def shape_text(sh):
    return ''.join(te.get('textRun', {}).get('content', '')
                   for te in sh.get('text', {}).get('textElements', []))


def main():
    svc = get_service()
    drive = None
    from googleapiclient.discovery import build
    import google.oauth2.credentials as gocreds
    import json, os
    # Reuse the same creds for the Drive backup copy.
    from client import _credentials
    from google.auth.transport.requests import Request
    dcreds = _credentials()
    if not dcreds.valid:
        dcreds.refresh(Request())
    drive = build('drive', 'v3', credentials=dcreds)

    import datetime
    stamp = datetime.datetime.now().strftime('%Y-%m-%d %H-%M-%S')
    src = drive.files().get(fileId=MEETING_DECK_ID).execute()
    backup = drive.files().copy(
        fileId=MEETING_DECK_ID,
        body={'name': f'BACKUP {stamp} - DEC7 Meeting - Luminous JLT'}).execute()
    print(f"backup: {backup['id']}")
    print(f"  {src['name']} -> BACKUP {stamp}")

    deck = svc.presentations().get(presentationId=MEETING_DECK_ID).execute()

    # Line-spacing fix: find President/TMOD merged shapes and their paragraphs.
    style_requests = []
    for slide in deck['slides']:
        for el in slide.get('pageElements', []):
            sh = el.get('shape')
            if not sh:
                continue
            text = shape_text(sh)
            if not any(rx.search(text) for rx in SPACING_TARGETS):
                continue
            tes = sh['text']['textElements']
            paras = [(te.get('startIndex', 0), te['endIndex'])
                     for te in tes if 'paragraphMarker' in te]
            for k, (start, end) in enumerate(paras):
                style_requests.append({
                    'updateParagraphStyle': {
                        'objectId': el['objectId'],
                        'style': {
                            'lineSpacing': 115,
                            'spaceAbove': {'magnitude': 0 if k == 0 else 6, 'unit': 'PT'},
                            'spaceBelow': {'magnitude': 0, 'unit': 'PT'},
                        },
                        'textRange': {'type': 'FIXED_RANGE',
                                      'startIndex': start, 'endIndex': end},
                        'fields': 'lineSpacing,spaceAbove,spaceBelow',
                    }})
            print(f"spacing fix: shape {el['objectId']} ({len(paras)} paragraphs) "
                  f"on {text[:40]!r}")

    requests = [{
        'replaceAllText': {
            'containsText': {'text': 'Sabari vas Lagupudi', 'matchCase': True},
            'replaceText': 'Goker Tercan',
        }}]
    for obj_id, idx, text in INSERTS:
        requests.append({'insertText': {
            'objectId': obj_id, 'insertionIndex': idx, 'text': text}})
    requests.extend(style_requests)

    print(f'batchUpdate: {len(requests)} requests')
    resp = svc.presentations().batchUpdate(
        presentationId=MEETING_DECK_ID, body={'requests': requests}).execute()
    print(f"applied: {len(resp.get('replies', []))} replies")

    # Verify the edited shapes.
    deck2 = svc.presentations().get(presentationId=MEETING_DECK_ID).execute()
    by_id = {}
    for slide in deck2['slides']:
        for el in slide.get('pageElements', []):
            by_id[el['objectId']] = el
    for obj_id, _, _ in INSERTS:
        el = by_id.get(obj_id)
        sh = (el or {}).get('shape')
        print(f"  {obj_id}: {shape_text(sh) if sh else 'MISSING'!r}")
    ev_count = sum(shape_text(e.get('shape', {})).count('Goker Tercan')
                   for s in deck2['slides'] for e in s.get('pageElements', [])
                   if e.get('shape'))
    print(f"'Goker Tercan' occurrences after replace: {ev_count}")


if __name__ == '__main__':
    main()
