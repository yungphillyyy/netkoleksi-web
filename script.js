const API_URL = "/api/films";

const itemForm = document.getElementById("itemForm");
const titleInput = document.getElementById("titleInput");
const categoryInput = document.getElementById("categoryInput");
const imageInput = document.getElementById("imageInput");
const imageFileInput = document.getElementById("imageFileInput");
const noteInput = document.getElementById("noteInput");
const cardGrid = document.getElementById("cardGrid");
const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");

let activeFilter = "Semua";
let collections = [];
let popupQueue = [];
let isPopupShowing = false;
let uploadedFormImage = "";
let activePhotoTarget = null;

const hiddenPhotoPicker = document.createElement("input");
hiddenPhotoPicker.type = "file";
hiddenPhotoPicker.accept = "image/*";
hiddenPhotoPicker.style.display = "none";
document.body.appendChild(hiddenPhotoPicker);

(function injectPopupStyles() {
  if (document.getElementById("netkoleksi-popup-style")) return;

  const style = document.createElement("style");
  style.id = "netkoleksi-popup-style";
  style.textContent = `
    .file-upload-label {
      display: block;
      font-size: 0.85rem;
      color: #cfcfcf;
      margin-top: 8px;
      margin-bottom: 6px;
    }

    #imageFileInput {
      width: 100%;
      color: #e5e5e5;
      background: #242424;
      border: 1px dashed #4a4a4a;
      border-radius: 8px;
      padding: 8px;
      font-size: 0.85rem;
      margin-bottom: 10px;
      cursor: pointer;
    }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.72);
      backdrop-filter: blur(3px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      z-index: 9999;
      opacity: 0;
      transition: opacity 0.22s ease;
    }

    .modal-backdrop.show {
      opacity: 1;
    }

    .modal-box {
      width: 100%;
      max-width: 390px;
      background: #1b1b1b;
      color: #ffffff;
      border: 1px solid #333333;
      border-radius: 12px;
      padding: 24px;
      text-align: center;
      box-shadow: 0 18px 40px rgba(0, 0, 0, 0.6);
      transform: scale(0.9) translateY(12px);
      opacity: 0;
      transition: transform 0.24s ease, opacity 0.24s ease;
    }

    .modal-backdrop.show .modal-box {
      transform: scale(1) translateY(0);
      opacity: 1;
    }

    .modal-badge {
      display: inline-block;
      background: rgba(229, 9, 20, 0.16);
      color: #ff4d57;
      border: 1px solid rgba(229, 9, 20, 0.4);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      padding: 4px 10px;
      border-radius: 999px;
      margin-bottom: 12px;
      text-transform: uppercase;
    }

    .modal-title {
      font-size: 1.12rem;
      font-weight: 700;
      margin-bottom: 8px;
      line-height: 1.4;
    }

    .modal-subtitle {
      font-size: 0.9rem;
      color: #bdbdbd;
      margin-bottom: 20px;
      line-height: 1.45;
    }

    .modal-actions {
      display: flex;
      justify-content: center;
      gap: 10px;
    }

    .modal-ok-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      background: #e50914;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 10px 24px;
      font-size: 0.95rem;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.15s ease, background 0.2s ease, opacity 0.2s ease;
    }

    .modal-ok-btn:hover:not(:disabled) {
      background: #f40612;
      transform: translateY(-1px);
    }

    .modal-cancel-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      background: #2f2f2f;
      color: #ffffff;
      border: 1px solid #454545;
      border-radius: 8px;
      padding: 10px 20px;
      font-size: 0.95rem;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.15s ease, background 0.2s ease, opacity 0.2s ease;
    }

    .modal-cancel-btn:hover:not(:disabled) {
      background: #3b3b3b;
      transform: translateY(-1px);
    }

    .modal-ok-btn:active:not(:disabled),
    .modal-cancel-btn:active:not(:disabled) {
      transform: scale(0.97);
    }

    button:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    .btn-spinner {
      width: 15px;
      height: 15px;
      border: 2px solid rgba(255, 255, 255, 0.35);
      border-top-color: #ffffff;
      border-radius: 50%;
      display: inline-block;
      animation: spinLoader 0.65s linear infinite;
      vertical-align: middle;
    }

    @keyframes spinLoader {
      to {
        transform: rotate(360deg);
      }
    }

    .card-no-image {
      background: linear-gradient(145deg, #222222 0%, #141414 100%);
      border-top: 3px solid #e50914;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .no-poster-banner {
      padding: 18px 18px 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #a3a3a3;
      font-size: 0.75rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .no-poster-tag {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      padding: 4px 8px;
      border-radius: 6px;
    }

    .photo-btn {
      background: #2b2b2b;
      color: #ffffff;
      border: 1px solid #444444;
    }

    .photo-btn:hover:not(:disabled) {
      background: #383838;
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

function readFileAsCompressedDataUrl(file, maxWidth = 420, quality = 0.6) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

if (imageFileInput) {
  imageFileInput.addEventListener("change", async function () {
    const file = imageFileInput.files && imageFileInput.files[0];
    if (!file) {
      uploadedFormImage = "";
      return;
    }
    try {
      uploadedFormImage = await readFileAsCompressedDataUrl(file);
    } catch (err) {
      uploadedFormImage = "";
      showPopup("Gagal membaca file foto", "Error");
    }
  });
}

function setButtonLoading(btn, isLoading, loadingText) {
  if (!btn) return;
  if (isLoading) {
    if (!btn.dataset.originalHtml) {
      btn.dataset.originalHtml = btn.innerHTML;
    }
    btn.disabled = true;
    btn.innerHTML = `<span class="btn-spinner"></span><span>${loadingText}</span>`;
  } else {
    btn.disabled = false;
    if (btn.dataset.originalHtml) {
      btn.innerHTML = btn.dataset.originalHtml;
    }
  }
}

function showPopup(message, label = "Informasi", subtitle = "") {
  popupQueue.push({ message, label, subtitle });
  if (!isPopupShowing) {
    processNextPopup();
  }
}

function processNextPopup() {
  if (popupQueue.length === 0) {
    isPopupShowing = false;
    return;
  }

  isPopupShowing = true;
  const { message, label, subtitle } = popupQueue.shift();

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal-box" role="dialog" aria-modal="true">
      <div class="modal-badge">${label}</div>
      <div class="modal-title">${message}</div>
      ${subtitle ? `<div class="modal-subtitle">${subtitle}</div>` : ""}
      <div class="modal-actions">
        <button type="button" class="modal-ok-btn">Oke</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  requestAnimationFrame(() => {
    backdrop.classList.add("show");
  });

  const okBtn = backdrop.querySelector(".modal-ok-btn");
  okBtn.focus();

  function closePopup() {
    backdrop.classList.remove("show");
    setTimeout(() => {
      backdrop.remove();
      processNextPopup();
    }, 220);
  }

  okBtn.addEventListener("click", closePopup);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) {
      closePopup();
    }
  });
}

function askDeleteConfirmation(filmTitle) {
  return new Promise((resolve) => {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <div class="modal-badge">Konfirmasi Hapus</div>
        <div class="modal-title">Apakah Anda yakin ingin menghapus film ini?</div>
        <div class="modal-subtitle">"${filmTitle || "Film terpilih"}" akan dihapus dari daftar.</div>
        <div class="modal-actions">
          <button type="button" class="modal-cancel-btn">Batal</button>
          <button type="button" class="modal-ok-btn">Ya, Hapus</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    requestAnimationFrame(() => {
      backdrop.classList.add("show");
    });

    const cancelBtn = backdrop.querySelector(".modal-cancel-btn");
    const confirmBtn = backdrop.querySelector(".modal-ok-btn");
    confirmBtn.focus();

    let isProcessing = false;

    function closeModal(result) {
      backdrop.classList.remove("show");
      setTimeout(() => {
        backdrop.remove();
        resolve(result);
      }, 220);
    }

    cancelBtn.addEventListener("click", () => {
      if (!isProcessing) closeModal(false);
    });

    confirmBtn.addEventListener("click", () => {
      if (isProcessing) return;
      isProcessing = true;
      cancelBtn.disabled = true;
      setButtonLoading(confirmBtn, true, "Menghapus...");
      closeModal(true);
    });

    backdrop.addEventListener("click", (e) => {
      if (!isProcessing && e.target === backdrop) {
        closeModal(false);
      }
    });
  });
}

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

hiddenPhotoPicker.addEventListener("change", async function () {
  const file = hiddenPhotoPicker.files && hiddenPhotoPicker.files[0];
  const currentTarget = activePhotoTarget;
  hiddenPhotoPicker.value = "";
  activePhotoTarget = null;

  if (!file || !currentTarget) return;

  const { id, btnEl } = currentTarget;
  setButtonLoading(btnEl, true, "Mengupload...");

  try {
    const compressedDataUrl = await readFileAsCompressedDataUrl(file);
    const response = await fetch(`${API_URL}/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: compressedDataUrl })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      showPopup(
        data?.error || `Gagal mengganti foto (kode ${response.status})`,
        "Gagal"
      );
      return;
    }

    collections = collections.map((item) =>
      String(item.id) === String(id) ? { ...item, image: compressedDataUrl } : item
    );
    renderCards();
    await fetchFilms();
    showPopup("Foto film berhasil disimpan", "Berhasil");
  } catch (err) {
    showPopup("Terjadi kesalahan saat menyimpan foto", "Error");
  } finally {
    setButtonLoading(btnEl, false, "Ganti Foto");
  }
});

function updateFilmPhoto(id, btnEl) {
  activePhotoTarget = { id, btnEl };
  hiddenPhotoPicker.click();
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

    const hasImage = Boolean(item.image && item.image.trim() !== "");
    const photoBtnLabel = hasImage ? "Ganti Foto" : "Tambah Foto";

    const card = document.createElement("article");
    card.className = hasImage ? "card" : "card card-no-image";
    card.dataset.id = item.id;

    const topMediaHtml = hasImage
      ? `<img src="${item.image}" alt="${item.title}" />`
      : `<div class="no-poster-banner"><span>Tanpa Poster</span><span class="no-poster-tag">Mode Teks</span></div>`;

    card.innerHTML = `
      ${topMediaHtml}
      <div class="card-body">
        <span class="${badgeClass}">${item.category.toUpperCase()}</span>
        <h3>${item.title}</h3>
        <p>${item.note || "Belum ada catatan."}</p>
        <div class="card-actions">
          ${moveButtonHtml}
          <button class="photo-btn" onclick="updateFilmPhoto(${item.id}, this)">${photoBtnLabel}</button>
          <button class="edit-btn" onclick="editNote(${item.id})">Edit Catatan</button>
          <button class="delete-btn" onclick="deleteItem(${item.id}, this)">Hapus</button>
        </div>
      </div>
    `;

    cardGrid.appendChild(card);
  });
}

itemForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const submitBtn = itemForm.querySelector('button[type="submit"]');
  setButtonLoading(submitBtn, true, "Menyimpan...");

  try {
    const finalImage = uploadedFormImage || imageInput.value.trim();

    const newItem = {
      title: titleInput.value.trim(),
      category: categoryInput.value,
      image: finalImage,
      note: noteInput.value.trim()
    };

    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newItem)
    });

    if (response.ok) {
      itemForm.reset();
      uploadedFormImage = "";
      await fetchFilms();
      showPopup("Film telah ditambahkan", "Berhasil");
    }
  } finally {
    setButtonLoading(submitBtn, false, "Simpan Film");
  }
});

async function moveToLiked(id) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category: "Film Suka" })
  });

  if (response.ok) {
    await fetchFilms();
    showPopup("Film dipindahkan ke Film Suka", "Diperbarui");
  }
}

async function deleteItem(id, btnEl) {
  const targetFilm = collections.find((item) => item.id === id);
  const confirmed = await askDeleteConfirmation(targetFilm?.title);
  if (!confirmed) return;

  setButtonLoading(btnEl, true, "Menghapus...");

  try {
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
      showPopup("Film telah dihapus", "Dihapus");
    }
  } finally {
    setButtonLoading(btnEl, false, "Hapus");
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
    showPopup("Catatan film diperbarui", "Diperbarui");
  }
}

fetchFilms();