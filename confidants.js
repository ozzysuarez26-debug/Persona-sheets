/* Shared Major Arcana confidant progress. */
(function () {
  'use strict';

  var KEY = 'persona-sheet-shared-confidants-v1';
  var DATA_VERSION = 3;
  var ARCANA = [
    'Fool', 'Magician', 'High Priestess', 'Empress', 'Emperor', 'Hierophant',
    'Lovers', 'Chariot', 'Justice', 'Hermit', 'Fortune', 'Strength',
    'Hanged Man', 'Death', 'Temperance', 'Devil', 'Tower', 'Star', 'Moon',
    'Sun', 'Judgement', 'World', 'Faith'
  ];
  var ARCANA_LABELS = { Fortune: 'Wheel of Fortune' };
  var PLAYER_ARCANA = [
    'Tower', 'Moon', 'Death', 'Judgement', 'Strength', 'Fool', 'High Priestess', 'World'
  ];
  var CONFIDANT_EFFECTS = {
    Empress: {
      1: 'Unlocks access to her experimental drugs.',
      2: 'Adds more items to stock.'
    },
    Hierophant: {
      1: "You learn a little about Bernie's mysterious friend.",
      2: 'Unlocks a full retreat that doubles movement when escaping.'
    },
    Star: {
      1: 'A future job at Hanako Kazuki’s shop is possible once it gains more customers.',
      2: 'You get hired at the shop after things settle down.',
      3: 'Meet Hanako’s daughter, Hana Misa.',
      4: 'Hanako shares that she misses her husband, Kentaro.'
    },
    Temperance: {
      1: 'Unlocks one free gym visit for one person.',
      2: 'Rin can help answer one exam question.'
    },
    Fortune: {
      1: 'Gana Jiyu has seen a small glimpse of your future.',
      2: 'A frightening sight appears in the vision.'
    },
    Magician: {
      1: 'Yuta challenges the group to Super Tetris.',
      2: 'Yuta will buy goods from the store that banned the group.',
      3: 'Yuta seems lonely and is grateful that you play with him.'
    },
    Devil: {
      1: 'Allows free entry to and exit from the Dark World at noon on any day.',
      2: 'Unlocks Special Fusions and persona storage.',
      3: 'The whole party can use Igor’s gift: a shared D7 roll.',
      4: 'Unlocks the guillotine for sacrificing personas to obtain a specific skill.',
      5: 'Unlocks free travel between discovered Velvet Room doors.'
    },
    Justice: {
      1: 'Shizo can estimate how strong enemies are before a fight.',
      2: 'As an action, Shizo can transfer up to 50 SP to someone within 5 feet.',
      3: 'At the start of each session, Shizo can pray to give one player Inspiration.',
      4: 'Reveals the truth about Shizo’s persona; you can now see it.'
    },
    Hermit: {
      1: 'Carlos seems to have something to tell you.',
      2: 'Improves ambushes: start a Hold Up from an ambush or against an outmatched enemy; unlocks new shop items.'
    },
    Chariot: {
      1: 'Jackie is starting to like Reign’s unusual friends.',
      2: 'Jackie is deeply troubled by Big Timmy’s disappearance.',
      3: 'Once per day, survive an instant-kill effect with 1 HP.'
    },
    Emperor: {
      1: 'You have seen a glimpse of the unknown.',
      2: 'Guiding Presence: nearby allies within 15 feet restore 10 HP at the start of their turns, up to half their max HP; also works outside combat.'
    },
    Sun: {
      1: 'Yoko Yoshida is grateful that you gave her hopeful political campaign your time.'
    },
    'Hanged Man': {
      1: 'Shigata Ichikuchi seems interested in giving the group odd jobs.'
    },
    Lovers: {
      1: 'Love can bloom in the most unlikely places.'
    },
    Faith: {
      1: 'Once per day, track weaknesses and scan one form.',
      2: 'Reveals the names of foes.'
    }
  };
  var PLAYER_ARCANA_EFFECTS = {

     1: {
      Tower: 'Baton Pass: give your Once More to an ally within 60 feet.',
      Moon: 'Baton Pass: give your Once More to an ally within 60 feet..',
      Death: 'Baton Pass: give your Once More to an ally within 60 feet.',
      Judgement: 'Baton Pass: give your Once More to an ally within 60 feet.',
      Strength: 'Baton Pass: give your Once More to an ally within 60 feet.',
      Fool: 'Baton Pass: give your Once More to an ally within 60 feet.',
      'High Priestess': 'Baton Pass: give your Once More to an ally within 60 feet.',
      World: 'Baton Pass: give your Once More to an ally within 60 feet.'
    },
    2: {
      Tower: 'Protect from Death: use a reaction to take damage in place of an ally within 10 feet.',
      Moon: 'Map Analysis: make a Proficiency or Knowledge check to reveal more of a zone map on entry.',
      Death: 'Give the Life: sacrifice your HP to transfer it to an ally as an action or bonus action.',
      Judgement: 'Item Toss: throw an item to an ally within 45 feet so they can use it.',
      Strength: 'Soul Touch: recover 5 SP when another character Baton Passes to you.',
      Fool: 'Reroll three rolls per day.',
      'High Priestess': 'Ailment Recovery: before your turn, a nearby ally within 5 feet has a 25% chance (reduced by half your Luck) to recover from a normal ailment.',
      World: 'Quick Switch: if your main persona dies, you can switch personas.'
    },
    3: {
      Tower: 'Item Enhancement: roll Proficiency to improve an item; DC 1-9 it breaks, 10-14 unchanged, 15-20 tier 2, 21-25 tier 3, 26-30 tier 4, and 31+ tier 5.',
      Moon: 'Quick Thinker: at the start of a fight, study one enemy and randomly learn one element weakness or resistance.',
      Death: 'Life Sacrifice: after a melee attack, sacrifice HP as a free action to deal equal Almighty damage, up to 200 HP.',
      Judgement: 'Heroic Masculinity: while a woman or child is within 15 feet, add 1d4 to attack and damage rolls and subtract 1d4 from incoming damage.',
      Strength: 'Strong Help: once per hour, add 1d6 to a party member’s skill check, including your own.',
      Fool: 'Luck of the Nine Lives: skill checks below 9 become 10.',
      'High Priestess': 'Party Helper: once per fight as a free action, add 1d8 to an ally combat roll within 60 feet.',
      World: 'Unlocks an extra persona slot, allowing three equipped personas.'
    },
    4: {
      Tower: 'Unlocks an extra persona slot, allowing three equipped personas.',
      Moon: 'Unlocks an extra persona slot, allowing three equipped personas.',
      Death: 'Unlocks an extra persona slot, allowing three equipped personas.',
      Judgement: 'Unlocks an extra persona slot, allowing three equipped personas.',
      Strength: 'Unlocks an extra persona slot, allowing three equipped personas.',
      Fool: 'Unlocks an extra persona slot, allowing three equipped personas.',
      'High Priestess': 'Unlocks an extra persona slot, allowing three equipped personas.',
      World: 'Quick Switching: use a bonus action to switch personas twice during your turn instead of once.'
    }
  };

  function mainPersonaNotes(rank) {
    var negotiation = rank === 10 ? 15 : rank + 6;
    var serviceDiscount = rank <= 2 ? 50 : rank <= 5 ? 60 : rank <= 8 ? 70 : 80;
    var notes = 'Universal player-Arcana benefits: +' + negotiation +
      ' to persona negotiations and ' + serviceDiscount + '% off for this Arcana.';
   // if (rank === 1) notes += ' Baton Pass: give your Once More to an ally within 60 feet.';
    return notes;
  }
  function legacyMainPersonaNotes(rank) {
    var notes = mainPersonaNotes(rank).replace('% off for this Arcana.', '% off Velvet Room services for this Arcana.');
    var effects = PLAYER_ARCANA_EFFECTS[rank];
    if (effects) {
      Object.keys(effects).forEach(function (name) { notes += ' ' + name + ': ' + effects[name]; });
    }
    return notes;
  }

  function universalPersonaNotes(rank) {
    var negotiation = rank === 10 ? 15 : rank + 6;
    var serviceDiscount = rank <= 2 ? 50 : rank <= 5 ? 60 : rank <= 8 ? 70 : 80;
    var notes = '+' + negotiation + ' to persona negotiations; ' +
      serviceDiscount + '% off for this Arcana.';
    if (rank === 1) notes += ' Baton Pass: give your Once More to an ally within 60 feet.';
    return notes;
  }
  function emptyPlayerArcanaRanks(name) {
    return Array.from({ length: 10 }, function (_, index) {
      var rank = index + 1;
      return {
        skills: PLAYER_ARCANA_EFFECTS[rank] && PLAYER_ARCANA_EFFECTS[rank][name] || '',
        universal: universalPersonaNotes(rank)
      };
    });
  }
  function emptyPlayerArcanaData() {
    var data = {};
    PLAYER_ARCANA.forEach(function (name) { data[name] = emptyPlayerArcanaRanks(name); });
    return data;
  }

  function emptyState() {
    var arcanas = {};
    function emptyRanks(notesForRank) {
      return Array.from({ length: 10 }, function (_, index) {
        return { completed: false, notes: notesForRank ? (notesForRank(index + 1) || '') : '' };
      });
    }
    function confidantNotes(name, rank) {
      var notes = CONFIDANT_EFFECTS[name] && CONFIDANT_EFFECTS[name][rank];
      if ([1, 3, 5, 7, 9].indexOf(rank) !== -1) {
        var discount = (rank + 1) / 2 * 10;
        notes = (notes ? notes + ' ' : '') +
          'Universal: ' + discount + '% off personas of this Arcana in the Persona Shop.';
      }
      return notes || '';
    }
    ARCANA.forEach(function (name) {
      arcanas[name] = emptyRanks(function (rank) { return confidantNotes(name, rank); });
    });
    return {
      dataVersion: DATA_VERSION,
      personalRank: 0,
      playerArcana: '',
      playerArcanaRanks: emptyPlayerArcanaData(),
      arcanas: arcanas
    };
  }

  function load() {
    var state = emptyState();
    try {
      var stored = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!stored || typeof stored !== 'object') return state;
      var needsSeed = Number(stored.dataVersion || 0) < DATA_VERSION;
      var rank = Number(stored.personalRank);
      state.personalRank = Number.isInteger(rank) ? Math.max(0, Math.min(10, rank)) : 0;
      if (PLAYER_ARCANA.indexOf(stored.playerArcana) !== -1) state.playerArcana = stored.playerArcana;
      ARCANA.forEach(function (name) {
        var ranks = stored.arcanas && stored.arcanas[name];
        if (!Array.isArray(ranks)) return;
        ranks.slice(0, 10).forEach(function (entry, index) {
          if (!entry || typeof entry !== 'object') return;
          state.arcanas[name][index] = {
            completed: entry.completed === true,
            notes: typeof entry.notes === 'string' && (entry.notes || !needsSeed) ?
              entry.notes : state.arcanas[name][index].notes
          };
        });
      });
      if (stored.playerArcanaRanks && typeof stored.playerArcanaRanks === 'object') {
        PLAYER_ARCANA.forEach(function (name) {
          var ranks = stored.playerArcanaRanks[name];
          if (!Array.isArray(ranks)) return;
          ranks.slice(0, 10).forEach(function (entry, index) {
            if (!entry || typeof entry !== 'object') return;
            state.playerArcanaRanks[name][index] = {
              skills: typeof entry.skills === 'string' ? entry.skills : state.playerArcanaRanks[name][index].skills,
              universal: typeof entry.universal === 'string' ? entry.universal : state.playerArcanaRanks[name][index].universal
            };
          });
        });
      }
      if (Array.isArray(stored.mainPersonaRanks)) {
        stored.mainPersonaRanks.slice(0, 10).forEach(function (entry, index) {
          if (!entry || typeof entry !== 'object') return;
          var rank = index + 1;
          var oldNotes = typeof entry.notes === 'string' ? entry.notes : '';
          var isOldDefault = oldNotes === legacyMainPersonaNotes(rank) ||
            oldNotes === mainPersonaNotes(rank) + (PLAYER_ARCANA_EFFECTS[rank] ?
              ' ' + Object.keys(PLAYER_ARCANA_EFFECTS[rank]).map(function (name) {
                return name + ': ' + PLAYER_ARCANA_EFFECTS[rank][name];
              }).join(' ') : '');
          if (needsSeed && state.playerArcana && !isOldDefault) {
            state.playerArcanaRanks[state.playerArcana][index].skills = oldNotes;
          }
        });
      }
      if (needsSeed) saveState(state);
    } catch (e) {}
    return state;
  }

  var state = load();
  function saveState(value) {
    try { localStorage.setItem(KEY, JSON.stringify(value)); } catch (e) {}
  }
  function save() {
    saveState(state);
  }

  var rankSelect = document.getElementById('selfArcanaRank');
  var list = document.getElementById('confidantList');
  if (!rankSelect || !list) return;

  rankSelect.innerHTML = '<option value="0">Not ranked</option>' +
    Array.from({ length: 10 }, function (_, index) {
      return '<option value="' + (index + 1) + '">Rank ' + (index + 1) + '</option>';
    }).join('');
  rankSelect.value = state.personalRank;

  var playerArcanaSelect = document.getElementById('playerArcanaSelect');
  var playerArcanaRanks = document.getElementById('playerArcanaRanks');
  function renderPlayerArcanaAbilities() {
    if (!playerArcanaRanks) return;
    if (PLAYER_ARCANA.indexOf(state.playerArcana) === -1) {
      playerArcanaRanks.innerHTML = '<p class="how">Choose your player Arcana to see its rank abilities.</p>';
      return;
    }
    var rows = state.playerArcanaRanks[state.playerArcana].map(function (entry, index) {
      var rank = index + 1;
      return '<tr><th scope="row">Rank ' + rank + '</th>' +
        '<td><textarea data-player-rank="' + index + '" data-player-field="skills" aria-label="Rank ' +
        rank + ' main skills" rows="2" placeholder="Add this rank’s main skills">' +
        escapeText(entry.skills) + '</textarea></td>' +
        '<td><textarea data-player-rank="' + index + '" data-player-field="universal" aria-label="Rank ' +
        rank + ' universal benefits" rows="2" placeholder="Add universal benefits for this rank">' +
        escapeText(entry.universal) + '</textarea></td></tr>';
    }).join('');
    playerArcanaRanks.innerHTML = '<div class="confidant-table-wrap"><table class="confidant-table player-rank-table">' +
      '<thead><tr><th scope="col">Rank</th><th scope="col">' + escapeText(state.playerArcana) +
      ' main skills</th><th scope="col">Universal benefits</th></tr></thead><tbody>' +
      rows + '</tbody></table></div>';
  }
  if (playerArcanaSelect) {
    playerArcanaSelect.innerHTML = '<option value="">Select a player Arcana</option>' +
      PLAYER_ARCANA.map(function (name) {
        return '<option value="' + escapeText(name) + '">' + escapeText(name) + '</option>';
      }).join('');
    playerArcanaSelect.value = state.playerArcana;
    playerArcanaSelect.addEventListener('change', function () {
      state.playerArcana = PLAYER_ARCANA.indexOf(playerArcanaSelect.value) === -1 ? '' : playerArcanaSelect.value;
      save();
      renderPlayerArcanaAbilities();
    });
    renderPlayerArcanaAbilities();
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
    return '<details class="confidant-arcana"><summary>' + escapeText(ARCANA_LABELS[name] || name) + '</summary>' +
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

  if (playerArcanaRanks) {
    playerArcanaRanks.addEventListener('input', function (event) {
      var field = event.target;
      var index = Number(field.getAttribute('data-player-rank'));
      var type = field.getAttribute('data-player-field');
      if (!state.playerArcanaRanks[state.playerArcana] || index < 0 || index > 9 ||
          (type !== 'skills' && type !== 'universal') || field.tagName !== 'TEXTAREA') return;
      state.playerArcanaRanks[state.playerArcana][index][type] = field.value;
      save();
    });
  }
})();
