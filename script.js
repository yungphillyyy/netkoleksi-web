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

// Pasang gaya animasi & notifikasi otomatis
(function injectFeedbackStyles() {
  if (document.getElementById("netkoleksi-feedback-style")) return;

  const style = document.createElement("style");
  style.id = "netkoleksi-feedback-style";
  style.textContent = `
    .toast-container {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      pointer-events: none;
    }

    .toast-box {
      background: #1c1c1c;
      color: #ffffff;
      border-left: 4px solid #e50914;
      padding: 12px 16px;
      border-radius: 8px;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45);
      font-size: 0.92rem;
      opacity: 0;
      transform: translateY(16px) scale(0.96);
      transition: opacity 0.25s ease, transform 0.25s ease;
    }

    .toast-box.show {
      opacity: 1;
      transform: translateY(0) scale(1);
    }

    .toast-box.hide {
      opacity: 0;
      transform: translateY(10px) scale(0.96);
    }

    .card {
      animation: cardAppear 0.28s ease;
    }

    .card.card-removing {
      opacity: 0;
      transform: scale(0.92) translateY(8px);
      transition: opacity 0.24s ease, transform 0.24s ease;
      pointer-events: none;
    }

    @keyframes cardAppear {
      from {
        opacity: 0;
        transform: translateY(12px) scale(0.97);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }
  `;
  document.head.appendChild(style);
})();

function showToast(message) {
  let container = document.getElementById("toastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast-box";
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add("show");
  });

  setTimeout(() => {
    toast.classList.remove("show");
    toast.classList.add("hide");
    setTimeout(() => {
      toast.remove();
    }, 260);
  }, 2400);
}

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
    card.dataset.id = item.id;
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
    await fetchFilms();
    showToast("Film telah ditambahkan");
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
    await fetchFilms();
    showToast("Film dipindahkan ke Film Suka");
  }
}

// Hapus film lewat API (DELETE)
async function deleteItem(id) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE"
  });

  if (response.ok) {
    const cardEl = cardGrid.querySelector(`.card[data-id="${id}"]`);
    if (cardEl) {
      cardEl.classList.add("card-removing");
      await new Promise((resolve) => setTimeout(resolve, 240));
    }
    await fetchFilms();
    showToast("Film telah dihapus");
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
    await fetchFilms();
    showToast("Catatan film diperbarui");
  }
}

// Muat data dari API saat halaman dibuka
fetchFilms();