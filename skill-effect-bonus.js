/* =====================================================================
   SKILL EFFECT STAT BONUS DISPLAY
   Replaces supported stat references in effect boxes with their live values:

   - "2xST"            => "(24)" for ST 12
   - "2 times MA"       => "(20)" for MA 10
   - "+ half ST"       => "+ (6)" for ST 12
   - "half MA"         => "(5)" for MA 11
   - "ST" or "MA"      => "(12)" / "(10)"

   The typed text is preserved for editing, saving, backup, and reset.
   ===================================================================== */
(function () {
  'use strict';

  var boxes = [].slice.call(document.querySelectorAll('textarea[data-sk$=".e"]'));
  if (!boxes.length) return;

  function roundDown(n) { return Math.floor(n + 1e-9); }

  function statValue(key) {
    var bar = document.querySelector('[data-stat="' + key + '"] output');
    var value = bar ? parseInt(bar.textContent, 10) : 0;
    return isNaN(value) ? 0 : value;
  }

  function typedText(box) {
    return box.value === box.dataset.shown ? box.dataset.raw : box.value;
  }

  function formatBonus(text) {
    var shown = text;

    // Multiplier forms, for example: "2x ST", "3 times MA", or "twice Strength".
    shown = shown.replace(/\b(\d+(?:\.\d+)?)\s*(?:x|times?)\s*(ST|MA|Strength|Magic)\b/gi,
      function (match, multiplier, key) {
        var normalized = /^s/i.test(key) ? 'ST' : 'MA';
        var value = statValue(normalized) * parseFloat(multiplier);
        return '(' + roundDown(value) + ')';
      });

    shown = shown.replace(/\b(twice|thrice)\s*(ST|MA|Strength|Magic)\b/gi,
      function (match, multiplier, key) {
        var normalized = /^s/i.test(key) ? 'ST' : 'MA';
        var factor = /^twice/i.test(multiplier) ? 2 : 3;
        return '(' + roundDown(statValue(normalized) * factor) + ')';
      });

    // Half-stat forms, for example: "half ST", "1/2 MA", or "HALF Strength".
    shown = shown.replace(/\b(?:half\s*|1\s*\/\s*2\s*)(ST|MA|Strength|Magic)\b/gi,
      function (match, key) {
        var normalized = /^s/i.test(key) ? 'ST' : 'MA';
        return '(' + roundDown(statValue(normalized) / 2) + ')';
      });

    // Full-stat references outside existing parentheses, for example: "+ ST" or "+ MA".
    shown = shown.replace(/\b(ST|MA|Strength|Magic)\b/gi, function (match, key) {
      var normalized = /^s/i.test(key) ? 'ST' : 'MA';
      return '(' + statValue(normalized) + ')';
    });

    return shown;
  }

  function refresh(box) {
    if (document.activeElement === box) return;
    var raw = typedText(box);
    var shown = formatBonus(raw);
    box.dataset.raw = raw;
    box.dataset.shown = shown;
    box.value = shown;
  }

  function refreshAll() { boxes.forEach(refresh); }

  boxes.forEach(function (box) {
    box.addEventListener('focus', function () {
      box.value = typedText(box);
      box.dataset.raw = box.value;
      box.dataset.shown = '';
    });
    box.addEventListener('blur', function () {
      box.dataset.raw = box.value;
      refresh(box);
    });
    box.addEventListener('input', function () {
      box.dataset.raw = box.value;
      box.dataset.shown = '';
    });
  });

  // Recalculate when either stat bar changes or the effect text is refreshed/reset.
  ['ST', 'MA'].forEach(function (key) {
    var bar = document.querySelector('[data-stat="' + key + '"]');
    if (bar) new MutationObserver(refreshAll).observe(bar, { childList: true, characterData: true, subtree: true });
  });

  var skillContainer = document.getElementById('skills');
  if (skillContainer) new MutationObserver(refreshAll).observe(skillContainer, { childList: true, characterData: true, subtree: true });

  refreshAll();
})();
