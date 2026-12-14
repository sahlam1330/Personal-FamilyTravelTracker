// Travel Tracker - browser version.
// Replaces the Express routes and Postgres tables with data saved in this browser (localStorage).
// New family members are created on new.html, which saves to the same storage.

const STORAGE_KEY = "travelTracker";
const DEFAULT_COLOR = "#cccccc";
const DEFAULT_PLACEHOLDER = "Enter country name";

const userForm = document.getElementById("user-form");
const addForm = document.getElementById("add-form");
const countryInput = document.getElementById("country-input");
const addBtn = document.getElementById("add-btn");
const totalEl = document.getElementById("total");

// Every country on the map: { code, name, el }
const mapCountries = Array.from(document.querySelectorAll("path[id][title]")).map((el) => ({
  code: el.id,
  name: el.getAttribute("title"),
  el,
}));

if (mapCountries.length === 0) {
  console.warn("No map found. Paste your <svg> block into index.html.");
}

// ---------- saved data ----------
// users:         [{ id, name, color }]
// visited:       { [userId]: ["FR", "JP", ...] }
// currentUserId: id of the selected tab, or null when there are no users yet
let state = load();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users)) return parsed;
    }
  } catch (err) {
    console.error(err);
  }
  return { users: [], visited: {}, currentUserId: null, nextId: 1 };
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error(err);
  }
}

function currentUser() {
  const match = state.users.find((u) => u.id === state.currentUserId);
  if (match) return match;
  return state.users[0] || null; // falls back to the first user, like the Express version
}

// ---------- drawing the page ----------
function renderTabs() {
  const user = currentUser();
  userForm.innerHTML = "";

  state.users.forEach((u) => {
    const input = document.createElement("input");
    input.type = "submit";
    input.name = "user";
    input.value = u.id;
    input.id = "user-" + u.id;

    const label = document.createElement("label");
    label.htmlFor = input.id;
    label.style.backgroundColor = u.color;
    label.textContent = u.name;

    userForm.append(input, label);
  });

  const addInput = document.createElement("input");
  addInput.type = "submit";
  addInput.name = "add";
  addInput.value = "new";
  addInput.id = "tab";

  const addLabel = document.createElement("label");
  addLabel.htmlFor = "tab";
  addLabel.textContent = "Add Family Member";

  userForm.append(addInput, addLabel);

  const color = user ? user.color : DEFAULT_COLOR;
  addBtn.style.backgroundColor = color;
  countryInput.disabled = !user;
  addBtn.disabled = !user;
  countryInput.placeholder = user ? DEFAULT_PLACEHOLDER : "Add a family member first";
}

function renderMap() {
  const user = currentUser();
  const visited = user ? state.visited[user.id] || [] : [];
  const color = user ? user.color : DEFAULT_COLOR;

  mapCountries.forEach((c) => {
    c.el.style.fill = visited.includes(c.code) ? color : "";
  });
  totalEl.textContent = visited.length;
}

function render() {
  renderTabs();
  renderMap();
}

function showMessage(text) {
  countryInput.value = "";
  countryInput.placeholder = text;
  setTimeout(() => {
    countryInput.placeholder = currentUser() ? DEFAULT_PLACEHOLDER : "Add a family member first";
  }, 2500);
}

// ---------- events ----------
// Clicking a family tab, or "Add Family Member"
userForm.addEventListener("submit", (e) => {
  e.preventDefault(); // stops the form from posting to /user
  const clicked = e.submitter;
  if (!clicked) return;

  if (clicked.name === "add") {
    window.location.href = "new.html";
  } else {
    state.currentUserId = Number(clicked.value);
    save();
    render();
  }
});

// Adding a country
addForm.addEventListener("submit", (e) => {
  e.preventDefault(); // stops the form from posting to /add
  const user = currentUser();
  if (!user) return;

  const input = countryInput.value.trim().toLowerCase();
  if (!input) return;

  // Exact name first, then names that contain what was typed (like the SQL LIKE search)
  const match =
    mapCountries.find((c) => c.name.toLowerCase() === input) ||
    mapCountries.find((c) => c.name.toLowerCase().includes(input));

  if (!match) {
    showMessage("Country not found, try again");
    return;
  }

  const list = state.visited[user.id] || (state.visited[user.id] = []);
  if (list.includes(match.code)) {
    showMessage(match.name + " is already added");
    return;
  }

  list.push(match.code);
  state.currentUserId = user.id;
  countryInput.value = "";
  save();
  renderMap();
});

render();