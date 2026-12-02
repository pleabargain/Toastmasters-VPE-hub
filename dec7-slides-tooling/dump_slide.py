"""Dump text runs of any slide: python dump_slide.py <slide-number> [more...]"""
import sys
from client import get_service, MEETING_DECK_ID

svc = get_service()
deck = svc.presentations().get(presentationId=MEETING_DECK_ID).execute()
targets = [int(a) for a in sys.argv[1:]] or [14]
for num in targets:
    s = deck['slides'][num - 1]
    print(f"=== SLIDE {num} ({s['objectId']}) ===")
    for el in s.get('pageElements', []):
        shapes = [el.get('shape')] + [c.get('shape') for c in el.get('elementGroup', {}).get('children', []) or []]
        if 'image' in el and not any(shapes):
            print(f"  [image] {el['objectId']}")
        for sh in filter(None, shapes):
            tes = sh.get('text', {}).get('textElements', [])
            if not tes:
                continue
            print(f"  shape {el['objectId']}:")
            for te in tes:
                if 'paragraphMarker' in te:
                    st = te['paragraphMarker'].get('style', {})
                    ls = st.get('lineSpacing')
                    sa = st.get('spaceAbove', {}).get('magnitude')
                    print(f"    PARA [{te.get('startIndex', 0)}-{te['endIndex']}] lineSpacing={ls} spaceAbove={sa}")
                if 'textRun' in te:
                    print(f"    RUN  [{te.get('startIndex', 0)}-{te['endIndex']}] {te['textRun']['content']!r}")
