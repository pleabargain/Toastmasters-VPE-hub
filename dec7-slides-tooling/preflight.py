"""Preflight: run me FIRST. Tests auth + Slides API + deck structure.

Exit codes: 0 = ready to work, 1 = Slides API disabled (enable URL printed),
2 = anything else failed. No other tool should run before this passes.
"""
from client import get_service, MEETING_DECK_ID, WORKING_DECK_ID, EXPECTED_SLIDES


def main():
    svc = get_service()  # exits 1 with instructions if the API is disabled
    for label, pid in [('MEETING', MEETING_DECK_ID), ('WORKING', WORKING_DECK_ID)]:
        deck = svc.presentations().get(presentationId=pid).execute()
        n = len(deck.get('slides', []))
        print(f"{label}: '{deck.get('title')}' - {n} slides")
        if label == 'MEETING' and n != EXPECTED_SLIDES:
            raise SystemExit(f'FAIL: meeting deck must have {EXPECTED_SLIDES} slides, found {n}')
    print('PREFLIGHT PASSED - Slides API is live and both decks are reachable.')


if __name__ == '__main__':
    main()
