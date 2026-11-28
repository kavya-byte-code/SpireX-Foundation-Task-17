"use strict";

const STORAGE_KEY = "spirex_book_library_v1";
const COVER_COLORS = ["#0f6b6b", "#7a3e65", "#2f4b7c", "#8a4b2a", "#3f6b2f", "#5b3f8c", "#a23b4a", "#2b5d73"];

const SEED_BOOKS = [
  { title: "Pride and Prejudice", author: "Jane Austen", category: "Classic", year: 1813, rating: 4.7, pages: 432, desc: "Elizabeth Bennet navigates family, manners and misjudgments in Regency England." },
  { title: "To Kill a Mockingbird", author: "Harper Lee", category: "Classic", year: 1960, rating: 4.8, pages: 336, desc: "A young girl watches her father defend a Black man accused of a crime in the American South." },
  { title: "1984", author: "George Orwell", category: "Fiction", year: 1949, rating: 4.6, pages: 328, desc: "A clerk questions a government that watches and rewrites everything." },
  { title: "The Hobbit", author: "J.R.R. Tolkien", category: "Fantasy", year: 1937, rating: 4.8, pages: 310, desc: "Bilbo Baggins joins a company of dwarves to win back their mountain home." },
  { title: "Wings of Fire", author: "A.P.J. Abdul Kalam", category: "Biography", year: 1999, rating: 4.7, pages: 180, desc: "The life story of India's missile scientist and former President." },
  { title: "The Alchemist", author: "Paulo Coelho", category: "Fiction", year: 1988, rating: 4.4, pages: 208, desc: "A shepherd boy travels toward Egypt in search of treasure and his purpose." },
  { title: "Sapiens", author: "Yuval Noah Harari", category: "History", year: 2011, rating: 4.6, pages: 443, desc: "A short history of how humans came to shape the world." },
  { title: "Atomic Habits", author: "James Clear", category: "Self-help", year: 2018, rating: 4.7, pages: 320, desc: "Small daily changes that build lasting habits." },
  { title: "Clean Code", author: "Robert C. Martin", category: "Technology", year: 2008, rating: 4.5, pages: 464, desc: "Practical rules for writing readable, maintainable software." },
  { title: "The Pragmatic Programmer", author: "Andrew Hunt, David Thomas", category: "Technology", year: 1999, rating: 4.6, pages: 352, desc: "Habits and tips for becoming a more effective developer." },
  { title: "A Brief History of Time", author: "Stephen Hawking", category: "Science", year: 1988, rating: 4.5, pages: 256, desc: "An accessible tour of black holes, the Big Bang and the nature of time." },
  { title: "Harry Potter and the Philosopher's Stone", author: "J.K. Rowling", category: "Fantasy", year: 1997, rating: 4.8, pages: 223, desc: "An orphan learns he is a wizard and starts school at Hogwarts." }
];

const $ = (id) => document.getElementById(id);
const els = {
  grid: $("grid"), empty: $("empty"), count: $("resultCount"),
  search: $("search"), category: $("category"), status: $("status"), sort: $("sort"),
  formDialog: $("formDialog"), form: $("bookForm"), formTitle: $("formTitle"),
  detailDialog: $("detailDialog"), detailBody: $("detailBody"), toast: $("toast")
};

let books = loadBooks();
let toastTimer;

/* ---------- Storage ---------- */
function loadBooks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch (e) { /* ignore and use seed data */ }
  return SEED_BOOKS.map((b, i) => ({ ...b, id: "b" + (i + 1), borrowed: false, favorite: false }));
}
function saveBooks() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(books)); }
  catch (e) { showToast("Could not save changes in this browser."); }
}

/* ---------- Helpers ---------- */
function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function coverColor(title) {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COVER_COLORS[h % COVER_COLORS.length];
}
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2200);
}

/* ---------- Filtering and rendering ---------- */
function getVisibleBooks() {
  const q = els.search.value.trim().toLowerCase();
  const cat = els.category.value;
  const status = els.status.value;

  let list = books.filter((b) => {
    const matchText = !q || [b.title, b.author, b.category].some((v) => v.toLowerCase().includes(q));
    const matchCat = cat === "all" || b.category === cat;
    const matchStatus =
      status === "all" ||
      (status === "available" && !b.borrowed) ||
      (status === "borrowed" && b.borrowed) ||
      (status === "favorites" && b.favorite);
    return matchText && matchCat && matchStatus;
  });

  const sorters = {
    title: (a, b) => a.title.localeCompare(b.title),
    author: (a, b) => a.author.localeCompare(b.author),
    "year-new": (a, b) => b.year - a.year,
    "year-old": (a, b) => a.year - b.year,
    rating: (a, b) => b.rating - a.rating
  };
  return list.sort(sorters[els.sort.value]);
}

function renderCategories() {
  const current = els.category.value || "all";
  const cats = [...new Set(books.map((b) => b.category))].sort();
  els.category.innerHTML =
    '<option value="all">All categories</option>' +
    cats.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
  els.category.value = cats.includes(current) ? current : "all";
  $("catList").innerHTML = cats.map((c) => `<option value="${escapeHTML(c)}">`).join("");
}

function renderStats() {
  $("statTotal").textContent = books.length;
  $("statAvail").textContent = books.filter((b) => !b.borrowed).length;
  $("statBorrowed").textContent = books.filter((b) => b.borrowed).length;
  $("statFav").textContent = books.filter((b) => b.favorite).length;
}

function render() {
  const list = getVisibleBooks();
  els.grid.innerHTML = list.map(cardHTML).join("");
  els.empty.hidden = list.length > 0;
  els.count.textContent = `Showing ${list.length} of ${books.length} books`;
  renderStats();
}

function cardHTML(b) {
  const status = b.borrowed ? "borrowed" : "available";
  return `
    <article class="card" data-id="${b.id}">
      <div class="cover" style="background:${coverColor(b.title)}">
        <button class="fav" data-action="fav" aria-pressed="${b.favorite}"
          aria-label="${b.favorite ? "Remove" : "Add"} ${escapeHTML(b.title)} ${b.favorite ? "from" : "to"} favorites">${b.favorite ? "★" : "☆"}</button>
        <h3>${escapeHTML(b.title)}</h3>
        <p>${escapeHTML(b.author)}</p>
      </div>
      <div class="card-body">
        <div class="meta">
          <span>${escapeHTML(b.category)} · ${b.year}</span>
          <span class="badge ${status}">${b.borrowed ? "Borrowed" : "Available"}</span>
        </div>
        <p class="desc">${escapeHTML(b.desc || "No description added.")}</p>
        <div class="meta"><span>Rating ${Number(b.rating).toFixed(1)} / 5</span></div>
        <div class="card-actions">
          <button class="btn primary small" data-action="borrow">${b.borrowed ? "Return" : "Borrow"}</button>
          <button class="btn small" data-action="details">Details</button>
          <button class="btn small" data-action="edit">Edit</button>
          <button class="btn small danger" data-action="delete">Delete</button>
        </div>
      </div>
    </article>`;
}

/* ---------- Actions ---------- */
els.grid.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const id = btn.closest(".card").dataset.id;
  const book = books.find((b) => b.id === id);
  if (!book) return;

  switch (btn.dataset.action) {
    case "fav":
      book.favorite = !book.favorite;
      showToast(book.favorite ? "Added to favorites" : "Removed from favorites");
      break;
    case "borrow":
      book.borrowed = !book.borrowed;
      showToast(book.borrowed ? `Borrowed “${book.title}”` : `Returned “${book.title}”`);
      break;
    case "details":
      return openDetails(book);
    case "edit":
      return openForm(book);
    case "delete":
      if (!confirm(`Delete “${book.title}” from the library?`)) return;
      books = books.filter((b) => b.id !== id);
      showToast("Book deleted");
      renderCategories();
      break;
  }
  saveBooks();
  render();
});

function openDetails(b) {
  els.detailBody.innerHTML = `
    <h2>${escapeHTML(b.title)}</h2>
    <ul class="detail-list">
      <li><b>Author</b> ${escapeHTML(b.author)}</li>
      <li><b>Category</b> ${escapeHTML(b.category)}</li>
      <li><b>Year</b> ${b.year}</li>
      <li><b>Pages</b> ${b.pages || "Not listed"}</li>
      <li><b>Rating</b> ${Number(b.rating).toFixed(1)} / 5</li>
      <li><b>Status</b> ${b.borrowed ? "Borrowed" : "Available"}</li>
    </ul>
    <p>${escapeHTML(b.desc || "No description added.")}</p>`;
  els.detailDialog.showModal();
}

/* ---------- Add / edit form ---------- */
function openForm(book) {
  els.form.reset();
  document.querySelectorAll(".err").forEach((n) => (n.textContent = ""));
  document.querySelectorAll("input.invalid").forEach((n) => n.classList.remove("invalid"));
  els.formTitle.textContent = book ? "Edit book" : "Add book";
  $("bookId").value = book ? book.id : "";
  $("fTitle").value = book ? book.title : "";
  $("fAuthor").value = book ? book.author : "";
  $("fCategory").value = book ? book.category : "";
  $("fYear").value = book ? book.year : "";
  $("fRating").value = book ? book.rating : 4;
  $("fPages").value = book && book.pages ? book.pages : "";
  $("fDesc").value = book ? book.desc : "";
  els.formDialog.showModal();
  $("fTitle").focus();
}

function setError(field, errId, msg) {
  $(errId).textContent = msg;
  $(field).classList.toggle("invalid", Boolean(msg));
  return !msg;
}

function validateForm() {
  const year = Number($("fYear").value);
  const rating = Number($("fRating").value);
  const results = [
    setError("fTitle", "eTitle", $("fTitle").value.trim() ? "" : "Enter the book title."),
    setError("fAuthor", "eAuthor", $("fAuthor").value.trim() ? "" : "Enter the author name."),
    setError("fCategory", "eCategory", $("fCategory").value.trim() ? "" : "Enter a category."),
    setError("fYear", "eYear", year >= 1000 && year <= 2100 ? "" : "Enter a year between 1000 and 2100."),
    setError("fRating", "eRating", rating >= 1 && rating <= 5 ? "" : "Enter a rating from 1 to 5.")
  ];
  return results.every(Boolean);
}

els.form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  const id = $("bookId").value;
  const data = {
    title: $("fTitle").value.trim(),
    author: $("fAuthor").value.trim(),
    category: $("fCategory").value.trim(),
    year: Number($("fYear").value),
    rating: Number($("fRating").value),
    pages: Number($("fPages").value) || 0,
    desc: $("fDesc").value.trim()
  };

  if (id) {
    Object.assign(books.find((b) => b.id === id), data);
    showToast("Book updated");
  } else {
    books.unshift({ ...data, id: "b" + Date.now(), borrowed: false, favorite: false });
    showToast("Book added");
  }
  saveBooks();
  els.formDialog.close();
  renderCategories();
  render();
});

/* ---------- Events ---------- */
$("addBtn").addEventListener("click", () => openForm(null));
$("cancelForm").addEventListener("click", () => els.formDialog.close());
$("closeDetail").addEventListener("click", () => els.detailDialog.close());
[els.formDialog, els.detailDialog].forEach((d) =>
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));

els.search.addEventListener("input", render);
[els.category, els.status, els.sort].forEach((s) => s.addEventListener("change", render));
$("resetBtn").addEventListener("click", () => {
  els.search.value = "";
  els.category.value = "all";
  els.status.value = "all";
  els.sort.value = "title";
  render();
});

/* ---------- Init ---------- */
renderCategories();
render();