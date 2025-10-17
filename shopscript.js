/*
This file is part of Shopping App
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

let stores = JSON.parse(localStorage.getItem("stores")) || [];
let selectedStore = localStorage.getItem("selectedStore") || "";
let editingItem = null;
let lastFocusedId = null;

// Global Standardværdier (fallback for uspecificerede butikker)
// VIGTIGT: Disse fungerer som global default, hvis en butik IKKE har settings
window.zeroMode = 0; // Default er 'Hide 0'
window.showCategory = JSON.parse(localStorage.getItem("showCategory")) !== false; // Bibehold den gamle globale default for showCategory


const storeSelect = document.getElementById("storeSelect");
const numberInput = document.getElementById("itemNumber");
const nameInput = document.getElementById("itemName");
const categorySelect = document.getElementById("itemCategory");
const filterSelect = document.getElementById("filterCategory");
const list = document.getElementById("list");
const totalDiv = document.getElementById("total");
const addBtn = document.getElementById("addBtn");
const toggleZeroBtn = document.getElementById("toggleZeroBtn");
const toggleCategoryBtn = document.getElementById("toggleCategoryBtn");


function saveStores() {
    localStorage.setItem("stores", JSON.stringify(stores));
}
window.saveStores = saveStores;


function getCurrentStore() {
    return stores.find(s => s.name === selectedStore);
}
window.getCurrentStore = getCurrentStore;

// ⭐ OPDATERET: Sikrer korrekt indlæsning af filterkategori ved butiksskift
function loadStoreSettings() {
    const store = getCurrentStore();
    let savedFilterValue = ""; // Variabel til midlertidig lagring af filterkategori

    if (!store) {
        // Hvis ingen butik er valgt, nulstiller vi UI-filteret og bruger de globale defaults
        filterSelect.value = "";
        window.zeroMode = 0; // Global default
        window.showCategory = JSON.parse(localStorage.getItem("showCategory")) !== false; // Global default

        // Sørg for at knap-tekster opdateres til default state
        if (typeof toggleAndTranslate === 'function') {
            toggleAndTranslate(true);
        }
        if (typeof updateCategoryButtonState === 'function') {
            updateCategoryButtonState();
        }
        return;
    }

    // 1. Nulstil/Initialiser globale defaults (sikkerheds-fallback)
    window.zeroMode = 0;
    window.showCategory = JSON.parse(localStorage.getItem("showCategory")) !== false;
    // filterSelect.value sættes IKKE her

    // 2. Hvis settings-objektet eksisterer i butikken, overskriv defaults
    if (store.settings) {
        // Opdater window-variablerne med butiksindstillingerne
        window.zeroMode = store.settings.zeroMode;
        window.showCategory = store.settings.showCategory;

        // Gem den gemte filterværdi midlertidigt
        savedFilterValue = store.settings.filterCategory || "";
    }

    // 3. Opdater UI-elementer (knapper og filter options)
    if (typeof renderCategoryOptions === 'function') {
        // ⭐ VIGTIGT: Opret filter options FØR vi sætter den valgte værdi
        renderCategoryOptions();
    }
    
    // ⭐ RETTELSE: Anvend den gemte filterværdi til UI-elementet, EFTER at valgmulighederne er skabt.
    filterSelect.value = savedFilterValue;

    if (typeof toggleAndTranslate === 'function') {
        // Opdaterer knapteksten for zeroMode uden at kalde renderList
        toggleAndTranslate(true);
    }
    if (typeof updateCategoryButtonState === 'function') {
        updateCategoryButtonState();
    }

    // Gen-render listen
    renderList();
}
window.loadStoreSettings = loadStoreSettings;


// ⭐ NY FUNKTION: Gemmer alle aktuelle indstillinger for den valgte butik (Atomisk Lagring)
function saveSettings(keyToUpdate, value) {
    const store = getCurrentStore();
    if (!store) return;

    // Lazy Initialization: Hvis settings mangler, opretter vi dem nu med de aktuelle globale værdier
    if (!store.settings) {
        store.settings = {
            // Bruger de aktuelle globale værdier, som er opdateret FØR denne kald
            zeroMode: window.zeroMode,
            showCategory: window.showCategory,
            filterCategory: filterSelect.value || ""
        };
    }

    // Opdater den specifikke værdi, der blev ændret
    if (keyToUpdate) {
        store.settings[keyToUpdate] = value;
    }

    // Gem hele stores-objektet
    saveStores();
}
window.saveSettings = saveSettings;


function changeStore() {
    selectedStore = storeSelect.value;
    localStorage.setItem("selectedStore", selectedStore);

    // VIGTIGT: Fjerner renderCategoryOptions herfra, da den kaldes i loadStoreSettings

    loadStoreSettings(); // ⭐ Indlæs butiksindstillinger når butik skiftes
}
window.changeStore = changeStore;


function toggleCheck(item) {
    item.checked = !item.checked;
    saveStores();
    renderList();
}
window.toggleCheck = toggleCheck;

function deleteItem(cat, itemId) {
    cat.items = cat.items.filter(i => i.id !== itemId);
    saveStores();
    renderList();
}
window.deleteItem = deleteItem;


// ⭐ OPDATERET FUNKTION: Tænder/slukker for kategori-visning - bruger saveSettings
function toggleCategoryDisplay() {
    const store = getCurrentStore();
    if (!store) return;

    // Opdater den globale variabel FØR lagring
    window.showCategory = !window.showCategory;

    // Gem den nye indstilling, som også initialiserer settings, hvis det mangler
    saveSettings('showCategory', window.showCategory);

    updateCategoryButtonState();
    renderList();
}
window.toggleCategoryDisplay = toggleCategoryDisplay;

// NY FUNKTION: Opdaterer knap farve/tekst
function updateCategoryButtonState() {
    // Bruger window.showCategory
    const currentState = window.showCategory;

    if (toggleCategoryBtn && typeof translations !== 'undefined' && typeof currentLang !== 'undefined') {
        const translationKey = translations?.[currentLang]?.shop?.["Select category"] || "Select category";
        // Forsøger at få det sidste ord (fx "Kategori" fra "Vælg kategori")
        const buttonText = translationKey.split(' ').pop() || "Kategori";

        toggleCategoryBtn.textContent = buttonText;

        // Sætter farveklasse
        if (currentState) {
            toggleCategoryBtn.classList.add("btn-green");
            toggleCategoryBtn.classList.remove("btn-red");
        } else {
            toggleCategoryBtn.classList.add("btn-red");
            toggleCategoryBtn.classList.remove("btn-green");
        }
    } else if (toggleCategoryBtn) {
        // Fallback hvis translations ikke er indlæst endnu
        toggleCategoryBtn.textContent = currentState ? "Kategori" : "Kategori";
        if (currentState) {
            toggleCategoryBtn.classList.add("btn-green");
            toggleCategoryBtn.classList.remove("btn-red");
        } else {
            toggleCategoryBtn.classList.add("btn-red");
            toggleCategoryBtn.classList.remove("btn-green");
        }
    }
}
window.updateCategoryButtonState = updateCategoryButtonState;

// ⭐ OPDATERET: Opdater filterkategori valg for at gemme indstillingen - bruger saveSettings
filterSelect.onchange = () => {
    // Gem den nye indstilling, som også initialiserer settings, hvis det mangler
    saveSettings('filterCategory', filterSelect.value);
    renderList();
};


// =================================================================
// FUNKTION: Opdaterer kun totalen, IKKE listen (Nødvendigt for Pris-fiks)
// ⭐ RETTET: Inkluderer nu filtrering baseret på selectedFilterCategory
// =================================================================
function updateTotalDisplay() {
    const store = getCurrentStore();
    if (!store) {
        totalDiv.textContent = `${translations?.[currentLang]?.shop?.["Total"] || "Total"}: 0.00 ${translations?.[currentLang]?.shop?.["£"] || "kr"}`;
        return;
    }

    let total = 0;

    // Hent den valgte filterkategori
    const selectedFilterCategory = store.settings?.filterCategory || filterSelect.value;

    store.categories.forEach(cat => {
        // ⭐ NY FILTERLOGIK: Tæller kun med, hvis ingen kategori er valgt, ELLER hvis kategori-navnet matcher filteret.
        if (!selectedFilterCategory || cat.name === selectedFilterCategory) {

            cat.items.forEach(item => {
                if (item.checked && item.price) {
                    // Brug parseFloat med '.' som decimaltegn for beregning
                    total += parseFloat(item.price.replace(",", ".")) * parseInt(item.number);
                }
            });
        }
    });

    // Brug toFixed(2) og erstat '.' med ',' for visning
    totalDiv.textContent = (translations?.[currentLang]?.shop?.["Total"] || "Total") + ": " + total.toFixed(2).replace(".", ",") + " " + (translations?.[currentLang]?.shop?.["£"] || "kr");
}
window.updateTotalDisplay = updateTotalDisplay;


function renderList() {
    if (!selectedStore) {
        list.innerHTML = `<li>${translations?.[currentLang]?.shop?.["Select store"] || "Select a store"}</li>`;
        updateTotalDisplay();
        updateCategoryButtonState(); // Sætter knap-status til default
        return;
    }

    list.innerHTML = "";
    const store = getCurrentStore();

    // Sikker læsning af filterkategori fra den indlæste state (enten fra settings eller default)
    const selectedCategory = store.settings?.filterCategory || filterSelect.value;

    const categories = store.categories.slice().sort((a, b) => a.name.localeCompare(b.name));

    [false, true].forEach(checkedState => {
        categories.forEach(cat => {
            if (!selectedCategory || cat.name === selectedCategory) {
                cat.items
                    .filter(item => item.checked === checkedState)
                    .filter(item => {
                        // Bruger window.zeroMode, som er opdateret fra butiksindstillingen (eller global default)
                        const qty = parseInt(item.number);
                        return window.zeroMode === 0 ||
                            (window.zeroMode === 1 && qty !== 0) ||
                            (window.zeroMode === 2 && qty === 0);
                    })
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .forEach(item => {
                        const li = document.createElement("li");
                        // Tilføj li-styling for at sikre kompakt linjehøjde
                        li.style.fontSize = "0.7rem";
                        li.style.borderRadius = "4px";

                        if (item.checked) li.classList.add("checked");

                        const itemContent = document.createElement("div");
                        itemContent.className = "item-content";

                        const top = document.createElement("div");
                        top.className = "top-line";

                        const itemLine = document.createElement("div");
                        itemLine.className = "item-line";

                        const numberSpan = document.createElement("span");
                        numberSpan.className = "item-number";
                        numberSpan.textContent = item.number;
                        numberSpan.dataset.id = item.id;
                        numberSpan.tabIndex = 0;
                        numberSpan.onclick = () => { if (typeof editItem === 'function') editItem(item, cat); };

                        const nameSpan = document.createElement("span");
                        nameSpan.className = "item-name";
                        nameSpan.textContent = item.name;
                        nameSpan.onclick = () => toggleCheck(item);

                        itemLine.append(numberSpan, nameSpan);

                        // PRICE INPUT PÅ TOP-LINJEN
                        const priceInput = document.createElement("input");
                        priceInput.type = "text";

                        priceInput.placeholder = translations?.[currentLang]?.shop?.["Price"] || "Price";
                        priceInput.value = item.price || "";

                        // GEMMER DATA NÅR FOKUS MISTES (inkl. automatisk 2-decimal formatering)
                        // ✅ ÆNDRET: Kalder renderList() for at genskabe elementet og lukke mobil-tastaturet
                        priceInput.onchange = (e) => {
                            let price = parseFloat(e.target.value.replace(",", "."));

                            // Gemmer altid med komma for visning, men bruger punktum for beregning internt
                            item.price = isNaN(price) ? "" : price.toFixed(2).replace(".", ",");

                            // Opdaterer feltets værdi, så den formaterede pris (med 2 decimaler) vises
                            e.target.value = item.price;
                            saveStores();
                            renderList(); // ⭐ NU Genshopper vi hele listen
                        };

                        priceInput.onfocus = (e) => {
                            // e.stopPropagation() fjernet
                            e.target.focus();
                            setTimeout(() => {
                                // Vælger al tekst i feltet, hvis feltet ikke er tomt
                                if (e.target.value.length > 0) {
                                    e.target.select();
                                }
                            }, 0);
                        };

                        priceInput.onclick = (e) => {
                            // e.stopPropagation() fjernet
                            e.target.focus();
                            setTimeout(() => {
                                // Vælger al tekst ved klik (hvis der er tekst)
                                if (e.target.value.length > 0) {
                                    e.target.select();
                                }
                            }, 0);
                        };

                        // Håndter Enter-tasten
                        // ✅ ÆNDRET: Fjernet blur/focus logikken
                        priceInput.onkeydown = (e) => {
                            e.stopPropagation();

                            if (e.key === 'Enter') {
                                e.preventDefault();

                                // Udløs 'change' eventet for at gemme og formatere prisen
                                // Da change nu kalder renderList(), lukkes tastaturet automatisk.
                                e.target.dispatchEvent(new Event('change'));
                            }
                        };

                        top.append(itemLine, priceInput);
                        itemContent.append(top);

                        // BETINGET VISNING AF KATEGORILINJEN (Bruger window.showCategory)
                        if (window.showCategory) {
                            const bottom = document.createElement("div");
                            bottom.className = "bottom-line";

                            const catSpan = document.createElement("span");

                            catSpan.textContent = `${translations?.[currentLang]?.shop?.["Category:"] || "Category"} ${cat.name}`;

                            bottom.append(catSpan);

                            itemContent.append(bottom);
                        }

                        // SLET-BAGGRUND
                        const deleteBackground = document.createElement("div");
                        deleteBackground.className = "delete-background";
                        deleteBackground.textContent = translations?.[currentLang]?.shop?.["Delete"] || "Delete";
                        deleteBackground.onclick = (e) => {
                            e.stopPropagation();
                            deleteItem(cat, item.id);
                        };

                        // SAML ELEMENTET
                        li.append(deleteBackground, itemContent);
                        li.querySelector(".item-number").dataset.id = item.id;

                        // INITIALISER SWIPE-LOGIKKEN
                        setupSwipe(li, itemContent, cat, item);

                        list.appendChild(li);

                        if (lastFocusedId) {
                            requestAnimationFrame(() => {
                                const focusedItem = document.querySelector(`[data-id="${lastFocusedId}"]`);
                                if (focusedItem) {
                                    const parentLi = focusedItem.closest("li");
                                    if (parentLi) {
                                        parentLi.classList.add("flash");
                                        parentLi.scrollIntoView({ behavior: "smooth", block: "center" });

                                        setTimeout(() => parentLi.classList.remove("flash"), 2000);
                                    }
                                }

                                lastFocusedId = null;
                            });
                        }

                    });
            }
        });
    });

    updateTotalDisplay();
    updateCategoryButtonState();
}
window.renderList = renderList;

// =================================================================
// SWIPE-TIL-SLET FUNKTION (Mus & Touch)
// =================================================================
let startX = 0;
let deltaX = 0;
let isDragging = false;
const SWIPE_THRESHOLD = 80;

function setupSwipe(listItem, contentElement, cat, item) {

    const resetPosition = () => {
        contentElement.style.transition = 'transform 0.3s ease-out';
        contentElement.style.transform = 'translateX(0px)';
        deltaX = 0;
        isDragging = false;
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
    };

    const onStart = (clientX, eventType) => {
        if (event.target.tagName === 'INPUT') return;
        startX = clientX;
        deltaX = 0;
        isDragging = true;
        contentElement.style.transition = 'none';

        if (eventType === 'mousedown') {
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        }
    };

    const onMove = (clientX) => {
        if (!isDragging) return;

        deltaX = clientX - startX;

        if (deltaX < 0) {
            contentElement.style.transform = `translateX(${deltaX}px)`;
        } else if (contentElement.style.transform !== 'translateX(0px)') {
            contentElement.style.transform = `translateX(0px)`;
        }
    };

    const onEnd = () => {
        if (!isDragging) return;

        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);

        if (deltaX < -SWIPE_THRESHOLD) {
            contentElement.style.transition = 'transform 0.3s ease-out';
            contentElement.style.transform = `translateX(-100px)`;
        } else {
            resetPosition();
        }
        isDragging = false;
        deltaX = 0;
    };


    // === Touch Event Handlers (Mobil) ===
    contentElement.addEventListener('touchstart', (e) => onStart(e.touches[0].clientX, 'touchstart'), { passive: true });
    contentElement.addEventListener('touchmove', (e) => onMove(e.touches[0].clientX), { passive: true });
    contentElement.addEventListener('touchend', onEnd);


    // === Mouse Event Handlers (Desktop) ===
    contentElement.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;

        // ⭐ KORREKTION: e.preventDefault() kaldes kun, hvis vi IKKE klikker på et input-felt.
        // Dette forhindrer, at inputfeltet mister evnen til at modtage tekst.
        if (e.target.tagName !== 'INPUT') {
            e.preventDefault();
        }

        onStart(e.clientX, 'mousedown');
    });

    const onMouseMove = (e) => onMove(e.clientX);
    const onMouseUp = onEnd;


    // Lukker swipe ved klik på item-name
    listItem.addEventListener('click', (e) => {
        if (contentElement.style.transform !== 'translateX(0px)' && contentElement.style.transform !== '' && e.target.className.includes("item-name")) {
            resetPosition();
            e.stopPropagation();
        }
    });

    const nameSpan = contentElement.querySelector('.item-name');
    if (nameSpan) {
        const originalToggleCheck = nameSpan.onclick;
        nameSpan.onclick = (e) => {
            if (contentElement.style.transform === 'translateX(0px)' || contentElement.style.transform === '') {
                originalToggleCheck(e);
            } else {
                e.stopPropagation();
                resetPosition();
            }
        };
    }
}
window.setupSwipe = setupSwipe;
