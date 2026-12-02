"""Formatting verification for the DEC7 meeting deck (unit-test gate).

Mirrors the Apps Script testDeckInvariants() formatting gate:
  - exactly 40 slides, DEC7 in the title
  - no completely empty slides
  - >= 30 slides carry branding images
  - template spot-checks on known slides
Run preflight.py first (get_service() enforces it anyway).
"""
import re
import sys

from client import get_service, MEETING_DECK_ID, EXPECTED_SLIDES

SPOT_CHECKS = [
    (1, re.compile(r'opening address', re.I)),
    (3, re.compile(r'organizational hierarchy', re.I)),
    (14, re.compile(r'speech 1', re.I)),
    (21, re.compile(r'timer.{0,3}s report & voting for best speaker', re.I)),
    (40, re.compile(r'thank|closing|president', re.I)),
]


def slide_text(slide):
    out = []
    for el in slide.get('pageElements', []):
        for sh in [el.get('shape')] + [c.get('shape') for c in el.get('elementGroup', {}).get('children', []) or []]:
            if not sh:
                continue
            for te in sh.get('text', {}).get('textElements', []):
                tr = te.get('textRun')
                if tr:
                    out.append(tr.get('content', ''))
    return ' '.join(out)


def main():
    svc = get_service()
    deck = svc.presentations().get(presentationId=MEETING_DECK_ID).execute()
    slides = deck['slides']
    failures = []

    def check(cond, msg):
        if not cond:
            failures.append(msg)

    check(len(slides) == EXPECTED_SLIDES,
          f'deck must have exactly {EXPECTED_SLIDES} slides, found {len(slides)}')
    check('DEC7' in (deck.get('title') or ''),
          f'deck title must mention DEC7: {deck.get("title")!r}')

    empty, branded = [], 0
    for i, s in enumerate(slides, start=1):
        n_shapes = sum(1 for el in s.get('pageElements', []) if 'shape' in el)
        has_img = any('image' in el for el in s.get('pageElements', []))
        # descend into groups too
        for el in s.get('pageElements', []):
            for child in el.get('elementGroup', {}).get('children', []) or []:
                if 'shape' in child:
                    n_shapes += 1
                if 'image' in child:
                    has_img = True
        if has_img:
            branded += 1
        if not has_img and n_shapes == 0:
            empty.append(i)
    check(not empty, f'completely empty slides: {empty}')
    check(branded >= 30,
          f'branding images on only {branded}/{len(slides)} slides - template formatting missing')

    for num, rx in SPOT_CHECKS:
        check(rx.search(slide_text(slides[num - 1])) is not None,
              f'slide {num} failed template spot-check')

    all_text = ' '.join(slide_text(s) for s in slides)
    required = ['Joseph Samir', 'Edwin Antoni', 'Enare Erim', 'Cathy Ninen',
                'Bipin Pappachan', 'Lina Jurgile', 'Azeeza Khan',
                'Sabari Vas Lagupudi', 'Leka Krishnan', 'Ashley Li', 'ACHA NIKE',
                'Silvia Farina', 'Goker Tercan', 'Jayshree Nair',
                'The power of ordinary things', 'Family Heirloom',
                'Inessa Harutyunyan', 'ineffable', 'Am I rich or wealthy']
    for name in required:
        check(name in all_text, f'missing: {name}')
    check('Sabari vas Lagupudi' not in all_text,
          'old evaluator stamp (lowercase vas) still present - run the evaluator fix')

    if failures:
        print(f'FAIL: {len(failures)} problem(s):')
        for f in failures:
            print('  -', f)
        sys.exit(1)
    print(f'ALL GREEN: formatting gate passed ({len(slides)} slides, '
          f'{branded} branded, all spot-checks and names present).')


if __name__ == '__main__':
    main()
