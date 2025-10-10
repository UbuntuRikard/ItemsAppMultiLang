/*
This file is part of Indkøbs App - Denne app er kun på dansk her lige nu.
Copyright (C) 2025 Rikard Svenningsen

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.
*/

let translations = {};

let currentLang = localStorage.getItem('selectedLang') || 'en';
let isEditing = false; 


async function loadTranslations() {
    try {
        const response = await fetch('lang.json');
        translations = await response.json();
        console.log("Oversættelser indlæst:", translations); // Debugging
        applyTranslations(); 
    } catch (error) {
        console.error('Kunne ikke indlæse oversættelser:', error);
    }
}
window.loadTranslations = loadTranslations;

function loadStores() {
  storeSelect.innerHTML = ''; // Clear options first

  
  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = translations[currentLang]?.shop?.["Select store"] || "Select store";
  storeSelect.appendChild(defaultOption);

  const sorted = [...stores].sort((a, b) => a.name.localeCompare(b.name));
  sorted.forEach(s => {
    const option = document.createElement("option");
    option.value = s.name;
    option.textContent = s.name;
    storeSelect.appendChild(option);
  });

  if (selectedStore && stores.some(s => s.name === selectedStore)) {
    storeSelect.value = selectedStore;
    // Kalder loadStoreSettings, som er rettet til at initialisere alt korrekt
    if (typeof loadStoreSettings === 'function') {
        loadStoreSettings(); 
    } else {
        renderList(); 
    }
  } else {
    // Hvis ingen butik er valgt, eller butikken ikke findes
    if (typeof loadStoreSettings === 'function') {
        loadStoreSettings(); // VIGTIGT: Kalder loadStoreSettings for at sikre, at globale defaults og UI er sat
    } else {
        renderList();
    }
  }
}
window.loadStores = loadStores;

function DOMAIN_LABEL() {
  const { protocol, hostname, port } = window.location;
  let host = hostname;
  if (protocol !== "https:" && port && port !== "80") {
    host += ":" + port;
  }

  const browserMsg = translations[currentLang]?.warning?.["browser_msg"] || "";

  return host + "\n" + browserMsg + "\n\n";
}
window.DOMAIN_LABEL = DOMAIN_LABEL;


function upcase(text) {
  return text.toUpperCase();
}
window.upcase = upcase;


function renderCategoryOptions() {
  categorySelect.innerHTML = '';
  filterSelect.innerHTML = '';

  
  const defaultCategoryOption = document.createElement("option");
  defaultCategoryOption.value = "";
  defaultCategoryOption.textContent = translations[currentLang]?.shop?.["Select category"] || "Select category";
  categorySelect.appendChild(defaultCategoryOption);

  const defaultFilterOption = document.createElement("option");
  defaultFilterOption.value = "";
  defaultFilterOption.textContent = translations[currentLang]?.shop?.["All Categories"] || "All Categories";
  filterSelect.appendChild(defaultFilterOption);

  const store = getCurrentStore();
  if (store) {
    const sorted = [...store.categories].sort((a, b) => a.name.localeCompare(b.name));
    sorted.forEach(cat => {
      const opt1 = document.createElement("option");
      opt1.value = cat.name;
      opt1.textContent = cat.name;
      categorySelect.appendChild(opt1);

      const opt2 = document.createElement("option");
      opt2.value = cat.name;
      opt2.textContent = cat.name;
      filterSelect.appendChild(opt2);
    });
     // VIGTIGT: Sæt filteret til den gemte værdi efter oprettelsen af muligheder
     // Bruger nu window.showCategory, som er indlæst/opdateret i loadStoreSettings
     filterSelect.value = getCurrentStore()?.settings?.filterCategory || "";

  }
}
window.renderCategoryOptions = renderCategoryOptions;

// 🔄 **Anvend oversættelser til hele siden**
function applyTranslations() {
    if (!translations[currentLang] || !translations[currentLang].shop) {
        console.error("Oversættelser mangler:", translations);
        return;
    }

    const texts = translations[currentLang].shop;

    
    document.getElementById('htmlTag').setAttribute('lang', currentLang);

    
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        // Undgå at overskrive knapper, der styres af funktioner
        if (el.id === 'toggleZeroBtn' || el.id === 'toggleCategoryBtn') return; 

        if (texts[key]) {
            el.textContent = texts[key];
        }
    });

    
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (texts[key]) {
            el.placeholder = texts[key];
        }
    });

    updateButtonText(); 
    
    // Sørg for at nul-knap og kategori-knap får korrekte tekster/farver ved sprogskift
    if (typeof toggleAndTranslate === 'function') {
        toggleAndTranslate(true); // 'true' forhindrer gen-render
    }
    if (typeof updateCategoryButtonState === 'function') {
        updateCategoryButtonState();
    }
}
window.applyTranslations = applyTranslations;

function updateButtonText() {
    const addBtn = document.getElementById("addBtn");
    if (!addBtn) {
        console.error("Kunne ikke finde addBtn!");
        return;
    }

    const key = isEditing ? "Save" : "Add item"; // Rettet til "Save" fra tidligere "Update item"
    const translation = translations[currentLang]?.shop?.[key];

    if (!translation) {
        console.error(`Mangler oversættelse for '${key}' i sprogfilen!`);
        return;
    }

    addBtn.textContent = translation;
}
window.updateButtonText = updateButtonText;

// 🔄 **Toggle-knap (Show all, Hide 0, Only 0)**
// ⭐ OPDATERET: Bruger den nye saveSettings-funktion til at gemme zeroMode pr. butik
function toggleAndTranslate(noRender = false) { 
    const store = getCurrentStore(); 
    
    // Opdater den globale mode FØR lagring, KUN hvis vi toggler, IKKE hvis vi kun render UI
    if (!noRender) {
        window.zeroMode = (window.zeroMode + 1) % 3;
    }
    
    if (store && !noRender) {
        // Gem den nye indstilling, som også initialiserer settings, hvis det mangler
        if (typeof saveSettings === 'function') {
             saveSettings('zeroMode', window.zeroMode);
        }
    } 

    const labels = [
        translations[currentLang]?.shop?.["Hide 0"] || "Hide 0",
        translations[currentLang]?.shop?.["Only 0"] || "Only 0",
        translations[currentLang]?.shop?.["Show all"] || "Show all"
    ];

    // Opdater knaptekst med oversættelse (bruger den aktuelle window.zeroMode)
    document.getElementById("toggleZeroBtn").textContent = labels[window.zeroMode];

    if (!noRender) { 
        renderList();
    }
}
window.toggleAndTranslate = toggleAndTranslate;


function startEditWithTranslation(item, cat) {
    numberInput.value = item.number;
    nameInput.value = item.name;
    categorySelect.value = cat.name;
    editingItem = { item, cat };

    isEditing = true; 
    updateButtonText(); 

    lastFocusedId = item.id;
    numberInput.focus();
}
window.startEditWithTranslation = startEditWithTranslation;


function editItem(item, cat) {
  numberInput.value = item.number;
  nameInput.value = item.name;
  categorySelect.value = cat.name;
  editingItem = { item, cat };
  isEditing = true;
  updateButtonText();
  lastFocusedId = item.id;
  numberInput.focus();
}
window.editItem = editItem;


function handleItemAction() {
    if (!selectedStore) {
        alert(DOMAIN_LABEL() + upcase(translations[currentLang].warning["select_store"]));
        return;
    }

    const qty = numberInput.value.trim();
    const name = nameInput.value.trim();
    const catName = categorySelect.value;

    if (qty === "" || isNaN(qty) || qty < 0 || qty > 999) {
        alert(DOMAIN_LABEL() + upcase(translations[currentLang].warning["qty_alert"]));
        return;
    }

    if (name === "" || catName === "") {
        alert(DOMAIN_LABEL() + upcase(translations[currentLang].warning["cat_name_alert"]));
        return;
    }

    const store = getCurrentStore();
    const cat = store.categories.find(c => c.name === catName);

    if (editingItem) {
        const oldCat = editingItem.cat;
        const item = editingItem.item;

        if (oldCat.name !== catName) {
            oldCat.items = oldCat.items.filter(i => i.id !== item.id);
            const newItem = { ...item, number: qty, name, category: catName };
            cat.items.push(newItem);
        } else {
            Object.assign(item, { number: qty, name });
        }
		lastFocusedId = item.id; //The item changed
        editingItem = null;
        isEditing = false;
    } else {
        cat.items.push({ id: crypto.randomUUID(), number: qty, name, price: "", checked: false });
    }

    numberInput.value = "";
    nameInput.value = "";
    categorySelect.value = "";

    saveStores();
    renderList();
    updateButtonText(); 
}
window.handleItemAction = handleItemAction;

window.onload = loadTranslations;
