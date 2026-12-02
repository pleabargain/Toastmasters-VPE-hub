"""Q3: QR VALIDITY - decode every QR image and validate its link.

For each expected QR slide:
  - slides 15/17/19 (speaker feedback): decoded URL must be
    https://wa.me/<full international number>?text=... and the number must
    be the SPEAKER_PHONES entry for THAT slide's speaker.
  - slides 20/24/30 (vote forms): decoded URL must be a reachable Google
    Form (HTTP 200) whose page title names the same award as the slide.

Decoding: zxing-cpp (robust), cv2.QRCodeDetector as fallback.
Run preflight.py first. Deps: opencv-python-headless, zxing-cpp.
"""
import re
import sys
import urllib.request

from client import get_service, MEETING_DECK_ID

try:
    import cv2
except ImportError:
    cv2 = None
try:
    import zxingcpp
except ImportError:
    zxingcpp = None

QR_SLIDES = [15, 17, 19, 20, 24, 30]
FEEDBACK_EXPECT = {  # slide -> (speaker, full international number)
    15: ('Leka Krishnan', '971529486066'),
    17: ('Ashley Li', '971585755296'),
    19: ('Acha Nike', '971585823939'),
}
WA_RX = re.compile(r'^https://wa\.me/(971\d{9})\?text=.+')
FORM_RX = re.compile(r'^https://docs\.google\.com/forms/d/e/[\w-]+/viewform')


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


def qr_elements(slide):
    """Square images in QR size range, effective size after transform."""
    for e in slide.get('pageElements', []):
        if 'image' not in e:
            continue
        w = e['size']['width']['magnitude'] * e['transform'].get('scaleX', 1)
        h = e['size']['height']['magnitude'] * e['transform'].get('scaleY', 1)
        if abs(w - h) <= 20000 and 3000000 <= w <= 6000000:
            yield e


def decode_qr(image_url):
    """Download the QR image and return its decoded text ('' on failure)."""
    import numpy as np
    data = urllib.request.urlopen(image_url).read()
    arr = np.frombuffer(data, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if zxingcpp is not None:
        for r in zxingcpp.read_barcodes(img):
            return r.text
    text, _, _ = cv2.QRCodeDetector().detectAndDecode(img)
    return text


def http_ok(url):
    for method in ('HEAD', 'GET'):
        try:
            req = urllib.request.Request(url, method=method,
                                         headers={'User-Agent': 'Mozilla/5.0'})
            if urllib.request.urlopen(req, timeout=15).status == 200:
                return True
        except Exception:
            continue
    return False


def form_title(url):
    html = urllib.request.urlopen(
        urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}),
        timeout=15).read().decode('utf-8', 'replace')
    m = re.search(r'<title>(.*?)</title>', html, re.S)
    return m.group(1).strip() if m else ''


def run(deck, report=print):
    if cv2 is None:
        return ['Q3: opencv not installed - cannot decode QRs (pip install opencv-python-headless)']
    failures = []
    for num in QR_SLIDES:
        slide = deck['slides'][num - 1]
        qrs = list(qr_elements(slide))
        if len(qrs) != 1:
            failures.append(f'Q3: slide {num}: expected exactly 1 QR image, found {len(qrs)}')
            continue
        url = decode_qr(qrs[0]['image']['contentUrl'])
        report(f'slide {num}: decoded -> {url[:70]}{"..." if len(url) > 70 else ""}')
        if not url:
            failures.append(f'Q3: slide {num}: QR could not be decoded')
            continue

        if num in FEEDBACK_EXPECT:
            speaker, phone = FEEDBACK_EXPECT[num]
            m = WA_RX.match(url)
            if not m:
                failures.append(f'Q3: slide {num}: decoded URL is not a valid '
                                f'wa.me international link: {url[:60]!r}')
            elif m.group(1) != phone:
                failures.append(f'Q3: slide {num}: QR points to {m.group(1)} '
                                f'but this slide is {speaker} ({phone})')
            elif not http_ok(url.split('?')[0]):
                failures.append(f'Q3: slide {num}: wa.me link not reachable: {url[:60]}')
        else:
            if not FORM_RX.match(url):
                failures.append(f'Q3: slide {num}: decoded URL is not a Google '
                                f'Form viewform link: {url[:60]!r}')
                continue
            if not http_ok(url):
                failures.append(f'Q3: slide {num}: form link not reachable (HTTP != 200)')
                continue
            title = form_title(url)
            slide_txt = ' '.join(shape_text(sh) for _, sh in shapes(slide))
            topics = [w for w in ('Best Speaker', 'Best Evaluator',
                                  'Best Table Topics') if w.lower() in slide_txt.lower()]
            if not title:
                failures.append(f'Q3: slide {num}: form page has no title')
            elif topics and topics[0].lower() not in title.lower():
                failures.append(f'Q3: slide {num}: form title {title!r} does not '
                                f'match the slide topic {topics[0]!r}')
    return failures


if __name__ == '__main__':
    svc = get_service()
    deck = svc.presentations().get(presentationId=MEETING_DECK_ID).execute()
    fails = run(deck)
    if fails:
        print(f'FAIL: {len(fails)} QR problem(s):')
        for f in fails:
            print('  -', f)
        sys.exit(1)
    print('QR VALIDITY: all 6 QRs decode and point to the correct, reachable targets.')
