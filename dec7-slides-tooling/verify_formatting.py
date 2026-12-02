"""Formatting verification for the DEC7 meeting deck (unit-test gate).

Mirrors the Apps Script testDeckInvariants() gate. Every check prints a
precise failure message naming the slide/shape. Run preflight.py first.

Tests (see TEST_PLAN.md for the full catalogue):
  G1  exactly 40 slides
  G2  deck title contains DEC7
  G3  no completely empty slides
  G4  >= 30 slides carry branding images
  G5  template spot-checks on known slides
  G6  required names/titles present, old evaluator stamp absent
  T1  speech title boxes: 'Speech Title:' paragraph then title paragraph
  T2  speech titles in Title Case everywhere (no sentence-case copies)
  T3  role label and role taker share the same font size (merged boxes)
  Q1  exactly one square QR image on each expected QR slide
  Q2  WhatsApp numbers in the deployed Code.js are full international format
"""
import re
import sys
from pathlib import Path

from client import get_service, MEETING_DECK_ID, EXPECTED_SLIDES

SPOT_CHECKS = [
    (1, re.compile(r'opening address', re.I)),
    (3, re.compile(r'organizational hierarchy', re.I)),
    (14, re.compile(r'speech 1', re.I)),
    (38, re.compile(r'thank|closing|president', re.I)),
]

TITLE_BOXES = {14: 'The Power of Ordinary Things', 16: 'Family Heirloom', 18: None}
QR_SLIDES = [15, 17, 19, 20, 23, 29]  # 3 feedback + 3 vote QRs
ROLE_BOX_RX = [
    re.compile(r'president.*inessa|inessa.*president', re.I | re.S),
    re.compile(r'toastmaster of the day.*sabari|sabari.*toastmaster of the day', re.I | re.S),
    re.compile(r'tmod wrap.*sabari|sabari.*tmod wrap', re.I | re.S),
]


def shapes(slide):
    for el in slide.get('pageElements', []):
        sh = el.get('shape')
        if sh:
            yield el['objectId'], sh
        for c in el.get('elementGroup', {}).get('children', []) or []:
            if c.get('shape'):
                yield el['objectId'] + '/' + c.get('objectId', ''), c['shape']


def shape_text(sh):
    return ''.join(te.get('textRun', {}).get('content', '')
                   for te in sh.get('text', {}).get('textElements', []))


def shape_paragraphs(sh):
    """Return the text of each paragraph in order.

    In the Slides API a paragraphMarker appears at the START of its
    paragraph, carrying [startIndex, endIndex) for the whole paragraph."""
    tes = sh.get('text', {}).get('textElements', [])
    markers = [(te.get('startIndex', 0), te['endIndex'])
               for te in tes if 'paragraphMarker' in te]
    runs = [(te.get('startIndex', 0), te['endIndex'],
             te.get('textRun', {}).get('content', ''))
            for te in tes if 'textRun' in te]
    paras = []
    for ms, me in markers:
        paras.append(''.join(c for s, e, c in runs if s >= ms and e <= me))
    if runs and not markers:
        paras.append(''.join(c for _, _, c in runs))
    return paras


def slide_text(slide):
    return ' '.join(shape_text(sh) for _, sh in shapes(slide))


def font_sizes(sh):
    out = []
    for te in sh.get('text', {}).get('textElements', []):
        st = te.get('textRun', {}).get('style', {})
        fs = st.get('fontSize', {}).get('magnitude')
        if fs:
            out.append(fs)
    return out


def check_wa_numbers():
    """Q2: every phone in the deployed Apps Script phone map is a full
    international number (leading +, >= 11 digits)."""
    failures = []
    code = Path(__file__).with_name('appsscript') / 'Code.js'
    if not code.exists():
        return ['appsscript/Code.js missing - cannot test WA numbers']
    src = code.read_text(encoding='utf-8')
    for name, num in re.findall(r"'([^']+)':\s*'(\+?[\d][\d\s]+)'", src):
        digits = re.sub(r'\D', '', num)
        # wa.me links carry digits only; full international = UAE 971 + 9 digits
        if not re.fullmatch(r'971\d{9}', digits):
            failures.append(f'WA number for {name} is not full international '
                            f'(want 971 + 9 digits, wa.me format): {num!r}')
    return failures


FORM_IDS = {
    'Best Speaker': '1FAIpQLSedVyfrmJxmV2j3e9TGHH2FB6YoDkh1T9IIqObxqhQYXGBshw',
    'Best Evaluator': '1FAIpQLSfs-vSZkWivX3-HFDY9dc_AAp368ndiRN-u3H128CaxXtHDnA',
    'Best Table Topics': '1FAIpQLSecMQNY6GeDVtPnNVzZpqpGLkBTOTkj26s2-GpiiO0uN1kglQ',
}


def form_choices(form_id):
    """Candidate labels from the form's public page (no Forms API needed).

    Google Forms embeds the choices as escaped JSON in data-params, e.g.
    ...[[1648419951,[["Goker Tercan"],["Silvia Farina"]],true...
    Returns (extracted_choices, unescaped_page) - the page is used for
    presence checks because it contains the choice labels verbatim."""
    import html as html_mod
    import urllib.request
    url = f'https://docs.google.com/forms/d/e/{form_id}/viewform'
    page = urllib.request.urlopen(
        urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}),
        timeout=20).read().decode('utf-8', 'replace')
    unescaped = html_mod.unescape(page)
    m = re.search(r'\[\[\d+,\[(\[\["[^"]+"\](?:,\["[^"]+"\])*)\],true', unescaped)
    choices = re.findall(r'\["([^"]+)"\]', m.group(1)) if m else []
    return choices, unescaped


def main():
    svc = get_service()
    deck = svc.presentations().get(presentationId=MEETING_DECK_ID).execute()
    slides = deck['slides']
    failures = []

    def check(cond, msg):
        if not cond:
            failures.append(msg)

    # --- Formatting gate G1-G6 ---
    check(len(slides) == EXPECTED_SLIDES,
          f'G1: deck must have exactly {EXPECTED_SLIDES} slides, found {len(slides)}')
    check('DEC7' in (deck.get('title') or ''),
          f'G2: deck title must mention DEC7: {deck.get("title")!r}')
    empty = [i for i, s in enumerate(slides, 1)
             if not any(True for _ in shapes(s))
             and not any('image' in e for e in s.get('pageElements', []))]
    check(not empty, f'G3: completely empty slides: {empty}')
    branded = sum(1 for s in slides if any('image' in e for e in s.get('pageElements', [])))
    check(branded >= 30, f'G4: branding images on only {branded}/{len(slides)} slides')
    for num, rx in SPOT_CHECKS:
        check(rx.search(slide_text(slides[num - 1])),
              f'G5: slide {num} failed template spot-check')
    all_text = ' '.join(slide_text(s) for s in slides)
    all_text = all_text.replace('\u00a0', ' ')  # NBSP inside names reads as the same name
    required = ['Joseph Samir', 'Edwin Antoni', 'Enare Erim', 'Cathy Ninen',
                'Bipin Pappachan', 'Lina Jurgile', 'Azeeza Khan',
                'Sabari Vas Lagupudi', 'Leka Krishnan', 'Ashley Li', 'Acha Nike',
                'Silvia Farina', 'Goker Tercan', 'Jayshree Nair',
                'The Power of Ordinary Things', 'Family Heirloom',
                'Inessa Harutyunyan', 'ineffable', 'Am I rich or wealthy']
    for name in required:
        check(name in all_text, f'G6: missing: {name}')
    check('Sabari vas Lagupudi' not in all_text, 'G6: old evaluator stamp (lowercase vas) present')
    check('The power of ordinary things' not in all_text,
          'T2: sentence-case copy of Speech 1 title still present')

    # --- T1: speech title layout: 'Speech Title:' paragraph, then title ---
    for num, title in TITLE_BOXES.items():
        slide = slides[num - 1]
        box = next((sh for _, sh in shapes(slide)
                    if shape_text(sh).startswith('Speech Title:')), None)
        if box is None:
            failures.append(f'T1: slide {num} has no "Speech Title:" box')
            continue
        paras = [p.strip() for p in shape_paragraphs(box)]
        check(paras[0] == 'Speech Title:', f'T1: slide {num} paragraph 1 is {paras[0]!r}, want "Speech Title:"')
        if title:
            check(len(paras) >= 2 and paras[1] == title,
                  f'T1: slide {num} title paragraph is {paras[1:2]!r}, want {title!r} on its own line')
        else:
            check(len(paras) >= 2, f'T1: slide {num} needs a title paragraph (title unknown)')

    # --- T3: role label and role taker share the same font size ---
    for num, slide in enumerate(slides, 1):
        for oid, sh in shapes(slide):
            text = shape_text(sh)
            is_role_box = (num in (14, 16, 18) and re.search(r'speech \d', text, re.I)) \
                or any(rx.search(text) for rx in ROLE_BOX_RX)
            if not is_role_box:
                continue
            sizes = font_sizes(sh)
            if len(sizes) > 1:
                check(max(sizes) == min(sizes),
                      f'T3: slide {num} shape {oid}: role/name font sizes differ '
                      f'({sorted(set(sizes))}) in {text[:40]!r}')

    # --- Q1: exactly one square QR image on each expected slide ---
    # Effective size = base size x transform scale (350pt QR = 4,445,000 EMU;
    # the club logo is ~2.08M x 1.73M EMU and non-square, so it is excluded).
    for num in QR_SLIDES:
        slide = slides[num - 1]
        qrs = []
        for e in slide.get('pageElements', []):
            if 'image' not in e:
                continue
            w = e.get('size', {}).get('width', {}).get('magnitude', 0) \
                * e.get('transform', {}).get('scaleX', 1)
            h = e.get('size', {}).get('height', {}).get('magnitude', 0) \
                * e.get('transform', {}).get('scaleY', 1)
            if abs(w - h) <= 20000 and 3000000 <= w <= 6000000:
                qrs.append(e['objectId'])
        check(len(qrs) == 1, f'Q1: slide {num} expected exactly 1 square QR, found {len(qrs)}')

    # --- V1: vote slides list their candidates (NBSP-normalized) ---
    vote20 = slide_text(slides[19]).replace('\u00a0', ' ')
    vote30 = slide_text(slides[28]).replace('\u00a0', ' ')  # slide 29 after deletions
    for n in ['Leka Krishnan', 'Ashley Li', 'Acha Nike']:
        check(n in vote20, f'V1: slide 20 (Best Speaker vote) missing candidate: {n}')
    for n in ['Goker Tercan', 'Silvia Farina', 'Jayshree Nair']:
        check(n in vote30, f'V1: slide 29 (Best Evaluator vote) missing candidate: {n}')
    check('Sabari vas Lagupudi' not in vote30,
          'V1: slide 30 still lists Sabari vas Lagupudi as evaluator candidate')

    # --- N1: name casing - every occurrence uses the exact canonical form ---
    CANONICAL_NAMES = [
        'Joseph Samir', 'Edwin Antoni', 'Enare Erim', 'Cathy Ninen',
        'Bipin Pappachan', 'Lina Jurgile', 'Azeeza Khan',
        'Sabari Vas Lagupudi', 'Leka Krishnan', 'Ashley Li', 'Acha Nike',
        'Silvia Farina', 'Goker Tercan', 'Jayshree Nair',
        'Inessa Harutyunyan', 'Harsh Srivastava']
    for name in CANONICAL_NAMES:
        rx = re.compile(re.escape(name), re.I)
        occurrences = rx.findall(all_text)
        exact = all_text.count(name)
        if len(occurrences) != exact:
            wrong = sorted({m for m in occurrences if m != name})
            failures.append(f'N1: "{name}" appears with wrong casing '
                            f'(sentence-case/lowercase variant): {wrong}')

    # --- L1: LINE INTEGRITY - candidate names use non-breaking spaces so a
    #     name can never wrap across two lines (breaks only at separators) ---
    raw20 = slide_text(slides[19])
    raw30 = slide_text(slides[28])
    for name in ['Leka Krishnan', 'Ashley Li', 'Acha Nike']:
        check(name.replace(' ', '\u00a0') in raw20,
              f'L1: slide 20 name "{name}" is not NBSP-protected - it can split across lines')
    for name in ['Goker Tercan', 'Silvia Farina', 'Jayshree Nair']:
        check(name.replace(' ', '\u00a0') in raw30,
              f'L1: slide 29 name "{name}" is not NBSP-protected - it can split across lines')

    # --- Q2: WhatsApp numbers full international format ---
    failures.extend(check_wa_numbers())

    # --- F1: VOTE FORM CANDIDATES - every evaluator/speaker must be a choice
    #     on the form behind the QR (read from the form's public page) ---
    form_expect = {
        'Best Speaker': (['Leka Krishnan', 'Ashley Li', 'Acha Nike'], []),
        'Best Evaluator': (['Goker Tercan', 'Silvia Farina', 'Jayshree Nair'],
                           ['Sabari vas Lagupudi']),
    }
    for award, (wanted, forbidden) in form_expect.items():
        choices, page = form_choices(FORM_IDS[award])
        listed = set(choices) if choices else set()
        # Presence on the page counts as listed (labels appear verbatim).
        listed |= {n for n in wanted + forbidden if n in page}
        print(f'F1: {award} form choices: {sorted(listed)}')
        for name in wanted:
            check(name in listed,
                  f'F1: {award} form is missing candidate: {name}')
        for name in forbidden:
            check(name not in listed,
                  f'F1: {award} form still lists {name} - run the candidate refresh')

    # --- Q3: QR VALIDITY - decode every QR and validate its target ---
    try:
        import test_qr_validity
        qr_failures = test_qr_validity.run(deck, report=lambda m: None)
        failures.extend(qr_failures)
        print(f'Q3: QR validity checked ({len(test_qr_validity.QR_SLIDES)} QRs decoded)')
    except ImportError:
        print('Q3: SKIPPED - opencv/zxing not installed (pip install opencv-python-headless zxing-cpp)')

    if failures:
        print(f'FAIL: {len(failures)} problem(s):')
        for f in failures:
            print('  -', f)
        sys.exit(1)
    print(f'ALL GREEN: gate passed ({len(slides)} slides, {branded} branded; '
          f'title layout, font sizes, QR count, WA number format all verified).')


if __name__ == '__main__':
    main()
