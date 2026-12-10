const API_URL = "/api/items";
const CATEGORIES = ["drinks", "bakes", "snacks"];

const form = document.getElementById("item-form");
const formTitle = document.getElementById("form-title");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");
const statusBox = document.getElementById("status");
const tbody = document.getElementById("items");

const inputs = {
  name: document.getElementById("name"),
  category: document.getElementById("category"),
  price_inr: document.getElementById("price_inr"),
  available: document.getElementById("available"),
};

// The id of the item being edited, or null when adding a new item
let editingId = null;

// Client-side checks give quick feedback. The server checks again before saving,
// because the server is the one that decides what gets stored.
function validate(values) {
  const errors = {};
  const name = values.name.trim();

  if (name === "") {
    errors.name = "Name is required";
  } else if (name.length > 80) {
    errors.name = "Name must be 80 characters or fewer";
  }

  if (!CATEGORIES.includes(values.category)) {
    errors.category = "Choose a category";
  }

  if (!Number.isInteger(values.price_inr) || values.price_inr < 0 || values.price_inr > 10000) {
    errors.price_inr = "Enter a whole number of rupees from 0 to 10000";
  }

  return errors;
}

function readForm() {
  const priceText = inputs.price_inr.value.trim();
  return {
    name: inputs.name.value,
    category: inputs.category.value,
    // NaN becomes null in JSON, so the server rejects an empty price
    price_inr: priceText === "" ? NaN : Number(priceText),
    available: inputs.available.checked,
  };
}

function showErrors(errors = {}) {
  for (const field of ["name", "category", "price_inr"]) {
    document.getElementById(`err-${field}`).textContent = errors[field] || "";
  }
}

function showStatus(message, ok) {
  statusBox.textContent = message;
  statusBox.className = `msg ${ok ? "ok" : "bad"}`;
  statusBox.hidden = false;
}

function resetForm() {
  form.reset();
  inputs.available.checked = true;
  editingId = null;
  formTitle.textContent = "Add a menu item";
  submitBtn.textContent = "Add item";
  cancelBtn.hidden = true;
  showErrors({});
}

function makeCell(text) {
  const td = document.createElement("td");
  // textContent (not innerHTML) keeps item names from being read as HTML
  td.textContent = text;
  return td;
}

function renderItems(items) {
  tbody.replaceChildren();

  if (items.length === 0) {
    const tr = document.createElement("tr");
    const td = makeCell("No items yet. Add one above.");
    td.colSpan = 5;
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  for (const item of items) {
    const tr = document.createElement("tr");

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.className = "secondary small";
    editBtn.addEventListener("click", () => startEdit(item));

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "danger small";
    deleteBtn.addEventListener("click", () => deleteItem(item));

    const actions = document.createElement("td");
    actions.append(editBtn, deleteBtn);

    tr.append(
      makeCell(item.name),
      makeCell(item.category),
      makeCell(`₹${item.price_inr}`),
      makeCell(item.available ? "Yes" : "No"),
      actions
    );
    tbody.appendChild(tr);
  }
}

async function loadItems() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`server returned ${res.status}`);
    renderItems(await res.json());
  } catch (err) {
    showStatus(`Could not load items: ${err.message}`, false);
  }
}

function startEdit(item) {
  editingId = item.id;
  inputs.name.value = item.name;
  inputs.category.value = item.category;
  inputs.price_inr.value = item.price_inr;
  inputs.available.checked = item.available;

  formTitle.textContent = `Edit item #${item.id}`;
  submitBtn.textContent = "Save changes";
  cancelBtn.hidden = false;
  showErrors({});
  form.scrollIntoView({ behavior: "smooth" });
  inputs.name.focus();
}

async function deleteItem(item) {
  if (!confirm(`Delete "${item.name}"?`)) return;

  try {
    const res = await fetch(`${API_URL}/${item.id}`, { method: "DELETE" });
    if (res.status === 204) {
      showStatus("Item deleted.", true);
    } else {
      const data = await res.json();
      showStatus(data.error || "Delete failed", false);
    }
    if (editingId === item.id) resetForm();
    await loadItems();
  } catch (err) {
    showStatus(`Network error: ${err.message}`, false);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const values = readForm();
  const errors = validate(values);
  showErrors(errors);
  if (Object.keys(errors).length > 0) {
    showStatus("Please fix the highlighted fields.", false);
    return;
  }

  const isEdit = editingId !== null;
  const url = isEdit ? `${API_URL}/${editingId}` : API_URL;

  try {
    const res = await fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();

    if (!res.ok) {
      showErrors(data.details || {});
      showStatus(data.error || "Request failed", false);
      return;
    }

    showStatus(isEdit ? "Item updated." : "Item added.", true);
    resetForm();
    await loadItems();
  } catch (err) {
    showStatus(`Network error: ${err.message}`, false);
  }
});

cancelBtn.addEventListener("click", () => {
  resetForm();
  statusBox.hidden = true;
});

loadItems();
