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
let selectedStore = localStorage.getItem("selectedStoreCategory") || "";
let editingCategoryName = null;
let lastEditedCategory = null;
let editingStoreName = null; // NY VARIABEL: Holder navnet på butikken, der redigeres

const storeSelect = document.getElementById("storeSelect");
const categoryInput = document.getElementById("categoryName");
const newStoreInput = document.getElementById("newStoreName");
const categoryList = document.getElementById("categoryList");
const categoryBtn = document.getElementById("categoryBtn");
const editStoreBtn = document.getElementById("editStoreBtn"); // NYT: Hent knap-elementet

function saveStores() {
  localStorage.setItem("stores", JSON.stringify(stores));
}

function isAndroidWebView() {
  return (typeof Android !== "undefined" && typeof Android.saveData === "function");
}

function updateCategoryButtonText() {
  categoryBtn.textContent = translate(
    editingCategoryName ? "Update Category" : "Add Category"
  );
}

// NY FUNKTION: Henter det første eller sidste ord fra en oversættet streng (til dynamisk knaptekst)
function getWord(key, position) {
  const text = translate(key) || key;
  const words = text.split(/\s+/);
  if (position === 'first') return words[0];
  if (position === 'last') return words[words.length - 1];
  return text;
}

// NY FUNKTION: Opdaterer teksten på Edit/Update Store knappen baseret på tilstand
function updateStoreButtonText() {
  if (!editStoreBtn) return;
  
  // Hent orddele fra eksisterende oversættelser
  const storeWord = getWord("Add Store", 'last'); // F.eks. "Store" / "butik"
  
  if (editingStoreName) {
    // TILSTAND: Opdatering. Tekst: Første ord i "Update Category" + Sidste ord i "Add Store"
    const updateWord = getWord("Update Category", 'first');
    editStoreBtn.textContent = `${updateWord} ${storeWord}`;
    // Farveændring fjernet her
  } else {
    // TILSTAND: Redigering. Tekst: "Edit" + Sidste ord i "Add Store"
    const editWord = translate("Edit");
    editStoreBtn.textContent = `${editWord} ${storeWord}`;
    // Farveændring fjernet her
  }
}

function loadStores() {
  storeSelect.innerHTML = `<option value="">${translate("Select store")}</option>`;
  stores.forEach(store => {
    const option = document.createElement("option");
    option.value = store.name;
    option.textContent = store.name;
    storeSelect.appendChild(option);
  });
  storeSelect.value = selectedStore;
}

function sortStoresDropdown() {
  const current = storeSelect.value;
  const sorted = [...stores].sort((a, b) =>
    a.name.localeCompare(b.name, 'da', { sensitivity: 'base' })
  );

  storeSelect.innerHTML = `<option value="">${translate("Select store")}</option>`;
  sorted.forEach(store => {
    const option = document.createElement("option");
    option.value = store.name;
    option.textContent = store.name;
    storeSelect.appendChild(option);
  });

  storeSelect.value = current;
}

function changeStore() {
  selectedStore = storeSelect.value;
  localStorage.setItem("selectedStoreCategory", selectedStore);
  editingCategoryName = null;
  editingStoreName = null; // Nulstil butiksredigeringstilstand
  categoryInput.value = "";
  newStoreInput.value = ""; // Ryd inputfeltet for butiksnavn
  updateCategoryButtonText();
  updateStoreButtonText(); // NYT KALD
  renderCategories();
}

function addStore() {
  // Nulstil redigeringstilstanden, hvis man vælger at tilføje en ny butik
  editingStoreName = null; 
  updateStoreButtonText();

  const name = newStoreInput.value.trim();
  if (name === "") return alert(domain_label() + upcase(translate("store_empty_alert")));
  if (stores.find(b => b.name === name)) return alert(domain_label() + upcase(translate("store_dub")));
  stores.push({ name, categories: [] });
  newStoreInput.value = "";
  saveStores();
  loadStores();
  storeSelect.value = name; // Vælg den nye butik
  changeStore(); // Opdater UI
}

function deleteStore() {
  if (!selectedStore) return alert(domain_label() + upcase(translate("store_delete")));
  if (!confirm(domain_label() + upcase(translate("store_del_yes_no")))) return;
  stores = stores.filter(b => b.name !== selectedStore);
  selectedStore = "";
  localStorage.removeItem("selectedStoreCategory");
  saveStores();
  loadStores();
  renderCategories();
  editingStoreName = null; // Sikre nulstilling efter sletning
  updateStoreButtonText();
}

// NY FUNKTION: Håndterer redigeringstilstand og opdatering af butiksnavn
function editOrUpdateStore() {
  if (!selectedStore) {
    alert(domain_label() + upcase(translate("store_select")));
    return;
  }
  const store = stores.find(b => b.name === selectedStore);
  if (!store) return;

  if (editingStoreName) {
    // TILSTAND: Opdater Butik (Knaptekst er "Update Store")
    const newName = newStoreInput.value.trim();
    if (newName === "") return alert(domain_label() + upcase(translate("store_empty_alert")));
    
    // Tjek for duplikatnavne, undtagen det nuværende navn
    const isDuplicate = stores.some(b => b.name === newName && b.name !== editingStoreName);
    if (isDuplicate) return alert(domain_label() + upcase(translate("store_dub")));
    
    // 1. Opdater navn i array
    store.name = newName;
    
    // 2. Opdater localStorage og state
    localStorage.setItem("selectedStoreCategory", newName);
    selectedStore = newName;

    // 3. Nulstil tilstand
    editingStoreName = null;
    newStoreInput.value = "";
    
    // 4. Opdater UI
    saveStores();
    loadStores();
    storeSelect.value = newName; // Sørg for at dropdown er på det nye navn
    renderCategories();
    
  } else {
    // TILSTAND: Rediger Butik (Knaptekst er "Edit Store")
    editingStoreName = selectedStore;
    newStoreInput.value = selectedStore; // Sæt nuværende navn i skriveboksen
    newStoreInput.focus();
  }

  updateStoreButtonText(); // Opdater knapteksten i begge tilfælde
}

function addOrUpdateCategory() {
  if (!selectedStore) return alert(domain_label() + upcase(translate("store_select")));
  const name = categoryInput.value.trim();
  if (name === "") return alert(domain_label() + upcase(translate("cat_empty")));
  const store = stores.find(b => b.name === selectedStore);
  if (!store) return;

  if (editingCategoryName !== null) {
    const cat = store.categories.find(c => c.name === editingCategoryName);
    if (cat) {
      cat.name = name;
      lastEditedCategory = name;
    }
    editingCategoryName = null;
  } else {
    if (store.categories.find(c => c.name === name)) return alert(domain_label() + upcase(translate("cat_dub")));
    store.categories.push({ name, items: [] });
    lastEditedCategory = name;
  }

  categoryInput.value = "";
  updateCategoryButtonText();
  saveStores();
  renderCategories();

  setTimeout(() => {
    const id = "cat-" + lastEditedCategory.replace(/\s+/g, "-");
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.classList.add("highlight");
      setTimeout(() => target.classList.remove("highlight"), 2000);
    }
  }, 100);
}
  function exportData() {
    if (!confirm(domain_label() + upcase(translate("export_mes")))) return;

    const dataStr = JSON.stringify(stores, null, 2);

    if (isAndroidWebView()) {
      Android.saveData("stores.json", dataStr);
      alert(domain_label() + upcase(translate("data_saved")));
    } else {
      const blob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "stores.json";
      a.click();
      URL.revokeObjectURL(url);
    }
  }

  function importData() {
    if (!confirm(domain_label() + upcase(translate("import_mes")))) return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = event => {
        try {
          const imported = JSON.parse(event.target.result);
          if (!Array.isArray(imported)) throw new Error("Format error.");
          stores = imported;
          saveStores();
          loadStores();
          renderCategories();
          alert(domain_label() + upcase(translate("data_imported")));
        } catch (err) {
          alert(domain_label() + upcase(translate("data_error")) + " " + err.message);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }
function deleteCategory(name) {
  const store = stores.find(b => b.name === selectedStore);
  if (!store) return alert(domain_label() + upcase(translate("cat_delete")));
  if (!confirm(domain_label() + upcase(translate("cat_delete_yes_no")))) return;
  store.categories = store.categories.filter(c => c.name !== name);
  saveStores();
  renderCategories();
}

/*
function deleteCategory(name) {
  const store = stores.find(b => b.name === selectedStore);
  if (!store) return;
  store.categories = store.categories.filter(c => c.name !== name);
  saveStores();
  renderCategories();
}
*/
function editCategory(name) {
  categoryInput.value = name;
  editingCategoryName = name;
  updateCategoryButtonText();
  categoryInput.focus();
}

function renderCategories() {
  categoryList.innerHTML = "";
  const store = stores.find(b => b.name === selectedStore);
  if (!store) return;

  const sortedCategories = [...store.categories].sort((a, b) =>
    a.name.localeCompare(b.name, 'da', { sensitivity: 'base' })
  );

  sortedCategories.forEach(cat => {
    const li = document.createElement("li");
    li.id = "cat-" + cat.name.replace(/\s+/g, "-");

    const nameSpan = document.createElement("span");
    nameSpan.textContent = cat.name;
    nameSpan.onclick = () => editCategory(cat.name);

    const btnGroup = document.createElement("div");
    btnGroup.className = "btn-group";

    const delBtn = document.createElement("button");
    delBtn.className = "del-btn";
    delBtn.textContent = translate("Delete");
    delBtn.onclick = () => deleteCategory(cat.name);

    btnGroup.appendChild(delBtn);
    li.append(nameSpan, btnGroup);
    categoryList.appendChild(li);
  });
}
