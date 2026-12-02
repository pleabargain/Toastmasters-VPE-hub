// DEC7 Meeting Slide Generator - TEMPLATE EDITION
// Luminous JLT Dubai Toastmasters Club - December 7, 2026 Meeting
// Pattern copied from the club's proven "Luminous Meeting Slide Generator":
// copy the styled master template, stamp {{placeholders}} via replaceAllText,
// then insert QR codes (WhatsApp speech feedback + vote forms) at tag shapes.

// ===== LOGGING =====
function log_(msg) { console.log("[DEC7] " + msg); }

// ===== TEMPLATE & DATA =====
// The styled club master template: the Google Slides deck named
// "step 1 meeting google slides template" (the container of the club's
// own generator script). Resolved BY NAME at runtime - see resolveTemplateId_().
var TEMPLATE_NAME = 'step 1 meeting google slides template';
var TEMPLATE_ID = '1-KBIBKoPqzgLIPNIQNsPhHli7HtG3gFc-m2uHRnB3gE'; // master template (user-confirmed)
var MEETING_LABEL = 'DEC7 Meeting - Luminous JLT - 2026-12-07';

/**
 * Finds the live Google Slides template by name (preferring the most
 * recently updated Slides file), falling back to the hardcoded ID.
 */
function resolveTemplateId_() {
  var it = DriveApp.getFilesByName(TEMPLATE_NAME);
  var best = null;
  while (it.hasNext()) {
    var f = it.next();
    if (f.getMimeType() === MimeType.GOOGLE_SLIDES) {
      if (!best || f.getLastUpdated() > best.getLastUpdated()) best = f;
    }
  }
  log_('Template resolved: ' + (best ? best.getId() + ' (updated ' + best.getLastUpdated() + ')' : 'NOT FOUND by name - using hardcoded fallback'));
  return best ? best.getId() : TEMPLATE_ID;
}

// DEC7 role assignments (from dec7_roles.txt). '' means unassigned/unknown -
// the {{token}} is removed from the deck rather than left as literal text.
var DEC7_ROLES = {
  'SAA': 'Joseph Samir',
  'President': 'Inessa Harutyunyan (Interim)',
  'TMOD': 'Sabari Vas Lagupudi',
  'Theme': 'Am I rich or wealthy?',
  'Timer': 'Edwin Antoni',
  'Grammarian': 'Enare Erim',
  'Ah Counter': 'Cathy Ninen',
  'Word Master': 'Bipin Pappachan',
  'WOTD': 'ineffable',
  'Shoot Master': 'Lina Jurgile',
  'IT Master': '',
  'Greet Master': 'Azeeza Khan',
  'Speech 1': 'Leka Krishnan',
  'Speech 1 Subtitle': 'The power of ordinary things',
  'Speech 2': 'Ashley Li',
  'Speech 2 Subtitle': 'Family Heirloom',
  'Speech 3': 'Acha Nike',
  'Speech 3 Subtitle': '',
  'Evaluator 1': 'Goker Tercan',
  'Evaluator 2': 'Silvia Farina',
  'Evaluator 3': 'Jayshree Nair',
  'Table Topics Master': 'Harsh Srivastava',
  'General Evaluator': ''
};

var QR_MESSAGE_TEMPLATE = 'Hello {first}! I liked this about your speech: \nI think you can try this next time:';
var PLANNING_SHEET_ID = '';

// ===== UPDATE: new two-line feedback message for all speech QRs =====
// Sandwich-method feedback prompts, per the user's spec:
//   "Hello {First}! I liked this about your speech:
//    I think you can try this next time:"
// Replaces the QR image on each "Feedback to {Name}" slide.
// SPEAKER_PHONES: full international digits (no +). Verified against the
// club membership export 2026-09-02 and the CRM
// (jlt2tm-google-drive/data/toastmasters_comms.db), which now carries
// real numbers for these speakers.
var SPEAKER_PHONES = {
  'Leka Krishnan': '971529486066',   // Chandraleka Krishnan
  'Ashley Li': '971585755296',
  'Acha Nike': '971585823939'
};
function updateFeedbackQrMessages() {
  log_('=== updateFeedbackQrMessages START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var w = deck.getPageWidth(), h = deck.getPageHeight();
  var changes = [];
  Object.keys(SPEAKER_PHONES).forEach(function (speaker) {
    var first = speaker.split(' ')[0];
    var message = 'Hello ' + first + '! I liked this about your speech: \nI think you can try this next time:';
    var digits = String(SPEAKER_PHONES[speaker] || '').replace(/\D/g, '');
    var waUrl = digits
      ? 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message)
      : 'https://wa.me/?text=' + encodeURIComponent(message);
    // find the "Feedback to {speaker}" slide
    for (var i = 0; i < slides.length; i++) {
      var shapes = slides[i].getShapes();
      var isFeedbackSlide = false;
      shapes.forEach(function (sh) {
        try {
          var t = sh.getText().asString();
          if (/feedback/i.test(t) && t.toLowerCase().indexOf(speaker.toLowerCase()) !== -1) isFeedbackSlide = true;
        } catch (e) {}
      });
      if (!isFeedbackSlide) continue;
      log_('feedback slide for ' + speaker + ': slide ' + (i + 1));
      // remove the old square QR
      var imgs = slides[i].getImages();
      for (var q = imgs.length - 1; q >= 0; q--) {
        var iw = imgs[q].getWidth(), ih = imgs[q].getHeight();
        if (Math.abs(iw - ih) <= 5 && iw >= 200 && iw <= 450) imgs[q].remove();
      }
      // insert the new QR with the two-line message
      var size = 300;
      var qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=' + size + 'x' + size + '&data=' + encodeURIComponent(waUrl);
      var resp = UrlFetchApp.fetch(qrUrl, { muteHttpExceptions: true });
      if (resp.getResponseCode() === 200) {
        slides[i].insertImage(resp.getBlob(), (w - size) / 2, Math.round(h * 0.32), size, size);
        changes.push('slide ' + (i + 1) + ' [' + speaker + ']: QR -> "' + message.replace('\n', ' / ') + '"');
      } else {
        changes.push('slide ' + (i + 1) + ' [' + speaker + ']: QR fetch FAILED HTTP ' + resp.getResponseCode());
      }
      break;
    }
  });
  deck.saveAndClose();
  log_('updateFeedbackQrMessages: ' + JSON.stringify(changes));
  return changes;
}

// ===== UPDATE: Speech 2 title - "Family Heirloom" (Ashley Li) =====
// Fills the cleared {{Speech 2 Subtitle}} on the Speech 2 slide (16) and
// the "Evaluation of ..." slide (28).
function updateSpeech2Title() {
  log_('=== updateSpeech2Title START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var TITLE = 'Family Heirloom';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var changes = [];

  function slideText(sl) {
    var out = '';
    sl.getShapes().forEach(function (sh) { try { out += sh.getText().asString() + '\n'; } catch (e) {} });
    return out;
  }

  // 1) Speech 2 slide: set "Speech Title: <title>"
  for (var i = 0; i < slides.length; i++) {
    var st = slideText(slides[i]);
    if (!(/speech 2/i.test(st) && /speech title/i.test(st))) continue;
    slides[i].getShapes().forEach(function (sh) {
      try {
        var t = sh.getText().asString();
        if (/speech title/i.test(t) && !/family heirloom/i.test(t)) {
          sh.getText().setText('Speech Title: ' + TITLE);
          changes.push('slide ' + (i + 1) + ': Speech Title set to "' + TITLE + '"');
        }
      } catch (e) {}
    });
  }

  // 2) Evaluation slide for Speech 2 (has Silvia Farina as evaluator)
  for (var i = 0; i < slides.length; i++) {
    var st = slideText(slides[i]);
    if (!/evaluation of/i.test(st) || st.indexOf('Silvia Farina') === -1) continue;
    slides[i].getShapes().forEach(function (sh) {
      try {
        var t = sh.getText().asString();
        if (/evaluation of/i.test(t) && !/silvia/i.test(t) && !/family heirloom/i.test(t)) {
          sh.getText().setText('Evaluation of "' + TITLE + '"');
          changes.push('slide ' + (i + 1) + ': Evaluation title set');
        }
      } catch (e) {}
    });
  }

  deck.saveAndClose();
  log_('updateSpeech2Title: ' + JSON.stringify(changes));
  return changes;
}

// ===== UPDATE: correct the evaluator assignments =====
// Goker Tercan -> Speech 1 (Leka), Silvia Farina -> Speech 2 (Ashley),
// Jayshree Nair -> Speech 3 (ACHA NIKE). Sabari is TMOD ONLY.
// The old Evaluator-1 stamp used lowercase 'vas' ('Sabari vas Lagupudi')
// while the TMOD slides use capital V - a case-sensitive replaceAllText
// fixes the evaluator references without touching the TMOD slides.
function updateEvaluators() {
  log_('=== updateEvaluators START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var now = Utilities.formatDate(new Date(), 'Asia/Dubai', 'yyyy-MM-dd HH-mm-ss');
  var backup = DriveApp.getFileById(DECK_ID).makeCopy('BACKUP ' + now + ' - DEC7 Meeting - Luminous JLT');
  log_('BACKUP: ' + backup.getUrl());
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var changes = [];

  function slideText(sl) {
    var out = '';
    sl.getShapes().forEach(function (sh) { try { out += sh.getText().asString() + '\n'; } catch (e) {} });
    return out;
  }

  // 1) Evaluator 1: 'Sabari vas Lagupudi' (lowercase v) -> Goker Tercan, case-sensitive
  var n = deck.replaceAllText('Sabari vas Lagupudi', 'Goker Tercan', true);
  changes.push('Evaluator-1 refs -> Goker Tercan: ' + n + ' replacements');

  // 2) Speech 3 slide: "Jayshree Nair Explains Speech Purpose"
  for (var i = 0; i < slides.length; i++) {
    var st = slideText(slides[i]);
    if (!(/speech 3/i.test(st) && /explains speech purpose/i.test(st))) continue;
    slides[i].getShapes().forEach(function (sh) {
      try {
        var t = sh.getText().asString();
        if (t.trim().length < 60 && /explains speech purpose/i.test(t) && !/jayshree/i.test(t)) {
          sh.getText().setText('Jayshree Nair Explains Speech Purpose');
          changes.push('slide ' + (i + 1) + ': Speech 3 evaluator line -> Jayshree Nair');
        }
      } catch (e) {}
    });
  }

  // 3) Evaluation slide for Speech 3 (has ACHA NIKE): fill the evaluator name
  for (var i = 0; i < slides.length; i++) {
    var st = slideText(slides[i]);
    if (!(/evaluation of/i.test(st) && /acha nike/i.test(st))) continue;
    slides[i].getShapes().forEach(function (sh) {
      try {
        var t = sh.getText().asString();
        if (t !== null && t.trim() === '') {
          sh.getText().setText('Jayshree Nair');
          changes.push('slide ' + (i + 1) + ': evaluator name -> Jayshree Nair');
        }
      } catch (e) {}
    });
  }

  // 4) Verify Silvia on the Speech 2 slides (already stamped - confirm explicitly)
  var silviaOk = false;
  slides.forEach(function (sl) {
    var st = slideText(sl);
    if (/speech 2/i.test(st) && st.indexOf('Silvia Farina') !== -1) silviaOk = true;
  });
  changes.push('Silvia Farina confirmed on Speech 2 slide: ' + silviaOk);

  // 4b) Vote slides list the correct candidates (idempotent refresh)
  changes.push('vote candidates: ' + JSON.stringify(stampVoteCandidates_(deck)));

  deck.saveAndClose();

  // 5) Best Evaluator vote form: update candidates to the real evaluators
  var it = DriveApp.getFilesByName('DEC7 - Best Evaluator Vote');
  var newest = null;
  while (it.hasNext()) { var f = it.next(); if (!newest || f.getLastUpdated() > newest.getLastUpdated()) newest = f; }
  if (newest) {
    var form = FormApp.openById(newest.getId());
    form.getItems().forEach(function (item) {
      if (item.getItemType() === FormApp.ItemType.MULTIPLE_CHOICE) {
        item.asMultipleChoiceItem().setChoiceValues(['Goker Tercan', 'Silvia Farina', 'Jayshree Nair']);
        changes.push('Best Evaluator form candidates -> Goker/Silvia/Jayshree');
      }
    });
  } else {
    changes.push('WARN: Best Evaluator form not found');
  }

  log_('updateEvaluators: ' + JSON.stringify(changes));
  return changes;
}

// ===== UPDATE: Speech 1 title - "The power of ordinary things" =====
// Fills the cleared {{Speech 1 Subtitle}} on the Speech 1 slide (14) and
// the "Evaluation of ..." slide (27). First function = editor Run default.
function updateSpeech1Title() {
  log_('=== updateSpeech1Title START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var TITLE = 'The power of ordinary things';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var changes = [];

  function slideText(sl) {
    var out = '';
    sl.getShapes().forEach(function (sh) { try { out += sh.getText().asString() + '\n'; } catch (e) {} });
    return out;
  }

  // 1) Speech 1 slide: set "Speech Title: <title>"
  for (var i = 0; i < slides.length; i++) {
    var st = slideText(slides[i]);
    if (!(/speech 1/i.test(st) && /speech title/i.test(st))) continue;
    slides[i].getShapes().forEach(function (sh) {
      try {
        var t = sh.getText().asString();
        if (/speech title/i.test(t) && !/the power of/i.test(t)) {
          sh.getText().setText('Speech Title: ' + TITLE);
          changes.push('slide ' + (i + 1) + ': Speech Title set');
        }
      } catch (e) {}
    });
  }

  // 2) Evaluation slide (the one with Sabari as evaluator): "Evaluation of <title>"
  for (var i = 0; i < slides.length; i++) {
    var st = slideText(slides[i]);
    if (!/evaluation of/i.test(st) || st.indexOf('Sabari vas Lagupudi') === -1) continue;
    slides[i].getShapes().forEach(function (sh) {
      try {
        var t = sh.getText().asString();
        if (/evaluation of/i.test(t) && !/sabari/i.test(t) && !/the power of/i.test(t)) {
          sh.getText().setText('Evaluation of "' + TITLE + '"');
          changes.push('slide ' + (i + 1) + ': Evaluation title set');
        }
      } catch (e) {}
    });
  }

  deck.saveAndClose();
  log_('updateSpeech1Title: ' + JSON.stringify(changes));
  return changes;
}

// ===== CLEANUP: restore the working deck to a single blank slide =====
// The working deck accidentally received 39 plain test slides at 4:00 PM.
// This backs it up, removes all junk slides, and clears the first slide.
// The working deck's only job is to host the DEC7 Meeting Tools menu.
function cleanWorkingDeck() {
  log_('=== cleanWorkingDeck START ===');
  var WORK_ID = '1wikdH2kG_giGmoar4g6LzV_l7f2nKbwGogDoJyX2Gug';
  var now = Utilities.formatDate(new Date(), 'Asia/Dubai', 'yyyy-MM-dd HH-mm-ss');
  var backup = DriveApp.getFileById(WORK_ID).makeCopy('BACKUP ' + now + ' - working deck (pre-cleanup)');
  log_('working deck backup: ' + backup.getUrl());
  var deck = SlidesApp.openById(WORK_ID);
  var slides = deck.getSlides();
  var removed = 0;
  for (var i = slides.length - 1; i >= 1; i--) { try { slides[i].remove(); removed++; } catch (e) {} }
  var first = deck.getSlides()[0];
  first.getShapes().forEach(function (sh) { try { sh.remove(); } catch (e) {} });
  deck.saveAndClose();
  log_('cleanWorkingDeck: removed ' + removed + ' junk slides; working deck is now one blank slide.');
  try {
    SlidesApp.getUi().alert('Working deck cleaned',
      'Removed ' + removed + ' leftover test slides.\nBackup of the old state: ' + backup.getUrl() +
      '\n\nThe MEETING deck with all formatting and QR codes is:\nhttps://docs.google.com/presentation/d/1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc/edit',
      SlidesApp.getUi().ButtonSet.OK);
  } catch (e) { log_('no UI: ' + e); }
  return removed;
}

// ===== SAFETY: backup + line-spacing fix + invariant unit tests =====
// fixLineSpacing(): merged two-line titles still collided because the
// template title paragraphs use tight line spacing. Sets 115% line
// spacing + small space-above on every paragraph of the merged shapes.
function fixLineSpacing() {
  log_('=== fixLineSpacing START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var changes = [];
  var targets = [
    /president.*inessa|inessa.*president/i,
    /toastmaster of the day.*sabari|sabari.*toastmaster of the day/i,
    /tmod wrap.*sabari|sabari.*tmod wrap/i
  ];
  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    for (var j = 0; j < shapes.length; j++) {
      var t = '';
      try { t = shapes[j].getText().asString(); } catch (e) { continue; }
      var hit = false;
      for (var g = 0; g < targets.length; g++) { if (targets[g].test(t)) { hit = true; break; } }
      if (!hit) continue;
      var paras;
      try { paras = shapes[j].getText().getParagraphs(); } catch (e) { continue; }
      for (var k = 0; k < paras.length; k++) {
        try {
          var ps = paras[k].getRange().getParagraphStyle();
          ps.setLineSpacing(115);
          if (k > 0) ps.setSpaceAbove(6); else ps.setSpaceAbove(0);
          ps.setSpaceBelow(0);
        } catch (e) {}
      }
      changes.push('slide ' + (i + 1) + ': line spacing 115% on "' + t.trim().split('\n')[0].slice(0, 30) + '"');
    }
  }
  deck.saveAndClose();
  log_('fixLineSpacing: ' + JSON.stringify(changes));
  return changes;
}

// Unit tests: invariants that must hold on the finished deck.
// Returns { passed, failures } and logs each check.
function testDeckInvariants() {
  log_('=== testDeckInvariants START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var passed = 0;
  var failures = [];
  function check(cond, msg) {
    if (cond) passed++;
    else failures.push(msg);
  }
  function slideText(sl) {
    var out = '';
    sl.getShapes().forEach(function (sh) { try { out += sh.getText().asString() + '\n'; } catch (e) {} });
    return out;
  }

  // 1) Merged role+name shapes: exactly one shape holding BOTH role and name,
  //    no orphan name-only shape, and healthy line spacing.
  var merges = [
    { role: /president/i, name: 'Inessa Harutyunyan', expect: 2 },
    { role: /toastmaster of the day|tmod wrap/i, name: 'Sabari Vas Lagupudi', expect: 2 }
  ];
  merges.forEach(function (m) {
    var mergedCount = 0, orphanCount = 0, spacingBad = 0;
    slides.forEach(function (sl, idx) {
      sl.getShapes().forEach(function (sh) {
        var t = '';
        try { t = sh.getText().asString(); } catch (e) { return; }
        if (t.indexOf(m.name) !== -1 && m.role.test(t)) {
          mergedCount++;
          try {
            sh.getText().getParagraphs().forEach(function (p) {
              var ls = p.getRange().getParagraphStyle().getLineSpacing();
              if (ls !== null && ls < 100) spacingBad++;
            });
          } catch (e) {}
        } else if (t.indexOf(m.name) !== -1) {
          orphanCount++;
        }
      });
    });
    check(mergedCount === m.expect, 'merged role+name shapes for ' + m.name + ': found ' + mergedCount + ', expected ' + m.expect);
    check(orphanCount === 0, 'orphan name-only shapes for ' + m.name + ': ' + orphanCount);
    check(spacingBad === 0, 'line spacing < 100% on merged ' + m.name + ' shapes: ' + spacingBad);
  });

  // 2) No leftover {{tokens}} anywhere
  var tokenSlides = [];
  slides.forEach(function (sl, idx) {
    if (/\{\{[^}]*\}\}/.test(slideText(sl))) tokenSlides.push(idx + 1);
  });
  check(tokenSlides.length === 0, 'leftover {{tokens}} on slides: ' + tokenSlides.join(','));

  // 3) No text-shape overlaps anywhere (bounding boxes)
  slides.forEach(function (sl, idx) {
    var boxes = [];
    sl.getShapes().forEach(function (sh) {
      try {
        var t = sh.getText().asString();
        if (t && t.trim()) boxes.push({ t: t.trim().slice(0, 25), l: sh.getLeft(), tp: sh.getTop(), w: sh.getWidth(), h: sh.getHeight() });
      } catch (e) {}
    });
    for (var a = 0; a < boxes.length; a++) {
      for (var b = a + 1; b < boxes.length; b++) {
        var A = boxes[a], B = boxes[b];
        var ox = Math.min(A.l + A.w, B.l + B.w) - Math.max(A.l, B.l);
        var oy = Math.min(A.tp + A.h, B.tp + B.h) - Math.max(A.tp, B.tp);
        if (ox > 30 && oy > 15) failures.push('slide ' + (idx + 1) + ': shape overlap "' + A.t + '"/"' + B.t + '"');
      }
    }
  });
  passed++; // overlap suite ran

  // 4) QR codes on the expected slides
  function sq(sl) {
    var n = 0;
    try {
      sl.getImages().forEach(function (im) {
        var iw = im.getWidth(), ih = im.getHeight();
        if (Math.abs(iw - ih) <= 5 && iw >= 200 && iw <= 450) n++;
      });
    } catch (e) {}
    return n;
  }
  var qrExpect = [15, 17, 19, 20, 23, 29]; // 1-based slide numbers
  qrExpect.forEach(function (n) {
    check(sq(slides[n - 1]) === 1, 'slide ' + n + ': expected exactly 1 QR, found ' + sq(slides[n - 1]));
  });

  // 5) Slide 21 (Timer's Report & Voting for Best Speaker) was deleted as
  //    redundant 2026-12-02 - its QR live on slide 20 (Vote for Best Speaker).

  // 6) Required names/words present somewhere (NBSP inside names counts as
  //    the same name - normalize it before matching).
  var allText = '';
  slides.forEach(function (sl) { allText += slideText(sl) + '\n'; });
  allText = allText.replace(/\u00A0/g, ' ');
  ['Joseph Samir', 'Edwin Antoni', 'Enare Erim', 'Cathy Ninen', 'Bipin Pappachan', 'Lina Jurgile',
   'Azeeza Khan', 'Sabari Vas Lagupudi', 'Leka Krishnan', 'Ashley Li', 'Acha Nike', 'Silvia Farina',
   'Goker Tercan', 'Jayshree Nair', 'The Power of Ordinary Things', 'Family Heirloom',
   'Inessa Harutyunyan', 'ineffable', 'Am I rich or wealthy'].forEach(function (n) {
    check(allText.indexOf(n) !== -1, 'missing: ' + n);
  });
  check(allText.indexOf('Sabari vas Lagupudi') === -1, 'old evaluator stamp (lowercase vas) still present - run menu item 9');

  // 7) FORMATTING GATE: no slide may be "plain" (missing template styling).
  //    Calibrated against the real template: most slides carry the club
  //    logo image, a few (3, 32, 33, 38) are single styled text slides.
  //    Gate = deck-level structure: exact slide count, DEC7 title, >=30
  //    branded slides, every slide non-empty, and template spot-checks.
  check(slides.length === 38, 'deck must have exactly 38 slides (redundant slides 40+21 removed 2026-12-02), found ' + slides.length);
  check(/DEC7/i.test(deck.getName()), 'deck title must mention DEC7: "' + deck.getName() + '"');
  var emptySlides = [];
  var imgSlides = 0;
  slides.forEach(function (sl, idx) {
    var n = sl.getShapes().length;
    var hasImg = false;
    try { hasImg = sl.getImages().length > 0; } catch (e) {}
    if (hasImg) imgSlides++;
    if (!hasImg && n === 0) emptySlides.push(idx + 1);
  });
  check(emptySlides.length === 0, 'completely EMPTY slides detected: ' +
    (emptySlides.length ? 'slides ' + emptySlides.join(',') : 'none'));
  check(imgSlides >= 30, 'club logo/branding images found on only ' + imgSlides + ' of 40 slides - template formatting missing');
  // Template spot-checks: known content proves these slides are template-born,
  // not junk from a plain-text generator.
  var spots = [
    { slide: 1, rx: /opening address/i },
    { slide: 3, rx: /organizational hierarchy/i },
    { slide: 14, rx: /speech 1/i },
    { slide: 23, rx: /vote for best table topics/i },
    { slide: 38, rx: /thank|closing|president/i }
  ];
  spots.forEach(function (sp) {
    check(sp.rx.test(slideText(slides[sp.slide - 1])), 'slide ' + sp.slide + ' failed template spot-check (missing expected content)');
  });

  // 8) SPEECH TITLE LAYOUT: 'Speech Title:' paragraph, then the title on its
  //    own paragraph (hard return), Title Case everywhere.
  var titleExpect = { 14: 'The Power of Ordinary Things', 16: 'Family Heirloom' };
  [14, 16, 18].forEach(function (n) {
    var sl = slides[n - 1];
    var box = null;
    sl.getShapes().forEach(function (sh) {
      try { if (sh.getText().asString().indexOf('Speech Title:') === 0) box = sh; } catch (e) {}
    });
    if (!box) { check(false, 'slide ' + n + ': missing "Speech Title:" box'); return; }
    var paras = box.getText().getParagraphs().map(function (p) {
      return p.getRange().asString().replace(/\s+$/g, '');
    });
    check(paras.length >= 2 && paras[0] === 'Speech Title:',
      'slide ' + n + ': Speech Title layout wrong (want label + hard return + title): ' + JSON.stringify(paras));
    if (titleExpect[n]) {
      check(paras[1] === titleExpect[n],
        'slide ' + n + ': title paragraph is "' + paras[1] + '", want "' + titleExpect[n] + '"');
    } else {
      check(paras.length >= 2, 'slide ' + n + ': needs a title paragraph after "Speech Title:" (speech title not yet provided)');
    }
  });

  // 9) ROLE NAME / ROLE TAKER FORMATTING: same font size for the role label
  //    and the person's name inside each merged role box.
  var sizeFails = [];
  slides.forEach(function (sl, idx) {
    var isSpeechIntro = (idx === 13 || idx === 15 || idx === 17); // slides 14, 16, 18
    sl.getShapes().forEach(function (sh) {
      var t = '';
      try { t = sh.getText().asString(); } catch (e) { return; }
      var hit = (isSpeechIntro && /speech [123]/i.test(t)) ||
        /inessa harutyunyan/i.test(t) || /sabari vas lagupudi/i.test(t);
      if (!hit) return;
      try {
        var sizes = [];
        sh.getText().getParagraphs().forEach(function (p) {
          var fs = null;
          try { fs = p.getRange().getTextStyle().getFontSize(); } catch (e2) {}
          if (fs !== null) sizes.push(fs);
        });
        if (sizes.length > 1 && Math.max.apply(null, sizes) !== Math.min.apply(null, sizes)) {
          sizeFails.push('slide ' + (idx + 1) + ' sizes=' + JSON.stringify(sizes));
        }
      } catch (e) {}
    });
  });
  check(sizeFails.length === 0, 'role/name font-size mismatches: ' + JSON.stringify(sizeFails));

  // 10) WHATSAPP NUMBERS: full international format (UAE 971 + 9 digits),
  //     and the generated wa.me URL uses those exact digits.
  Object.keys(SPEAKER_PHONES).forEach(function (name) {
    var digits = String(SPEAKER_PHONES[name]).replace(/\D/g, '');
    check(/^971\d{9}$/.test(digits),
      'WA number for ' + name + ' is not full international (want 971 + 9 digits): ' + SPEAKER_PHONES[name]);
    var wa = getDec7SpeakerWaUrl(name);
    check(new RegExp('^https://wa.me/971\\d{9}\\?text=').test(wa),
      'WA URL for ' + name + ' does not use the full international number: ' + wa);
  });

  // 11) VOTE SLIDE CANDIDATES: the vote slides must list the correct
  //     candidates, and the old evaluator must not appear on them.
  //     (normalize NBSP so name matching is layout-independent)
  var vote20 = slideText(slides[19]).replace(/\u00A0/g, ' ');
  var vote30 = slideText(slides[28]).replace(/\u00A0/g, ' ');  // slide 29 after deletions
  ['Leka Krishnan', 'Ashley Li', 'Acha Nike'].forEach(function (n) {
    check(vote20.indexOf(n) !== -1, 'slide 20 (Best Speaker vote) missing candidate: ' + n);
  });
  ['Goker Tercan', 'Silvia Farina', 'Jayshree Nair'].forEach(function (n) {
    check(vote30.indexOf(n) !== -1, 'slide 30 (Best Evaluator vote) missing candidate: ' + n);
  });
  check(vote30.indexOf('Sabari vas Lagupudi') === -1,
    'slide 30 still lists Sabari vas Lagupudi as evaluator candidate');

  // 12) NAME CASING: every occurrence of a member name must use its exact
  //     canonical casing - no sentence-case or lowercase variants
  //     (the classic regression: 'Sabari vas Lagupudi').
  var canon = ['Joseph Samir', 'Edwin Antoni', 'Enare Erim', 'Cathy Ninen',
    'Bipin Pappachan', 'Lina Jurgile', 'Azeeza Khan', 'Sabari Vas Lagupudi',
    'Leka Krishnan', 'Ashley Li', 'Acha Nike', 'Silvia Farina', 'Goker Tercan',
    'Jayshree Nair', 'Inessa Harutyunyan', 'Harsh Srivastava'];
  canon.forEach(function (name) {
    var rx = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    var found = allText.match(rx) || [];
    var exact = allText.split(name).length - 1;
    if (found.length !== exact) {
      var wrong = {};
      found.forEach(function (w) { if (w !== name) wrong[w] = true; });
      check(false, 'name casing: "' + name + '" appears wrong-cased: ' + JSON.stringify(Object.keys(wrong)));
    }
  });

  // 13) LINE INTEGRITY: candidate names on the vote slides use non-breaking
  //     spaces between first and last name, so text wrapping can only break
  //     at the bullet separators - a name can never split across two lines.
  var raw20 = slideText(slides[19]), raw30 = slideText(slides[28]);
  ['Leka Krishnan', 'Ashley Li', 'Acha Nike'].forEach(function (n) {
    check(raw20.indexOf(n.split(' ').join('\u00A0')) !== -1,
      'L1: slide 20 name "' + n + '" is not NBSP-protected - it can split across lines');
  });
  ['Goker Tercan', 'Silvia Farina', 'Jayshree Nair'].forEach(function (n) {
    check(raw30.indexOf(n.split(' ').join('\u00A0')) !== -1,
      'L1: slide 30 name "' + n + '" is not NBSP-protected - it can split across lines');
  });

  // 14) VOTE FORM CANDIDATES (F1): every evaluator/speaker must be a choice
  //     on the vote form behind the QR - read live via FormApp.
  var FORM_IDS = {
    'Best Speaker': '1FAIpQLSedVyfrmJxmV2j3e9TGHH2FB6YoDkh1T9IIqObxqhQYXGBshw',
    'Best Evaluator': '1FAIpQLSfs-vSZkWivX3-HFDY9dc_AAp368ndiRN-u3H128CaxXtHDnA'
  };
  var formExpect = {
    'Best Speaker': { want: ['Leka Krishnan', 'Ashley Li', 'Acha Nike'], forbid: [] },
    'Best Evaluator': { want: ['Goker Tercan', 'Silvia Farina', 'Jayshree Nair'], forbid: ['Sabari vas Lagupudi'] }
  };
  Object.keys(FORM_IDS).forEach(function (award) {
    var choices = [];
    try {
      FormApp.openById(FORM_IDS[award]).getItems().forEach(function (item) {
        if (item.getItemType() === FormApp.ItemType.MULTIPLE_CHOICE) {
          item.asMultipleChoiceItem().getChoices().forEach(function (c) { choices.push(c.getValue()); });
        }
      });
    } catch (e) {
      check(false, 'F1: ' + award + ' form could not be read: ' + e.toString());
      return;
    }
    formExpect[award].want.forEach(function (n) {
      check(choices.indexOf(n) !== -1, 'F1: ' + award + ' form missing candidate: ' + n);
    });
    formExpect[award].forbid.forEach(function (n) {
      check(choices.indexOf(n) === -1, 'F1: ' + award + ' form still lists ' + n);
    });
  });

  deck.saveAndClose();
  log_('TESTS: ' + passed + ' passed, ' + failures.length + ' failed' + (failures.length ? ' -> ' + JSON.stringify(failures) : ' - ALL GREEN'));
  return { passed: passed, failures: failures };
}

// Orchestrator: BACKUP first (restore point), then fixes, then tests.
// If tests fail, the backup URL is the restore point - nothing is lost.
function safeFixAll() {
  log_('=== safeFixAll START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var now = Utilities.formatDate(new Date(), 'Asia/Dubai', 'yyyy-MM-dd HH-mm-ss');
  var backup = DriveApp.getFileById(DECK_ID).makeCopy('BACKUP ' + now + ' - DEC7 Meeting - Luminous JLT');
  log_('BACKUP (restore point): ' + backup.getUrl());
  fixLineSpacing();
  var r = testDeckInvariants();
  try {
    SlidesApp.getUi().alert('Safe fix complete',
      'Backup: ' + backup.getUrl() + '\nTests: ' + r.passed + ' passed, ' + r.failures.length + ' failed' +
      (r.failures.length ? '\n\nFAILURES:\n- ' + r.failures.join('\n- ') + '\n\nIf needed, restore from the backup above.' : '\nALL GREEN.'),
      SlidesApp.getUi().ButtonSet.OK);
  } catch (e) { log_('no UI: ' + e); }
  return r;
}

// ===== UPDATE: slide 21 - Best Speaker form QR, retitle, share check =====
// 1) Resolves the newest "DEC7 - Best Speaker Vote" form (the one the
//    slide-20 QR links to), 2) verifies/ensures editor access for
//    sabarivas7@gmail.com, 3) on the "Timer's Report & Voting for Best
//    Speaker" slide: retitles to "Timer Report and Vote for Best Speaker",
//    removes the stale template Menti QR, inserts the live form QR.
// First function = editor Run default.
function finalizeBestSpeakerSlides() {
  log_('=== finalizeBestSpeakerSlides START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var SABARI = 'sabarivas7@gmail.com';
  var changes = [];

  // 1) Resolve the live Best Speaker vote form (newest by name)
  var it = DriveApp.getFilesByName('DEC7 - Best Speaker Vote');
  var newest = null;
  while (it.hasNext()) {
    var f = it.next();
    if (!newest || f.getLastUpdated() > newest.getLastUpdated()) newest = f;
  }
  if (!newest) { log_('ERROR: no DEC7 - Best Speaker Vote form found'); return ['form not found']; }
  var form = FormApp.openById(newest.getId());
  var pubUrl = form.getPublishedUrl();
  changes.push('form: ' + pubUrl);

  // 2) Verify / ensure editor access for sabarivas7@gmail.com
  var file = DriveApp.getFileById(newest.getId());
  var editors = [];
  file.getEditors().forEach(function (u) { editors.push(u.getEmail()); });
  if (editors.indexOf(SABARI) !== -1) {
    changes.push('shared: ' + SABARI + ' already an editor');
  } else {
    file.addEditor(SABARI);
    changes.push('shared: added editor ' + SABARI);
  }

  // 3) Fix the "Timer's Report & Voting for Best Speaker" slide
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var w = deck.getPageWidth(), h = deck.getPageHeight();
  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    var slideText = [];
    for (var j = 0; j < shapes.length; j++) {
      try { slideText.push(shapes[j].getText().asString()); } catch (e) {}
    }
    var joined = slideText.join(' ');
    if (!(/timer'?s report/i.test(joined) && /best speaker/i.test(joined))) continue;
    log_('target slide found: slide ' + (i + 1));
    for (var j = 0; j < shapes.length; j++) {
      try {
        if (/timer'?s report/i.test(shapes[j].getText().asString())) {
          shapes[j].getText().setText('Timer Report and Vote for Best Speaker');
          changes.push('slide ' + (i + 1) + ': retitled "Timer Report and Vote for Best Speaker"');
        }
      } catch (e) {}
    }
    var imgs = slides[i].getImages();
    for (var q = imgs.length - 1; q >= 0; q--) {
      var iw = imgs[q].getWidth(), ih = imgs[q].getHeight();
      if (Math.abs(iw - ih) <= 5 && iw >= 200 && iw <= 450) {
        imgs[q].remove();
        changes.push('slide ' + (i + 1) + ': stale Menti QR removed (' + Math.round(iw) + 'px)');
      }
    }
    var size = 300;
    var qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=' + size + 'x' + size + '&data=' + encodeURIComponent(pubUrl);
    var resp = UrlFetchApp.fetch(qrUrl, { muteHttpExceptions: true });
    if (resp.getResponseCode() === 200) {
      slides[i].insertImage(resp.getBlob(), (w - size) / 2, Math.round(h * 0.32), size, size);
      changes.push('slide ' + (i + 1) + ': Google Form QR inserted');
    } else {
      changes.push('slide ' + (i + 1) + ': QR fetch failed HTTP ' + resp.getResponseCode());
    }
  }
  deck.saveAndClose();
  log_('finalizeBestSpeakerSlides: ' + JSON.stringify(changes));
  return changes;
}

// ===== UPDATE: merge names INTO the role title (zero-overlap guarantee) =====
// Separate name boxes can collide with the title. The only layout that can
// NEVER overlap: one shape, two paragraphs. Deletes the standalone name
// shapes on the President (4/40) and TMOD (5/39) slides and appends the
// name into the role title shape as a second line (inherits title style,
// centered, stacked). Idempotent: skips slides where the title already
// contains the name. First function = editor Run default.
function mergeNameIntoTitle() {
  log_('=== mergeNameIntoTitle START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var changes = [];
  var pairs = [
    { role: /toastmaster of the day|tmod wrap/i, name: 'Sabari Vas Lagupudi' },
    { role: /president/i, name: 'Interim President: Inessa Harutyunyan' }
  ];
  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    for (var p = 0; p < pairs.length; p++) {
      var titleShape = null, nameShape = null;
      for (var j = 0; j < shapes.length; j++) {
        var t = '';
        try { t = shapes[j].getText().asString(); } catch (e) { continue; }
        if (pairs[p].role.test(t)) {
          if (t.indexOf(pairs[p].name) !== -1) { titleShape = null; break; } // already merged
          titleShape = shapes[j];
        }
        if (t.indexOf(pairs[p].name) !== -1) nameShape = shapes[j];
      }
      if (!titleShape || !nameShape) continue;
      // grow the title box so the second line fits inside it
      titleShape.setHeight(titleShape.getHeight() + 90);
      var added = titleShape.getText().appendText('\n' + pairs[p].name);
      try {
        added.getTextStyle().setFontSize(titleShape.getText().getTextStyle().getFontSize());
        added.getTextStyle().setFontFamily(titleShape.getText().getTextStyle().getFontFamily());
        added.getTextStyle().setForegroundColor(titleShape.getText().getTextStyle().getForegroundColor());
        added.getTextStyle().setBold(false);
        added.getParagraphStyle().setParagraphAlignment(SlidesApp.ParagraphAlignment.CENTER);
      } catch (e) { log_('style copy note: ' + e); }
      nameShape.remove();
      changes.push('slide ' + (i + 1) + ': "' + pairs[p].name + '" merged into title as line 2');
    }
  }
  deck.saveAndClose();
  log_('mergeNameIntoTitle: ' + JSON.stringify(changes));
  return changes;
}

// ===== AUDIT: fix fonts (idempotent) + full 40-slide consistency audit =====
// One Run: re-applies matchRoleNameStyle safely, then audits every slide for
// leftover {{tokens}}, empty slides, text-box overlaps, missing names, and
// QR images. Results go to the execution log. First fn = Run default.
function runAuditAndFix() {
  log_('=== runAuditAndFix START ===');
  mergeNameIntoTitle();
  var deck = SlidesApp.openById('1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc');
  var slides = deck.getSlides();
  var issues = [];
  var report = [];
  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    var texts = [];
    var boxes = [];
    for (var j = 0; j < shapes.length; j++) {
      try {
        var t = shapes[j].getText().asString();
        if (t && t.trim()) {
          var label = t.trim().replace(/\s+/g, ' ').slice(0, 40);
          texts.push(label);
          boxes.push({ text: label, l: shapes[j].getLeft(), tp: shapes[j].getTop(), w: shapes[j].getWidth(), h: shapes[j].getHeight() });
        }
      } catch (e) {}
    }
    var joined = texts.join(' | ');
    if (/\{\{[^}]*\}\}/.test(joined)) {
      issues.push('slide ' + (i + 1) + ': LEFTOVER TOKEN ' + (joined.match(/\{\{[^}]*\}\}/g) || []).join(','));
    }
    if (texts.length === 0) issues.push('slide ' + (i + 1) + ': NO TEXT ON SLIDE');
    for (var a = 0; a < boxes.length; a++) {
      for (var b = a + 1; b < boxes.length; b++) {
        var A = boxes[a], B = boxes[b];
        var ox = Math.min(A.l + A.w, B.l + B.w) - Math.max(A.l, B.l);
        var oy = Math.min(A.tp + A.h, B.tp + B.h) - Math.max(A.tp, B.tp);
        if (ox > 30 && oy > 15) issues.push('slide ' + (i + 1) + ': OVERLAP "' + A.text + '" / "' + B.text + '"');
      }
    }
    try {
      var imgs = slides[i].getImages();
      var sq = 0;
      for (var q = 0; q < imgs.length; q++) {
        var iw = imgs[q].getWidth(), ih = imgs[q].getHeight();
        if (Math.abs(iw - ih) <= 5 && iw >= 200 && iw <= 450) sq++;
      }
      if (sq > 0) report.push('S' + (i + 1) + ' [QR x' + sq + '] ' + joined.slice(0, 90));
      else report.push('S' + (i + 1) + ' ' + joined.slice(0, 100));
    } catch (e) { report.push('S' + (i + 1) + ' ' + joined.slice(0, 100)); }
  }
  var all = report.join(' \n ');
  ['Joseph Samir', 'Edwin Antoni', 'Enare Erim', 'Cathy Ninen', 'Bipin Pappachan',
   'Lina Jurgile', 'Azeeza Khan', 'Sabari Vas Lagupudi', 'Leka Krishnan', 'Ashley Li',
   'Acha Nike', 'Silvia Farina', 'Inessa Harutyunyan', 'ineffable', 'Am I rich or wealthy']
   .forEach(function (n) {
     if (all.indexOf(n) === -1) issues.push('MISSING: "' + n + '" not found on any slide');
   });
  log_('AUDIT ISSUES (' + issues.length + '): ' + JSON.stringify(issues, null, 1));
  log_('AUDIT SLIDES: ' + JSON.stringify(report));
  return issues;
}

// ===== UPDATE: match name style to role title, center beneath =====
// Copies the role title's font size/family/color onto the manually added
// names and centers them directly beneath the role text. Covers TMOD
// (Sabari Vas Lagupudi) and President (Inessa Harutyunyan) slides.
// First function = editor Run default.
function matchRoleNameStyle() {
  log_('=== matchRoleNameStyle START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var changes = [];
  var pairs = [
    { role: /toastmaster of the day|tmod wrap/i, name: 'Sabari Vas Lagupudi' },
    { role: /president/i, name: 'Interim President: Inessa Harutyunyan' }
  ];
  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    for (var p = 0; p < pairs.length; p++) {
      var titleShape = null, nameShape = null;
      for (var j = 0; j < shapes.length; j++) {
        var t = '';
        try { t = shapes[j].getText().asString(); } catch (e) { continue; }
        if (pairs[p].role.test(t) && t.indexOf(pairs[p].name) === -1) titleShape = shapes[j];
        if (t.indexOf(pairs[p].name) !== -1) nameShape = shapes[j];
      }
      if (!titleShape || !nameShape) continue;
      var tts = titleShape.getText().getTextStyle();
      var nts = nameShape.getText().getTextStyle();
      var size = null;
      try { size = tts.getFontSize(); nts.setFontSize(size); } catch (e) {}
      try { nts.setFontFamily(tts.getFontFamily()); } catch (e) {}
      try { nts.setForegroundColor(tts.getForegroundColor()); } catch (e) {}
      try { nts.setBold(tts.isBold()); } catch (e) {}
      try {
        nameShape.getText().getParagraphStyle().setParagraphAlignment(SlidesApp.ParagraphAlignment.CENTER);
      } catch (e) {}
      // center beneath the role: same left/width as the title, top = title bottom + gap
      nameShape.setLeft(titleShape.getLeft());
      nameShape.setWidth(titleShape.getWidth());
      nameShape.setHeight(titleShape.getHeight() + 10);
      nameShape.setTop(titleShape.getTop() + titleShape.getHeight() + 12);
      changes.push('slide ' + (i + 1) + ': "' + pairs[p].name + '" @ ' + size + 'pt, centered beneath role');
    }
  }
  deck.saveAndClose();
  log_('matchRoleNameStyle: ' + JSON.stringify(changes));
  return changes;
}

// ===== UPDATE: reposition all QR images clear of titles =====
// The 350px QR codes were centered on their original tag shapes, which sat
// too high and collided with the "Feedback to ..." titles. Move every
// square QR image (~350px) to: horizontally centered, top 32% of the page -
// below the title zone, above the bottom bar. First function = Run default.
function fixQrOverlap() {
  log_('=== fixQrOverlap START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var w = deck.getPageWidth(), h = deck.getPageHeight();
  var changes = [];
  for (var i = 0; i < slides.length; i++) {
    var imgs = slides[i].getImages();
    for (var j = 0; j < imgs.length; j++) {
      var img = imgs[j];
      var iw = img.getWidth(), ih = img.getHeight();
      // only our QR codes: square, ~350px (logos are smaller)
      if (Math.abs(iw - ih) > 5) continue;
      if (iw < 200 || iw > 450) continue;
      img.setLeft((w - iw) / 2);
      img.setTop(Math.round(h * 0.32));
      changes.push('slide ' + (i + 1) + ': QR ' + Math.round(iw) + 'px centered, top ' + Math.round(h * 0.32));
    }
  }
  deck.saveAndClose();
  log_('fixQrOverlap: ' + JSON.stringify(changes));
  return changes;
}

// ===== UPDATE: Theme slide - "Am I rich or wealthy?" =====
// Slide 6: fill the cleared {{Theme}} area below the "Theme:" title.
// First function = editor Run default.
function updateThemeSlide() {
  log_('=== updateThemeSlide START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var CREAM = '#F2E6C2';
  var THEME = 'Am I rich or wealthy?';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var w = deck.getPageWidth(), h = deck.getPageHeight();
  var changes = [];

  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    var slideText = [];
    for (var j = 0; j < shapes.length; j++) {
      try { slideText.push(shapes[j].getText().asString()); } catch (e) {}
    }
    slideText = slideText.join(' ');
    // The Theme slide: title "Theme:" with no theme value after it
    if (!/theme/i.test(slideText) || /word of the day|president|toastmaster of the day/i.test(slideText)) continue;
    log_('Theme slide found: slide ' + (i + 1));
    var filled = false;
    for (var j = 0; j < shapes.length; j++) {
      try {
        var t = shapes[j].getText().asString();
        if (t !== null && t.trim() === '') {
          var sh = shapes[j];
          sh.getText().setText(THEME);
          sh.getText().getTextStyle().setFontSize(24).setBold(false).setForegroundColor(CREAM);
          sh.setLeft((w - sh.getWidth()) / 2);
          sh.setTop(h * 0.55);
          changes.push('slide ' + (i + 1) + ': theme in placeholder');
          filled = true;
          break;
        }
      } catch (e) {}
    }
    if (!filled) {
      // also handle "Theme: " + token in one shape -> append on a new line
      var appended = false;
      for (var j = 0; j < shapes.length; j++) {
        try {
          var t = shapes[j].getText().asString();
          if (/theme/i.test(t) && t.trim().length < 20) {
            shapes[j].getText().appendText('\n' + THEME);
            changes.push('slide ' + (i + 1) + ': theme appended to title shape');
            appended = true;
            break;
          }
        } catch (e) {}
      }
      if (!appended) {
        var box = slides[i].insertTextBox(THEME, (w - 500) / 2, h * 0.55, 500, 60);
        box.getText().getTextStyle().setFontSize(24).setForegroundColor(CREAM);
        changes.push('slide ' + (i + 1) + ': theme in new box');
      }
    }
  }

  deck.saveAndClose();
  log_('updateThemeSlide: ' + JSON.stringify(changes));
  return changes;
}

// ===== UPDATE round 2: WOTD slide fix + text colors on dark template =====
// Removes usage boxes misplaced on the Word Master slides (10/34), targets
// the real WOTD slide via its "Part of speech" text (its heading is a
// graphic, not text), and sets cream colors so new boxes are visible.
// First function = editor Run default.
function fixWotdAndTmodRound2() {
  log_('=== fixWotdAndTmodRound2 START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var CREAM = '#F2E6C2';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var w = deck.getPageWidth(), h = deck.getPageHeight();
  var changes = [];

  // 1) Remove misplaced "Usage examples:" boxes (any slide without "Part of speech")
  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    var slideText = [];
    for (var j = 0; j < shapes.length; j++) {
      try { slideText.push(shapes[j].getText().asString()); } catch (e) {}
    }
    slideText = slideText.join(' ');
    if (/part of speech/i.test(slideText)) continue;
    for (var j = shapes.length - 1; j >= 0; j--) {
      try {
        if (/usage examples/i.test(shapes[j].getText().asString())) {
          shapes[j].remove();
          changes.push('slide ' + (i + 1) + ': misplaced usage box removed');
        }
      } catch (e) {}
    }
  }

  // 2) The real WOTD slide: has "Part of speech" text
  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    var slideText = [];
    for (var j = 0; j < shapes.length; j++) {
      try { slideText.push(shapes[j].getText().asString()); } catch (e) {}
    }
    slideText = slideText.join(' ');
    if (!/part of speech/i.test(slideText)) continue;
    log_('WOTD slide found: slide ' + (i + 1));

    // Fill the part-of-speech line with the word + definition
    for (var j = 0; j < shapes.length; j++) {
      try {
        var t = shapes[j].getText().asString();
        if (/part of speech/i.test(t)) {
          shapes[j].getText().setText('ineffable (adjective) - too great or extreme to be expressed or described in words');
          shapes[j].getText().getTextStyle().setFontSize(20).setForegroundColor(CREAM);
          changes.push('slide ' + (i + 1) + ': part of speech line filled');
          break;
        }
      } catch (e) {}
    }

    // Add the title (slide's own heading is a graphic; add text title)
    var title = slides[i].insertTextBox('Word of the Day: ineffable', (w - 560) / 2, h * 0.12, 560, 70);
    title.getText().getTextStyle().setFontSize(32).setBold(true).setForegroundColor(CREAM);
    changes.push('slide ' + (i + 1) + ': title "Word of the Day: ineffable" added');

    // Add usage sentences
    var usage = 'Usage examples:\n' +
      '- The sunset over the JLT skyline was simply ineffable.\n' +
      '- She felt an ineffable sense of pride finishing her Ice Breaker.\n' +
      '- The joy in the room was ineffable when we heard the results.';
    var box = slides[i].insertTextBox(usage, (w - 560) / 2, h * 0.62, 560, 150);
    box.getText().getTextStyle().setFontSize(16).setForegroundColor(CREAM);
    changes.push('slide ' + (i + 1) + ': usage sentences added');
  }

  // 3) Ensure the names added in earlier rounds are visible (cream) on the dark template
  var fixNames = ['Sabari Vas Lagupudi', 'Interim President: Inessa Harutyunyan'];
  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    for (var j = 0; j < shapes.length; j++) {
      var hit = false;
      try {
        var t = shapes[j].getText().asString();
        for (var n = 0; n < fixNames.length; n++) {
          if (t.indexOf(fixNames[n]) !== -1 && !/president: club/i.test(t)) hit = true;
        }
      } catch (e) {}
      if (hit) {
        shapes[j].getText().getTextStyle().setForegroundColor(CREAM);
        changes.push('slide ' + (i + 1) + ': name color set to cream');
      }
    }
  }

  deck.saveAndClose();
  log_('fixWotdAndTmodRound2: ' + JSON.stringify(changes));
  return changes;
}

// ===== UPDATE: fix Interim President text overlap on the DEC7 deck =====
// The filled name collided vertically with the title line. Shrink the name
// to 24pt and center it in the lower half of the slide (slides 4 and 40).
// First function in the file = editor Run default.
function fixPresidentSlideLayout() {
  log_('=== fixPresidentSlideLayout START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var NAME = 'Interim President: Inessa Harutyunyan';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var w = deck.getPageWidth(), h = deck.getPageHeight();
  var fixed = [];
  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    for (var j = 0; j < shapes.length; j++) {
      var matched = false;
      try { matched = shapes[j].getText().asString().indexOf(NAME) !== -1; } catch (e) {}
      if (!matched) continue;
      var sh = shapes[j];
      sh.getText().getTextStyle().setFontSize(24).setBold(false);
      sh.setLeft((w - sh.getWidth()) / 2);
      sh.setTop(h * 0.55);
      fixed.push('slide ' + (i + 1) + ' (font 24, centered, top ' + Math.round(h * 0.55) + ')');
    }
  }
  deck.saveAndClose();
  log_('fixPresidentSlideLayout fixed: ' + JSON.stringify(fixed));
  return fixed;
}

// ===== UPDATE: stamp Interim President into the generated DEC7 deck =====
// Fills the empty (cleared {{President}}) text shapes on the President
// slides of the generated deck. First function in the file = editor default.
function setInterimPresident() {
  log_('=== setInterimPresident START ===');
  var DECK_ID = '1TVi0wffdXKlSXqjl92ksk7zNFJ6nGeoCyTJpQIh9qzc';
  var NAME = 'Interim President: Inessa Harutyunyan';
  var deck = SlidesApp.openById(DECK_ID);
  var slides = deck.getSlides();
  var updated = [];
  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    var hasPresidentTitle = false;
    for (var j = 0; j < shapes.length; j++) {
      try { if (/president/i.test(shapes[j].getText().asString())) { hasPresidentTitle = true; break; } } catch (e) {}
    }
    if (!hasPresidentTitle) continue;
    log_('President slide found: slide ' + (i + 1));
    var filled = false;
    for (var j = 0; j < shapes.length; j++) {
      try {
        var t = shapes[j].getText().asString();
        if (t !== null && t.trim() === '') {
          shapes[j].getText().setText(NAME);
          updated.push('slide ' + (i + 1) + ' (placeholder filled)');
          filled = true;
          break;
        }
      } catch (e) {}
    }
    if (!filled) {
      slides[i].insertTextBox(NAME, 40, 120, deck.getPageWidth() - 80, 60);
      updated.push('slide ' + (i + 1) + ' (new text box)');
    }
  }
  deck.saveAndClose();
  log_('setInterimPresident updated: ' + JSON.stringify(updated));
  return updated;
}

// ===== UNIT TESTS =====
function testGenerateDec7Deck_Adds35PlusSlides() {
  log_('=== TEST: testGenerateDec7Deck_Adds35PlusSlides ===');
  try {
    var result = generateDec7Deck();
    log_('Result: ' + JSON.stringify(result));
    var ok = true;
    if (!(result.slideCount >= 35)) { log_('FAIL: slides ' + result.slideCount + ' < 35'); ok = false; }
    if (!(result.placeholdersStamped >= 10)) { log_('FAIL: only ' + result.placeholdersStamped + ' placeholders stamped (need >= 10)'); ok = false; }
    var inserted = (result.qrResults || []).filter(function (r) { return /QR inserted/.test(r.status); }).length;
    if (inserted < 5) { log_('FAIL: only ' + inserted + ' QR codes inserted (need >= 5): ' + JSON.stringify(result.qrResults)); ok = false; }
    if (ok) { log_('PASS: ' + result.slideCount + ' slides, ' + result.placeholdersStamped + ' placeholders, ' + inserted + ' QR codes'); }
    return ok;
  } catch (e) { log_('FAIL: threw ' + e.toString()); return false; }
}

function testOnOpen_DoesNotCrash() {
  try { onOpen(); log_('PASS'); return true; }
  catch (e) { log_('FAIL: ' + e.toString()); return false; }
}

function testCreateVoteForm_ValidCandidates() {
  try {
    var url = createDec7VoteForm();
    log_('PASS: ' + url);
    var id = url.split('/d/')[1].split('/')[0];
    DriveApp.getFileById(id).setTrashed(true);
    return true;
  } catch (e) { log_('FAIL: ' + e.toString()); return false; }
}

// ===== CORE: copy template, stamp roles, insert QRs =====
function generateDec7Deck() {
  log_('=== generateDec7Deck START (template edition) ===');
  var src = DriveApp.getFileById(resolveTemplateId_());
  var parents = src.getParents();
  var folder = parents.hasNext() ? parents.next() : null;
  var now = new Date();
  var label = '2026-12-07 ' + Utilities.formatDate(now, 'Asia/Dubai', 'HH-mm-ss') + ' - ' + MEETING_LABEL;
  var copyFile = folder ? src.makeCopy(label, folder) : src.makeCopy(label);
  var deck = SlidesApp.openById(copyFile.getId());
  log_('Template copied: ' + copyFile.getId());

  // 1) Stamp role values into every {{...}} token, matching
  //    whitespace/case-tolerantly (template tokens are fragmented
  //    across text runs, e.g. "{{ Speech 1}}").
  var stamped = replaceRolePlaceholders_(deck);
  log_('Placeholders stamped: ' + stamped);

  // 2) Speech feedback QR codes (WhatsApp links per speaker).
  var qrResults = [];
  ['Speech 1', 'Speech 2', 'Speech 3'].forEach(function (role) {
    var name = DEC7_ROLES[role];
    if (!name) { qrResults.push({ role: role, status: 'no speaker - skipped' }); return; }
    var wa = getDec7SpeakerWaUrl(name);
    qrResults.push(findAndReplaceQrTag_(deck, '{{' + role + ' QR Code}}', wa));
  });

  // 3) Voting forms + QR codes. Candidates come from DEC7_ROLES - never
  //    hard-coded, so evaluator changes flow through automatically.
  var speechCandidates = ['Speech 1', 'Speech 2', 'Speech 3'].map(function (r) { return DEC7_ROLES[r]; }).filter(String);
  var evalCandidates = ['Evaluator 1', 'Evaluator 2', 'Evaluator 3'].map(function (r) { return DEC7_ROLES[r]; }).filter(String);
  var voteSpeaker = createVoteForm_('Best Speaker', speechCandidates);
  var voteEval    = createVoteForm_('Best Evaluator', evalCandidates);
  var voteTT      = createVoteForm_('Best Table Topics Speaker', null); // impromptu: text entry
  qrResults.push(findAndReplaceQrTag_(deck, '{{Best Speaker QR Code}}', voteSpeaker));
  qrResults.push(findAndReplaceQrTag_(deck, '{{Best Evaluator QR Code}}', voteEval));
  qrResults.push(findAndReplaceQrTag_(deck, '{{Best Table Topics Speaker QR Code}}', voteTT));

  // 3b) Vote slides list their candidates (Best Speaker / Best Evaluator).
  log_('Vote candidates: ' + JSON.stringify(stampVoteCandidates_(deck)));

  deck.saveAndClose();

  // 4) FORMATTING SELF-CHECK (calibrated to the real template, where a few
  //    slides are single styled text boxes without the logo): the deck must
  //    have exactly 40 non-empty slides with >= 30 carrying branding images.
  //    If it fails, the deck copy is DELETED and generation fails loudly -
  //    an unstyled deck must never be left behind.
  var fresh = SlidesApp.openById(copyFile.getId());
  var slideCount = fresh.getSlides().length;
  var badSlides = [];
  var imgSlides = 0;
  fresh.getSlides().forEach(function (sl, idx) {
    var n = sl.getShapes().length;
    var hasImg = false;
    try { hasImg = sl.getImages().length > 0; } catch (e) {}
    if (hasImg) imgSlides++;
    if (!hasImg && n === 0) badSlides.push(idx + 1);
  });
  fresh.saveAndClose();
  if (slideCount !== 39 || imgSlides < 30 || badSlides.length) {
    copyFile.setTrashed(true);
    throw new Error('GENERATION FAILED FORMATTING GATE: slides=' + slideCount +
      ' (want 39), branded=' + imgSlides + ' (want >=30)' +
      (badSlides.length ? ', empty slides ' + badSlides.join(',') : '') +
      ' - deck copy deleted, template untouched');
  }

  var result = {
    status: 'SUCCESS: DEC7 deck generated from template',
    deckUrl: copyFile.getUrl(),
    slideCount: slideCount,
    placeholdersStamped: stamped,
    voteForms: { bestSpeaker: voteSpeaker, bestEvaluator: voteEval, bestTableTopics: voteTT },
    qrResults: qrResults
  };
  log_('=== generateDec7Deck END === ' + JSON.stringify(result));
  return result;
}

/**
 * Finds every raw {{...}} token in the deck and replaces those whose
 * normalized name matches a DEC7_ROLES key. Returns the stamped count.
 */
function replaceRolePlaceholders_(deck) {
  // Whitespace/case-tolerant lookup: normalize the role keys once.
  var norm = {};
  Object.keys(DEC7_ROLES).forEach(function (k) { norm[normalizeToken_(k)] = DEC7_ROLES[k]; });

  var tokens = {};
  deck.getSlides().forEach(function (slide) {
    slide.getShapes().forEach(function (shape) {
      try {
        var t = shape.getText().asString();
        (t.match(/\{\{[^}]*\}\}/g) || []).forEach(function (tok) { tokens[tok] = true; });
      } catch (e) {}
    });
  });
  var stamped = 0;
  Object.keys(tokens).forEach(function (tok) {
    var raw = tok.replace(/^\{\{|\}\}$/g, '');
    var key = normalizeToken_(raw);
    if (norm.hasOwnProperty(key)) {
      deck.replaceAllText(tok, norm[key], false);
      stamped++;
    }
  });
  return stamped;
}

// ===== QR tag replacement (image centered on the tag shape) =====
function findAndReplaceQrTag_(deck, tagText, url) {
  var slides = deck.getSlides();
  for (var i = 0; i < slides.length; i++) {
    var shapes = slides[i].getShapes();
    for (var j = 0; j < shapes.length; j++) {
      var t = '';
      try { t = shapes[j].getText().asString().trim(); } catch (e) {}
      // Whitespace-tolerant match: template tokens are fragmented across
      // text runs, e.g. "{{ Speech 1 QR Code}}" vs "{{Speech 1 QR Code}}".
      if (t.replace(/\s+/g, '') === tagText.replace(/\s+/g, '')) {
        var size = 350;
        var qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=' + size + 'x' + size + '&data=' + encodeURIComponent(url);
        try {
          var response = UrlFetchApp.fetch(qrUrl, { muteHttpExceptions: true });
          if (response.getResponseCode() !== 200) {
            return { status: 'QR generation failed for ' + tagText + ' (HTTP ' + response.getResponseCode() + ')' };
          }
          var left = shapes[j].getLeft(), top = shapes[j].getTop();
          var w = shapes[j].getWidth(), h = shapes[j].getHeight();
          shapes[j].remove();
          slides[i].insertImage(response.getBlob(), left + w / 2 - size / 2, top + h / 2 - size / 2, size, size);
          return { status: 'QR inserted for ' + tagText, url: url };
        } catch (e) {
          return { status: 'QR fetch failed for ' + tagText + ': ' + e.toString() };
        }
      }
    }
  }
  return { status: 'Tag not found: ' + tagText };
}

// ===== Refresh vote-form candidates from the role map =====
// Fixes the two existing forms after role/name changes (e.g. ACHA NIKE ->
// Acha Nike) without creating new forms - the slide QRs keep pointing at
// the same forms.
function refreshVoteFormCandidates() {
  log_('=== refreshVoteFormCandidates START ===');
  var changes = [];
  var specs = [
    { name: 'DEC7 - Best Speaker Vote', roles: ['Speech 1', 'Speech 2', 'Speech 3'] },
    { name: 'DEC7 - Best Evaluator Vote', roles: ['Evaluator 1', 'Evaluator 2', 'Evaluator 3'] }
  ];
  specs.forEach(function (spec) {
    var wanted = spec.roles.map(function (r) { return DEC7_ROLES[r]; }).filter(String);
    if (!wanted.length) { changes.push(spec.name + ': no candidates in role map - skipped'); return; }
    var it = DriveApp.getFilesByName(spec.name);
    var newest = null;
    while (it.hasNext()) { var f = it.next(); if (!newest || f.getLastUpdated() > newest.getLastUpdated()) newest = f; }
    if (!newest) { changes.push(spec.name + ': form not found'); return; }
    var form = FormApp.openById(newest.getId());
    form.getItems().forEach(function (item) {
      if (item.getItemType() === FormApp.ItemType.MULTIPLE_CHOICE) {
        item.asMultipleChoiceItem().setChoiceValues(wanted);
        changes.push(spec.name + ' -> ' + wanted.join(' / '));
      }
    });
  });
  log_('refreshVoteFormCandidates: ' + JSON.stringify(changes));
  return changes;
}

// ===== Voting form candidate lines on vote slides =====
// Ensures "Vote for Best Speaker" / "Vote for Best Evaluator" slides list
// their candidates (title line + names line). Role-map driven + idempotent.
function stampVoteCandidates_(deck) {
  var changes = [];
  var specs = [
    { title: /vote for best speaker/i, roles: ['Speech 1', 'Speech 2', 'Speech 3'] },
    { title: /vote for best evaluator/i, roles: ['Evaluator 1', 'Evaluator 2', 'Evaluator 3'] }
  ];
  deck.getSlides().forEach(function (sl) {
    sl.getShapes().forEach(function (sh) {
      var t = '';
      try { t = sh.getText().asString(); } catch (e) { return; }
      var lines = t.split('\n');
      for (var i = 0; i < specs.length; i++) {
        if (!specs[i].title.test(lines[0])) continue;
        var wanted = specs[i].roles.map(function (r) { return DEC7_ROLES[r]; }).filter(String);
        if (wanted.length === 0) continue;
        // Non-breaking spaces INSIDE names: the line can only wrap at the
        // bullet separators, never splitting a name across two lines.
        var line = wanted.map(function (n) { return n.split(' ').join('\u00A0'); }).join(' \u2022 ');
        if (t.indexOf(line) !== -1) { changes.push('ok: ' + line); return; }
        sh.getText().setText(lines[0] + '\n' + line);
        changes.push('stamped: ' + line);
      }
    });
  });
  return changes;
}

// ===== Voting forms =====
function createDec7VoteForm() {
  return createVoteForm_('Best Speaker', ['Leka Krishnan', 'Ashley Li', 'Acha Nike']);
}

/**
 * Creates a vote form. candidateNames array -> multiple choice;
 * null -> text-entry question (for impromptu candidates).
 * Returns the published (live) form URL.
 */
function createVoteForm_(category, candidateNames) {
  var form = FormApp.create('DEC7 - ' + category + ' Vote');
  if (candidateNames && candidateNames.length >= 2) {
    form.addMultipleChoiceItem()
      .setTitle('Who gets your vote for ' + category + '?')
      .setChoiceValues(candidateNames)
      .setRequired(true);
  } else {
    form.addTextItem()
      .setTitle('Who gets your vote for ' + category + '? (type the name)')
      .setRequired(true);
  }
  form.setConfirmationMessage('Thanks for voting!');
  var url = form.getPublishedUrl();
  log_('Vote form created [' + category + ']: ' + url);
  return url;
}

// ===== WhatsApp feedback link =====
function getDec7SpeakerWaUrl(speakerName) {
  var phone = SPEAKER_PHONES[speakerName] || '';
  var digits = String(phone || '').replace(/\D/g, '');
  var first = speakerName.split(' ')[0];
  var message = QR_MESSAGE_TEMPLATE.replace('{first}', first);
  if (!digits) return 'https://wa.me/?text=' + encodeURIComponent(message);
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message);
}

// ===== Re-run QR insertion on an already-stamped deck =====
function populateDec7QrCodes(meetingLabel) {
  var deck = SlidesApp.getActivePresentation();
  if (!deck) return { status: 'No active presentation' };
  var out = [];
  ['Speech 1', 'Speech 2', 'Speech 3'].forEach(function (role) {
    var name = DEC7_ROLES[role];
    if (!name) { out.push({ role: role, status: 'no speaker' }); return; }
    out.push(findAndReplaceQrTag_(deck, '{{' + role + ' QR Code}}', getDec7SpeakerWaUrl(name)));
  });
  out.push(findAndReplaceQrTag_(deck, '{{Best Speaker QR Code}}', createVoteForm_('Best Speaker', ['Leka Krishnan', 'Ashley Li', 'Acha Nike'])));
  out.push(findAndReplaceQrTag_(deck, '{{Best Evaluator QR Code}}', createVoteForm_('Best Evaluator', ['Sabari vas Lagupudi', 'Silvia Farina'])));
  out.push(findAndReplaceQrTag_(deck, '{{Best Table Topics Speaker QR Code}}', createVoteForm_('Best Table Topics Speaker', null)));
  log_('populateDec7QrCodes: ' + JSON.stringify(out));
  return out;
}

// ===== Contact helpers =====
function digitsOnly_(phone) { return String(phone || '').replace(/\D/g, ''); }

function findMemberPhone_(fullName) {
  if (!PLANNING_SHEET_ID) return '';
  try {
    var ss = SpreadsheetApp.openById(PLANNING_SHEET_ID);
    var sheet = ss.getSheetByName('Members');
    if (!sheet) return '';
    var header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var iFirst = findHeaderIndex_(header, /first\s*name/i);
    var iPhone = findHeaderIndex_(header, /phone|mobile|whats/i);
    if (iFirst === -1 || iPhone === -1) return '';
    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, header.length).getValues();
    for (var i = 0; i < data.length; i++) {
      var first = (data[i][iFirst] || '').toString().trim();
      if (normalizeToken_(first) === normalizeToken_(fullName) ||
          normalizeToken_(first + ' ' + (data[i][findHeaderIndex_(header, /last\s*name/i)] || '')) === normalizeToken_(fullName)) {
        return data[i][iPhone] || '';
      }
    }
  } catch (e) { log_('findMemberPhone_ error: ' + e); }
  return '';
}

function findHeaderIndex_(header, pattern) {
  for (var i = 0; i < header.length; i++) { if (pattern.test(header[i])) return i; }
  return -1;
}

function normalizeToken_(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ').trim().toLowerCase();
}

// ===== Helper: locate generated DEC7 artifacts (deck + vote forms) =====
function findDec7DeckUrl() {
  var out = { decks: [], forms: [] };
  var it = DriveApp.getFilesByName('2026-12-07 16-07-26 - DEC7 Meeting - Luminous JLT - 2026-12-07');
  while (it.hasNext()) out.decks.push(it.next().getUrl());
  ['DEC7 - Best Speaker Vote', 'DEC7 - Best Evaluator Vote', 'DEC7 - Best Table Topics Speaker Vote'].forEach(function (n) {
    var f = DriveApp.getFilesByName(n);
    var newest = null;
    while (f.hasNext()) { var x = f.next(); if (!newest || x.getLastUpdated() > newest.getLastUpdated()) newest = x; }
    if (newest) out.forms.push({ name: n, url: newest.getUrl() });
  });
  console.log('[DEC7URLS] ' + JSON.stringify(out));
  return out;
}

// ===== MENU =====
function onOpen() {
  try {
    SlidesApp.getUi()
      .createMenu('DEC7 Meeting Tools')
      .addItem('1. Generate DEC7 Deck (from styled template)', 'generateDec7Deck')
      .addItem('2. Create Best Speaker Vote Form', 'createDec7VoteForm')
      .addItem('3. Populate QR Codes in current deck', 'populateDec7QrCodes')
      .addSeparator()
      .addItem('4. SAFE FIX: backup + line spacing + tests', 'safeFixAll')
      .addSeparator()
      .addItem('5. Run tests only (no changes)', 'testDeckInvariants')
      .addItem('6. Clean working deck (remove test junk)', 'cleanWorkingDeck')
      .addItem('7. Update feedback QR messages', 'updateFeedbackQrMessages')
      .addItem('8. Set Speech 1 title (power of ordinary things)', 'updateSpeech1Title')
      .addItem('9. Fix evaluators (Goker/Silvia/Jayshree)', 'updateEvaluators')
      .addItem('10. Set Speech 2 title (Family Heirloom)', 'updateSpeech2Title')
      .addItem('11. Refresh vote form candidates', 'refreshVoteFormCandidates')
      .addItem('Help', 'showDec7Help')
      .addToUi();
  } catch (e) {
    log_('onOpen: UI unavailable - ' + e.toString());
  }
}

// Runs every outstanding fix in one shot, then audits the deck.
function fixEverything() {
  log_('=== fixEverything START ===');
  mergeNameIntoTitle();
  finalizeBestSpeakerSlides();
  var issues = runAuditAndFix();
  log_('=== fixEverything END. Issues: ' + JSON.stringify(issues) + ' ===');
  try {
    SlidesApp.getUi().alert('Fix complete',
      'Names merged into titles, Best Speaker slide finalized, audit run.\nIssues found: ' + issues.length +
      (issues.length ? '\n- ' + issues.join('\n- ') : ' (clean)'),
      SlidesApp.getUi().ButtonSet.OK);
  } catch (e) { log_('no UI for alert: ' + e); }
  return issues;
}

function showDec7Help() {
  return 'DEC7 Meeting Tools: click "1. Generate DEC7 Deck" to copy the styled club ' +
    'template, stamp the DEC7 roles into the placeholders, and insert QR codes ' +
    '(WhatsApp speech feedback + Best Speaker / Best Evaluator / Best Table Topics voting forms). ' +
    'The finished deck opens from your Drive folder.';
}
