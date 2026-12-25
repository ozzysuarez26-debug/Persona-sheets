/* Multi-persona local save manager with portable JSON backup/import. */
(function () {
  'use strict';

  var CONFIG = window.SHEET_CONFIG;
  var REGISTRY_KEY = 'persona-sheet-personas-v1';
  var ACTIVE_KEY = REGISTRY_KEY + ':active';
  var INVENTORY_KEY = 'persona-sheet-shared-inventory-v1';
  var CONFIDANTS_KEY = 'persona-sheet-shared-confidants-v1';
  var PLAYER_ARCANA = ['Tower', 'Moon', 'Death', 'Judgement', 'Strength', 'Fool', 'High Priestess', 'World'];
  var registry;

  function makeId() {
    return 'p-' + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  }
  function emptyInventory() {
    return { weapons: [], armor: [], items: [] };
  }
  function mergeInventory(target, source) {
    if (!source || typeof source !== 'object') return;
    ['weapons', 'armor', 'items'].forEach(function (type) {
      if (Array.isArray(source[type])) target[type] = target[type].concat(source[type]);
    });
  }
  function mergeRankSlots(existingRanks, incomingRanks) {
    var merged = Array.isArray(existingRanks) ? existingRanks.slice(0, 10) : [];
    if (!Array.isArray(incomingRanks)) return merged;
    incomingRanks.slice(0, 10).forEach(function (rank, index) {
      if (!rank || typeof rank !== 'object') return;
      var existing = merged[index] || { completed: false, notes: '' };
      merged[index] = {
        completed: existing.completed === true || rank.completed === true,
        notes: typeof rank.notes === 'string' && rank.notes ? rank.notes :
          (typeof existing.notes === 'string' ? existing.notes : '')
      };
    });
    return merged;
  }
  function getSharedInventory() {
    try {
      var inventory = JSON.parse(localStorage.getItem(INVENTORY_KEY) || 'null');
      if (inventory && typeof inventory === 'object') {
        var normalized = emptyInventory();
        mergeInventory(normalized, inventory);
        return normalized;
      }
    } catch (e) { /* Use an empty shared inventory when no saved inventory exists. */ }
    return emptyInventory();
  }
  function mergeConfidants(target, source) {
    if (!source || typeof source !== 'object') return;
    target.dataVersion = Math.max(Number(target.dataVersion) || 0, Number(source.dataVersion) || 0);
    if (!target.arcanas || typeof target.arcanas !== 'object' || Array.isArray(target.arcanas)) target.arcanas = {};
    if (!target.playerArcana && typeof source.playerArcana === 'string') target.playerArcana = source.playerArcana;
    if (!target.playerArcanaRanks || typeof target.playerArcanaRanks !== 'object' || Array.isArray(target.playerArcanaRanks)) {
      target.playerArcanaRanks = {};
    }
    if (source.playerArcanaRanks && typeof source.playerArcanaRanks === 'object') {
      PLAYER_ARCANA.forEach(function (arcana) {
        var incomingRanks = source.playerArcanaRanks[arcana];
        if (!Array.isArray(incomingRanks)) return;
        if (!Array.isArray(target.playerArcanaRanks[arcana])) target.playerArcanaRanks[arcana] = [];
        incomingRanks.slice(0, 10).forEach(function (rank, index) {
          if (!rank || typeof rank !== 'object') return;
          var existing = target.playerArcanaRanks[arcana][index] || {};
          target.playerArcanaRanks[arcana][index] = {
            skills: typeof rank.skills === 'string' && rank.skills ? rank.skills :
              (typeof existing.skills === 'string' ? existing.skills : ''),
            universal: typeof rank.universal === 'string' && rank.universal ? rank.universal :
              (typeof existing.universal === 'string' ? existing.universal : '')
          };
        });
      });
    }
    var incomingRank = Number(source.personalRank);
    if (Number.isInteger(incomingRank)) {
      target.personalRank = Math.max(Number(target.personalRank) || 0, Math.max(0, Math.min(10, incomingRank)));
    }
    target.mainPersonaRanks = mergeRankSlots(target.mainPersonaRanks, source.mainPersonaRanks);
    if (source.arcanas && typeof source.arcanas === 'object') {
      Object.keys(source.arcanas).forEach(function (arcana) {
        target.arcanas[arcana] = mergeRankSlots(target.arcanas[arcana], source.arcanas[arcana]);
      });
    }
  }
  function normalizeRankSlots(ranks) {
    return Array.from({ length: 10 }, function (_, index) {
      var rank = Array.isArray(ranks) ? ranks[index] : null;
      return rank && typeof rank === 'object' ? {
        completed: rank.completed === true,
        notes: typeof rank.notes === 'string' ? rank.notes : ''
      } : { completed: false, notes: '' };
    });
  }
  function getSharedConfidants() {
    try {
      var stored = JSON.parse(localStorage.getItem(CONFIDANTS_KEY) || 'null');
      if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
        return {
          dataVersion: Number(stored.dataVersion) || 0,
          personalRank: Number.isInteger(Number(stored.personalRank)) ?
            Math.max(0, Math.min(10, Number(stored.personalRank))) : 0,
          playerArcana: typeof stored.playerArcana === 'string' ? stored.playerArcana : '',
          arcanas: stored.arcanas && typeof stored.arcanas === 'object' && !Array.isArray(stored.arcanas) ?
            stored.arcanas : {},
          mainPersonaRanks: normalizeRankSlots(stored.mainPersonaRanks),
          playerArcanaRanks: stored.playerArcanaRanks && typeof stored.playerArcanaRanks === 'object' &&
            !Array.isArray(stored.playerArcanaRanks) ? stored.playerArcanaRanks : {}
        };
      }
    } catch (e) {
      return {
        dataVersion: 0, personalRank: 0, playerArcana: '', arcanas: {},
        mainPersonaRanks: normalizeRankSlots([]), playerArcanaRanks: {}
      };
    }
    return {
      dataVersion: 0, personalRank: 0, playerArcana: '', arcanas: {},
      mainPersonaRanks: normalizeRankSlots([]), playerArcanaRanks: {}
    };
  }
  function readRegistry() {
    try {
      var parsed = JSON.parse(localStorage.getItem(REGISTRY_KEY) || 'null');
      if (parsed && Array.isArray(parsed.personas)) {
        return { personas: parsed.personas.filter(function (p) {
          return p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.storageKey === 'string';
        }) };
      }
    } catch (e) { /* Start from the existing single-sheet save below. */ }
    return null;
  }
  function persistRegistry() {
    localStorage.setItem(REGISTRY_KEY, JSON.stringify(registry));
  }

  registry = readRegistry();
  if (!registry || !registry.personas.length) {
    registry = { personas: [{ id: makeId(), name: 'Persona 1', storageKey: CONFIG.storageKey }] };
    persistRegistry();
  }

  var activeId = localStorage.getItem(ACTIVE_KEY);
  var active = registry.personas.find(function (p) { return p.id === activeId; }) || registry.personas[0];
  localStorage.setItem(ACTIVE_KEY, active.id);
  CONFIG.storageKey = active.storageKey;

  var panel = document.createElement('section');
  panel.className = 'panel ctl';
  panel.setAttribute('aria-label', 'Persona save manager');
  var heading = document.createElement('h2');
  heading.textContent = 'Personas and transfer';
  panel.appendChild(heading);

  var row = document.createElement('div');
  row.className = 'row';
  var selectWrap = document.createElement('div');
  var label = document.createElement('label');
  label.htmlFor = 'personaSelect';
  label.textContent = 'Current persona';
  var select = document.createElement('select');
  select.id = 'personaSelect';
  select.setAttribute('aria-label', 'Choose persona');
  selectWrap.appendChild(label);
  selectWrap.appendChild(select);
  row.appendChild(selectWrap);

  function addButton(text, action) {
    var button = document.createElement('button');
    button.className = 'b';
    button.type = 'button';
    button.textContent = text;
    button.addEventListener('click', action);
    row.appendChild(button);
    return button;
  }
  var message = document.createElement('p');
  message.className = 'msg';
  message.setAttribute('role', 'status');
  message.setAttribute('aria-live', 'polite');

  function refreshSelect() {
    select.textContent = '';
    registry.personas.forEach(function (p) {
      var option = document.createElement('option');
      option.value = p.id;
      option.textContent = p.name;
      option.selected = p.id === active.id;
      select.appendChild(option);
    });
  }
  function showError(text) { message.textContent = text; }
  function reloadTo(persona) {
    try {
      persistRegistry();
      localStorage.setItem(ACTIVE_KEY, persona.id);
      window.location.reload();
    } catch (e) {
      showError('Could not save the persona list in this browser. Check available storage space.');
    }
  }

  select.addEventListener('change', function () {
    var next = registry.personas.find(function (p) { return p.id === select.value; });
    if (next) reloadTo(next);
  });
  addButton('New persona', function () {
    var name = window.prompt('Name this persona:', 'New persona');
    if (name === null) return;
    name = name.trim().slice(0, 80);
    if (!name) { showError('Please enter a persona name.'); return; }
    var next = { id: makeId(), name: name, storageKey: 'persona-sheet-' + makeId() };
    registry.personas.push(next);
    try { localStorage.removeItem(next.storageKey); reloadTo(next); }
    catch (e) { registry.personas.pop(); showError('Could not create a persona. Browser storage may be full.'); }
  });
  addButton('Rename', function () {
    var name = window.prompt('Rename this persona:', active.name);
    if (name === null) return;
    name = name.trim().slice(0, 80);
    if (!name) { showError('Please enter a persona name.'); return; }
    active.name = name;
    try { persistRegistry(); refreshSelect(); showError('Persona renamed.'); }
    catch (e) { showError('Could not save the persona name.'); }
  });
  addButton('Delete', function () {
    if (!window.confirm('Delete "' + active.name + '" and its saved data? This cannot be undone.')) return;
    var old = active;
    registry.personas = registry.personas.filter(function (p) { return p.id !== old.id; });
    try { localStorage.removeItem(old.storageKey); }
    catch (e) { showError('Could not delete the saved persona.'); return; }
    if (!registry.personas.length) {
      active = { id: makeId(), name: 'Persona 1', storageKey: CONFIG.storageKey };
      registry.personas.push(active);
    } else active = registry.personas[0];
    reloadTo(active);
  });

  var fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'application/json,.json';
  fileInput.hidden = true;
  fileInput.setAttribute('aria-label', 'Choose persona backup file');
  addButton('Export personas', function () {
    try {
      var payload = {
        format: 'persona-sheets-backup',
        version: 1,
        exportedAt: new Date().toISOString(),
        sharedInventory: getSharedInventory(),
        sharedConfidants: getSharedConfidants(),
        personas: registry.personas.map(function (p) {
          var raw = localStorage.getItem(p.storageKey);
          var state = raw ? JSON.parse(raw) : {};
          delete state.inventory;
          return { name: p.name, state: state };
        })
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'persona-sheets-backup.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showError('Backup downloaded. Move that JSON file to your other device, then import it there.');
    } catch (e) { showError('Could not export. Browser storage may be unavailable or full.'); }
  });
  addButton('Import backup', function () { fileInput.click(); });
  fileInput.addEventListener('change', function () {
    var file = fileInput.files && fileInput.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onerror = function () { showError('Could not read that file.'); };
    reader.onload = function () {
      try {
        var backup = JSON.parse(reader.result);
        if (!backup || backup.format !== 'persona-sheets-backup' || backup.version !== 1 ||
            !Array.isArray(backup.personas) || !backup.personas.length || backup.personas.length > 100) {
          throw new Error('This is not a supported Persona Sheets backup.');
        }
        var imported = backup.personas.map(function (p) {
          if (!p || typeof p.name !== 'string' || !p.state || typeof p.state !== 'object' || Array.isArray(p.state)) {
            throw new Error('The backup contains an invalid persona.');
          }
          return {
            id: makeId(),
            name: (p.name.trim().slice(0, 80) || 'Imported persona'),
            storageKey: 'persona-sheet-' + makeId(),
            state: p.state
          };
        });
        var importedInventory = emptyInventory();
        if (Object.prototype.hasOwnProperty.call(backup, 'sharedInventory')) {
          mergeInventory(importedInventory, backup.sharedInventory);
        } else {
          imported.forEach(function (p) { mergeInventory(importedInventory, p.state.inventory); });
        }
        imported.forEach(function (p) { delete p.state.inventory; });
        imported.forEach(function (p) { localStorage.setItem(p.storageKey, JSON.stringify(p.state)); });
        imported.forEach(function (p) { delete p.state; registry.personas.push(p); });
        persistRegistry();
        var sharedInventory = getSharedInventory();
        mergeInventory(sharedInventory, importedInventory);
        localStorage.setItem(INVENTORY_KEY, JSON.stringify(sharedInventory));
        if (backup.sharedConfidants && typeof backup.sharedConfidants === 'object') {
          var sharedConfidants = getSharedConfidants();
          mergeConfidants(sharedConfidants, backup.sharedConfidants);
          localStorage.setItem(CONFIDANTS_KEY, JSON.stringify(sharedConfidants));
        }
        refreshSelect();
        showError('Imported ' + imported.length + ' persona(s). Choose one from the list to open it.');
      } catch (e) {
        showError(e.message || 'Import failed. Check the backup file and available browser storage.');
      }
      fileInput.value = '';
    };
    reader.readAsText(file);
  });

  refreshSelect();
  panel.appendChild(row);
  panel.appendChild(fileInput);
  panel.appendChild(message);
  var wrap = document.querySelector('.wrap');
  var footer = document.querySelector('.foot');
  if (wrap) wrap.insertBefore(panel, footer || null);
})();
