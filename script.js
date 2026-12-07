const API_URL = "/api/films";

const itemForm = document.getElementById("itemForm");
const titleInput = document.getElementById("titleInput");
const categoryInput = document.getElementById("categoryInput");
const imageInput = document.getElementById("imageInput");
const noteInput = document.getElementById("noteInput");
const cardGrid = document.getElementById("cardGrid");
const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");

let activeFilter = "Semua";
let collections = [];

// Ambil data terbaru dari API
async function fetchFilms() {
  try {
    const response = await fetch(API_URL);
    const result = await response.json();

    if (!response.ok || !Array.isArray(result)) {
      throw new Error(result?.error || "Respon API tidak valid");
    }

    collections = result;
    renderCards();
  } catch (error) {
    cardGrid.innerHTML = `<p class="empty-text">Gagal terhubung ke API. Pastikan API sudah aktif dan environment variable terisi ya!</p>`;
  }
}

function getFilteredCollections() {
  const keyword = searchInput.value.toLowerCase().trim();

  return collections.filter((item) => {
    const matchCategory = activeFilter === "Semua" || item.category === activeFilter;
    const matchKeyword =
      (item.title || "").toLowerCase().includes(keyword) ||
      (item.category || "").toLowerCase().includes(keyword);
    return matchCategory && matchKeyword;
  });
}

function renderCards() {
  const filteredList = getFilteredCollections();
  cardGrid.innerHTML = "";

  if (filteredList.length === 0) {
    cardGrid.innerHTML = `<p class="empty-text">Belum ada film di daftar ini.</p>`;
    return;
  }

  filteredList.forEach((item) => {
    const badgeClass =
      item.category === "Tonton Nanti" ? "badge badge-watch-later" : "badge";

    const moveButtonHtml =
      item.category === "Tonton Nanti"
        ? `<button class="move-btn" onclick="moveToLiked(${item.id})">Pindah ke Suka</button>`
        : "";

    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <img src="${item.image}" alt="${item.title}" />
      <div class="card-body">
        <span class="${badgeClass}">${item.category.toUpperCase()}</span>
        <h3>${item.title}</h3>
        <p>${item.note || "Belum ada catatan."}</p>
        <div class="card-actions">
          ${moveButtonHtml}
          <button class="edit-btn" onclick="editNote(${item.id})">Edit Catatan</button>
          <button class="delete-btn" onclick="deleteItem(${item.id})">Hapus</button>
        </div>
      </div>
    `;

    cardGrid.appendChild(card);
  });
}

// Kirim film baru ke API (POST)
itemForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const defaultImage =
    categoryInput.value === "Tonton Nanti"
      ? "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80"
      : "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=600&q=80";

  const newItem = {
    title: titleInput.value.trim(),
    category: categoryInput.value,
    image: imageInput.value.trim() || defaultImage,
    note: noteInput.value.trim()
  };

  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(newItem)
  });

  if (response.ok) {
    itemForm.reset();
    fetchFilms();
  }
});

// Ubah kategori lewat API (PATCH)
async function moveToLiked(id) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category: "Film Suka" })
  });

  if (response.ok) {
    fetchFilms();
  }
}

// Hapus film lewat API (DELETE)
async function deleteItem(id) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE"
  });

  if (response.ok) {
    fetchFilms();
  }
}

searchInput.addEventListener("input", renderCards);

filterButtons.forEach((btn) => {
  btn.addEventListener("click", function () {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderCards();
  });
});

// Ubah catatan film lewat API (PATCH)
async function editNote(id) {
  const targetFilm = collections.find((item) => item.id === id);
  if (!targetFilm) return;

  const updatedNote = prompt("Tulis catatan baru untuk film ini:", targetFilm.note || "");
  if (updatedNote === null) return;

  const response = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ note: updatedNote.trim() })
  });

  if (response.ok) {
    fetchFilms();
  }
}

// Muat data dari API saat halaman dibuka
fetchFilms();