/* Shared Major Arcana confidant progress. */
(function () {
  'use strict';

  var KEY = 'persona-sheet-shared-confidants-v1';
  var ARCANA = [
    'Fool', 'Magician', 'High Priestess', 'Empress', 'Emperor', 'Hierophant',
    'Lovers', 'Chariot', 'Justice', 'Hermit', 'Fortune', 'Strength',
    'Hanged Man', 'Death', 'Temperance', 'Devil', 'Tower', 'Star', 'Moon',
    'Sun', 'Judgement', 'World'
  ];

  function emptyState() {
    var arcanas = {};
    function emptyRanks() {
      return Array.from({ length: 10 }, function () {
        return { completed: false, notes: '' };
      });
    }
    ARCANA.forEach(function (name) {
      arcanas[name] = emptyRanks();
    });
    return { personalRank: 0, arcanas: arcanas, mainPersonaRanks: emptyRanks() };
  }

  function load() {
    var state = emptyState();
    try {
      var stored = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!stored || typeof stored !== 'object') return state;
      var rank = Number(stored.personalRank);
      state.personalRank = Number.isInteger(rank) ? Math.max(0, Math.min(10, rank)) : 0;
      ARCANA.forEach(function (name) {
        var ranks = stored.arcanas && stored.arcanas[name];
        if (!Array.isArray(ranks)) return;
        ranks.slice(0, 10).forEach(function (entry, index) {
          if (!entry || typeof entry !== 'object') return;
          state.arcanas[name][index] = {
            completed: entry.completed === true,
            notes: typeof entry.notes === 'string' ? entry.notes : ''
          };
        });
      });
      if (Array.isArray(stored.mainPersonaRanks)) {
        stored.mainPersonaRanks.slice(0, 10).forEach(function (entry, index) {
          if (!entry || typeof entry !== 'object') return;
          state.mainPersonaRanks[index] = {
            completed: entry.completed === true,
            notes: typeof entry.notes === 'string' ? entry.notes : ''
          };
        });
      }
    } catch (e) {}
    return state;
  }

  var state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  var rankSelect = document.getElementById('selfArcanaRank');
  var list = document.getElementById('confidantList');
  if (!rankSelect || !list) return;

  rankSelect.innerHTML = '<option value="0">Not ranked</option>' +
    Array.from({ length: 10 }, function (_, index) {
      return '<option value="' + (index + 1) + '">Rank ' + (index + 1) + '</option>';
    }).join('');
  rankSelect.value = state.personalRank;

  var mainPersonaList = document.getElementById('mainPersonaRanks');
  if (mainPersonaList) {
    mainPersonaList.innerHTML = '<div class="confidant-table-wrap"><table class="confidant-table">' +
      '<thead><tr><th scope="col">Rank</th><th scope="col">Reached</th>' +
      '<th scope="col">What this rank does</th></tr></thead><tbody>' +
      state.mainPersonaRanks.map(function (entry, index) {
        var rank = index + 1;
        return '<tr><th scope="row">Rank ' + rank + '</th>' +
          '<td><input type="checkbox" data-main-rank="' + index +
          '" aria-label="Main persona rank ' + rank + ' reached"' +
          (entry.completed ? ' checked' : '') + '></td>' +
          '<td><textarea data-main-rank="' + index +
          '" aria-label="Main persona rank ' + rank + ' notes" rows="2" placeholder="What does this rank do?">' +
          escapeText(entry.notes) + '</textarea></td></tr>';
      }).join('') + '</tbody></table></div>';
    mainPersonaList.addEventListener('input', function (event) {
      var field = event.target;
      var index = Number(field.getAttribute('data-main-rank'));
      if (field.getAttribute('data-main-rank') === null || index < 0 || index > 9) return;
      if (field.type === 'checkbox') state.mainPersonaRanks[index].completed = field.checked;
      else if (field.tagName === 'TEXTAREA') state.mainPersonaRanks[index].notes = field.value;
      else return;
      save();
    });
  }

  list.innerHTML = ARCANA.map(function (name) {
    var rows = state.arcanas[name].map(function (entry, index) {
      var rank = index + 1;
      return '<tr>' +
        '<th scope="row">Rank ' + rank + '</th>' +
        '<td><input type="checkbox" data-arcana="' + name + '" data-rank="' + index +
        '" aria-label="' + name + ' rank ' + rank + ' reached"' +
        (entry.completed ? ' checked' : '') + '></td>' +
        '<td><textarea data-arcana="' + name + '" data-rank="' + index +
        '" aria-label="' + name + ' rank ' + rank + ' notes" rows="2" placeholder="What does this rank do?">' +
        escapeText(entry.notes) + '</textarea></td>' +
        '</tr>';
    }).join('');
    return '<details class="confidant-arcana"><summary>' + name + '</summary>' +
      '<div class="confidant-table-wrap"><table class="confidant-table"><thead><tr>' +
      '<th scope="col">Rank</th><th scope="col">Reached</th><th scope="col">What this rank does</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></details>';
  }).join('');

  function escapeText(value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  rankSelect.addEventListener('change', function () {
    state.personalRank = Number(rankSelect.value);
    save();
  });

  list.addEventListener('input', function (event) {
    var field = event.target;
    var name = field.getAttribute('data-arcana');
    var index = Number(field.getAttribute('data-rank'));
    if (!name || !state.arcanas[name] || index < 0 || index > 9) return;
    if (field.type === 'checkbox') state.arcanas[name][index].completed = field.checked;
    else if (field.tagName === 'TEXTAREA') state.arcanas[name][index].notes = field.value;
    else return;
    save();
  });
})();
