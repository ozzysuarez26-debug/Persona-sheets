/* Inventory data for weapons, armor, and general items. */
(function () {
  'use strict';

  var C = window.SHEET_CONFIG;
  var KEY = 'persona-sheet-shared-inventory-v1';
  var REGISTRY_KEY = 'persona-sheet-personas-v1';
  var inventory = { weapons: [], armor: [], items: [] };

  function emptyInventory() {
    return { weapons: [], armor: [], items: [] };
  }

  function mergeInventory(target, source) {
    if (!source || typeof source !== 'object') return;
    ['weapons', 'armor', 'items'].forEach(function (type) {
      if (Array.isArray(source[type])) target[type] = target[type].concat(source[type]);
    });
  }

  function migrateLegacyInventory() {
    var keys = [C.storageKey];
    try {
      var registry = JSON.parse(localStorage.getItem(REGISTRY_KEY) || 'null');
      if (registry && Array.isArray(registry.personas)) {
        registry.personas.forEach(function (persona) {
          if (persona && typeof persona.storageKey === 'string' && keys.indexOf(persona.storageKey) === -1) {
            keys.push(persona.storageKey);
          }
        });
      }
    } catch (e) {}

    var migrated = emptyInventory();
    keys.forEach(function (key) {
      try {
        var state = JSON.parse(localStorage.getItem(key) || 'null');
        if (state) mergeInventory(migrated, state.inventory);
      } catch (e) {}
    });
    inventory = migrated;
  }

  function load() {
    var state = null;
    try { state = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (state && typeof state === 'object') {
      inventory = emptyInventory();
      mergeInventory(inventory, state);
    } else {
      migrateLegacyInventory();
      save();
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(inventory));
    } catch (e) {}
  }

  function escapeText(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function field(label, name, value, type) {
    var inputType = type || 'text';
    return '<label><span class="lab">' + escapeText(label) + '</span>' +
      '<input type="' + inputType + '" data-field="' + name + '" value="' + escapeText(value) + '">' +
      '</label>';
  }

  function checkboxField(label, name, checked) {
    return '<label><span class="lab">' + escapeText(label) + '</span>' +
      '<input type="checkbox" data-field="' + name + '"' + (checked ? ' checked' : '') + ' aria-label="' + escapeText(label) + '">' +
      '</label>';
  }

  function removeButton(type, index) {
    return '<button type="button" class="b inventory-remove" data-remove="' + type + '" data-index="' + index +
      '" aria-label="Remove inventory row">×</button>';
  }

  function renderWeapons() {
    var root = document.getElementById('weaponRows');
    if (!root) return;
    if (!inventory.weapons.length) {
      root.innerHTML = '<div class="inventory-empty">No weapons in inventory.</div>';
      return;
    }
    root.innerHTML = inventory.weapons.map(function (item, index) {
      return '<div class="inventory-row" data-row-type="weapon" data-index="' + index + '">' +
        field('Weapon', 'name', item.name) +
        field('Type', 'type', item.type) +
        field('Damage / Dice', 'damage', item.damage) +
        field('Qty', 'quantity', item.quantity || 1, 'number') +
        checkboxField('Equipped', 'equipped', item.equipped) +
        removeButton('weapon', index) +
        '</div>';
    }).join('');
  }

  function renderArmor() {
    var root = document.getElementById('armorRows');
    if (!root) return;
    if (!inventory.armor.length) {
      root.innerHTML = '<div class="inventory-empty">No armor in inventory.</div>';
      return;
    }
    root.innerHTML = inventory.armor.map(function (item, index) {
      return '<div class="inventory-row" data-row-type="armor" data-index="' + index + '">' +
        field('Armor', 'name', item.name) +
        field('Slot', 'slot', item.slot) +
        field('AC / Defense', 'defense', item.defense) +
        field('Qty', 'quantity', item.quantity || 1, 'number') +
        checkboxField('Equipped', 'equipped', item.equipped) +
        removeButton('armor', index) +
        '</div>';
    }).join('');
  }

  function renderItems() {
    var root = document.getElementById('itemRows');
    if (!root) return;
    if (!inventory.items.length) {
      root.innerHTML = '<div class="inventory-empty">No general items in inventory.</div>';
      return;
    }
    root.innerHTML = inventory.items.map(function (item, index) {
      return '<div class="inventory-row" data-row-type="item" data-index="' + index + '">' +
        field('Item', 'name', item.name) +
        field('Qty', 'quantity', item.quantity || 1, 'number') +
        checkboxField('Equipped', 'equipped', item.equipped) +
        field('Notes', 'notes', item.notes) +
        removeButton('item', index) +
        '</div>';
    }).join('');
  }

  function render() {
    renderWeapons();
    renderArmor();
    renderItems();
  }

  function bindRows(rootId, collectionName) {
    var root = document.getElementById(rootId);
    if (!root) return;

    root.addEventListener('input', function (e) {
      var input = e.target;
      var row = input.closest('[data-index]');
      if (!row) return;
      var index = Number(row.getAttribute('data-index'));
      var fieldName = input.getAttribute('data-field');
      if (!fieldName) return;
      var value = input.type === 'checkbox' ? input.checked :
        (input.type === 'number' ? Math.max(0, parseInt(input.value, 10) || 0) : input.value);
      inventory[collectionName][index][fieldName] = value;
      save();
    });

    root.addEventListener('change', function (e) {
      if (e.target.type !== 'checkbox') return;
      var input = e.target;
      var row = input.closest('[data-index]');
      if (!row) return;
      var index = Number(row.getAttribute('data-index'));
      inventory[collectionName][index][input.getAttribute('data-field')] = input.checked;
      save();
    });

    root.addEventListener('click', function (e) {
      var button = e.target.closest('[data-remove]');
      if (!button) return;
      var index = Number(button.getAttribute('data-index'));
      inventory[collectionName].splice(index, 1);
      save();
      render();
    });
  }

  var addWeapon = document.getElementById('addWeapon');
  var addArmor = document.getElementById('addArmor');
  var addItem = document.getElementById('addItem');

  if (addWeapon) addWeapon.addEventListener('click', function () {
    inventory.weapons.push({ name: '', type: '', damage: '', quantity: 1, equipped: false });
    save(); renderWeapons();
  });
  if (addArmor) addArmor.addEventListener('click', function () {
    inventory.armor.push({ name: '', slot: '', defense: '', quantity: 1, equipped: false });
    save(); renderArmor();
  });
  if (addItem) addItem.addEventListener('click', function () {
    inventory.items.push({ name: '', quantity: 1, equipped: false, notes: '' });
    save(); renderItems();
  });

  bindRows('weaponRows', 'weapons');
  bindRows('armorRows', 'armor');
  bindRows('itemRows', 'items');

  load();
  render();
})();
