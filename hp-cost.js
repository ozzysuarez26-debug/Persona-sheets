/* =====================================================================
   HP COST DISPLAY
   When a skill's Cost box holds a percentage of HP, like "10% HP", the
   box shows the real HP cost in brackets, like "10% HP (5)".

   - The cost is worked out from your MAX HP, so it updates when your level,
     Endurance, boosts or Guts change.
   - What you typed is never changed. Click the box to see and edit your own text;
     click away and the bracket comes back. Saves and backups keep your text only.
   - Rounding: set rules.hpCostRounding in config.js to "down" (default),
     "up" or "nearest".
   ===================================================================== */
(function () {
  'use strict';

  var boxes = [].slice.call(document.querySelectorAll('textarea[data-sk$=".c"]'));
  var hpMax = document.getElementById('hpMax');
  if (!boxes.length || !hpMax) return;

  var rules = (window.SHEET_CONFIG && window.SHEET_CONFIG.rules) || {};
  var rounding = rules.hpCostRounding || 'down';

  // Matches "10% HP", "10%hp", "10% hp", "10%HP", "10% of max HP", "HP 10%"
  var PERCENT_BEFORE = /(\d+(?:\.\d+)?)\s*%\s*(?:of\s+)?(?:max\s+)?HP\b/i;
  var PERCENT_AFTER = /\bHP\s*(\d+(?:\.\d+)?)\s*%/i;

  function round(n) {
    if (rounding === 'up') return Math.ceil(n - 1e-9);
    if (rounding === 'nearest') return Math.round(n);
    return Math.floor(n + 1e-9);
  }

  function costFor(text, maxHP) {
    var m = PERCENT_BEFORE.exec(text) || PERCENT_AFTER.exec(text);
    if (!m || !(maxHP > 0)) return null;
    return round(maxHP * parseFloat(m[1]) / 100);
  }

  function maxHP() { return parseInt(hpMax.textContent, 10) || 0; }

  // The text the person typed. If the box was changed by something else (like Reset sheet),
  // that new text becomes the typed text.
  function typedText(box) {
    return box.value === box.dataset.shown ? box.dataset.raw : box.value;
  }

  function refresh(box) {
    if (document.activeElement === box) return;          // never touch a box being edited
    var raw = typedText(box);
    var cost = costFor(raw, maxHP());
    var shown = cost === null ? raw : raw + ' (' + cost + ')';
    box.dataset.raw = raw;
    box.dataset.shown = shown;
    box.value = shown;
  }

  function refreshAll() { boxes.forEach(refresh); }

  boxes.forEach(function (box) {
    box.addEventListener('focus', function () {
      box.value = typedText(box);                       // show exactly what was typed
      box.dataset.raw = box.value;
      box.dataset.shown = '';
    });
    box.addEventListener('blur', function () {
      box.dataset.raw = box.value;
      refresh(box);
    });
  });

  // Recalculate whenever max HP changes (level, stats, boosts, Guts, base HP...).
  new MutationObserver(refreshAll).observe(hpMax, { childList: true, characterData: true, subtree: true });

  refreshAll();
})();
