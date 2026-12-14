const API_URL = "/api/films";
const THEME_STORAGE_KEY = "netkoleksi_theme";
const FAVORITE_STORAGE_PREFIX = "netkoleksi_favorite_";
const PINNED_STORAGE_PREFIX = "netkoleksi_pinned_";
const COLLECTION_TYPE = ["anime", "series", "game"].includes(document.body.dataset.collection)
  ? document.body.dataset.collection
  : "film";

const COLLECTION_TAGS = {
  anime: " [ANIME]",
  series: " [SERIES]",
  game: " [GAME]"
};

const COLLECTION_LABELS = {
  film: { singular: "film", button: "Simpan Film", liked: "Film Suka", later: "Tonton Nanti" },
  anime: { singular: "anime", button: "Simpan Anime", liked: "Anime Suka", later: "Tonton Nanti" },
  series: { singular: "serial", button: "Simpan Serial", liked: "Series Suka", later: "Tonton Nanti" },
  game: { singular: "game", button: "Simpan Game", liked: "Game Suka", later: "Main Nanti" }
};

const itemForm = document.getElementById("itemForm");
const titleInput = document.getElementById("titleInput");
const categoryInput = document.getElementById("categoryInput");
const imageInput = document.getElementById("imageInput");
const imageFileInput = document.getElementById("imageFileInput");
const noteInput = document.getElementById("noteInput");
const cardGrid = document.getElementById("cardGrid");
const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn[data-filter]");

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

function getFavoriteStorageKey() {
  return `${FAVORITE_STORAGE_PREFIX}${COLLECTION_TYPE}`;
}

function getFavoriteId() {
  try {
    const val = localStorage.getItem(getFavoriteStorageKey());
    return val ? String(val) : null;
  } catch (e) {
    return null;
  }
}

function setFavoriteId(id) {
  try {
    if (id === null || id === undefined || id === "") {
      localStorage.removeItem(getFavoriteStorageKey());
    } else {
      localStorage.setItem(getFavoriteStorageKey(), String(id));
    }
  } catch (e) {}
}

function getPinnedStorageKey() {
  return `${PINNED_STORAGE_PREFIX}${COLLECTION_TYPE}`;
}

function getPinnedIds() {
  try {
    const raw = localStorage.getItem(getPinnedStorageKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((id) => String(id)) : [];
  } catch (e) {
    return [];
  }
}

function setPinnedIds(ids) {
  try {
    const uniqueIds = Array.from(new Set((ids || []).map((id) => String(id))));
    localStorage.setItem(getPinnedStorageKey(), JSON.stringify(uniqueIds));
  } catch (e) {}
}

function isItemPinned(id) {
  return getPinnedIds().includes(String(id));
}

function removePinnedId(id) {
  const next = getPinnedIds().filter((pinnedId) => pinnedId !== String(id));
  setPinnedIds(next);
}

function getSavedTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "light" ? "light" : "dark";
  } catch (e) {
    return "dark";
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (e) {}
}

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.dataset.theme = isLight ? "light" : "dark";

  const toggleBtn = document.getElementById("themeToggleBtn");
  if (toggleBtn) {
    toggleBtn.textContent = isLight ? "🌙 Dark Mode" : "☀️ Light Mode";
  }
}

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

    .loading-state {
      grid-column: 1 / -1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 44px 20px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px dashed #383838;
      border-radius: 12px;
      color: #d4d4d4;
      font-size: 0.95rem;
    }

    .loading-spinner {
      width: 34px;
      height: 34px;
      border: 3px solid rgba(255, 255, 255, 0.16);
      border-top-color: #e50914;
      border-radius: 50%;
      animation: spinLoader 0.7s linear infinite;
    }

    .fav-btn {
      background: transparent;
      color: #ffd166;
      border: none;
      padding: 6px 4px;
      font-size: 0.85rem;
      font-weight: 500;
      border-radius: 0;
    }

    .fav-btn:hover:not(:disabled) {
      background: transparent;
      text-decoration: underline;
    }

    .fav-btn.is-favorite {
      background: transparent;
      color: #ffe082;
      border: none;
      font-weight: 700;
    }

    .fav-ribbon {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: rgba(255, 209, 102, 0.16);
      color: #ffd166;
      border: 1px solid rgba(255, 209, 102, 0.4);
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      padding: 3px 8px;
      border-radius: 999px;
      margin-left: 6px;
      vertical-align: middle;
    }

    .pin-ribbon {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: rgba(100, 210, 255, 0.16);
      color: #7dd3fc;
      border: 1px solid rgba(125, 211, 252, 0.4);
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      padding: 3px 8px;
      border-radius: 999px;
      margin-left: 6px;
      vertical-align: middle;
    }

    .card.card-favorite {
      border: 1.5px solid rgba(255, 209, 102, 0.7);
      box-shadow: 0 10px 28px rgba(255, 209, 102, 0.12);
    }

    .card.card-pinned:not(.card-favorite) {
      border: 1.5px solid rgba(125, 211, 252, 0.55);
      box-shadow: 0 8px 22px rgba(125, 211, 252, 0.09);
    }

    .settings-trigger-btn {
      background: #2b2b2b;
      color: #ffffff;
      border: 1px solid #444444;
    }

    .settings-trigger-btn:hover:not(:disabled) {
      background: #383838;
    }

    .settings-menu-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-bottom: 16px;
    }

    .settings-option-btn {
      width: 100%;
      padding: 11px 14px;
      border-radius: 8px;
      border: 1px solid #3c3c3c;
      background: #262626;
      color: #ffffff;
      font-size: 0.92rem;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background-color 0.18s ease, transform 0.15s ease;
    }

    .settings-option-btn:hover:not(:disabled) {
      background: #333333;
      transform: translateY(-1px);
    }

    .settings-option-btn.danger {
      background: rgba(229, 9, 20, 0.16);
      border-color: rgba(229, 9, 20, 0.45);
      color: #ff6b72;
    }

    .settings-option-btn.danger:hover:not(:disabled) {
      background: rgba(229, 9, 20, 0.26);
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

    .crop-modal-box {
      width: 100%;
      max-width: 460px;
      background: #1b1b1b;
      color: #ffffff;
      border: 1px solid #333333;
      border-radius: 12px;
      padding: 20px;
      text-align: center;
      box-shadow: 0 18px 40px rgba(0, 0, 0, 0.65);
      transform: scale(0.92) translateY(10px);
      opacity: 0;
      transition: transform 0.22s ease, opacity 0.22s ease;
    }

    .modal-backdrop.show .crop-modal-box {
      transform: scale(1) translateY(0);
      opacity: 1;
    }

    .crop-ratio-bar {
      display: flex;
      justify-content: center;
      gap: 8px;
      margin-bottom: 12px;
      flex-wrap: wrap;
    }

    .crop-ratio-btn {
      background: #282828;
      color: #e0e0e0;
      border: 1px solid #444444;
      border-radius: 6px;
      padding: 6px 12px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
    }

    .crop-ratio-btn.active {
      background: #e50914;
      border-color: #e50914;
      color: #ffffff;
    }

    .crop-stage {
      position: relative;
      width: 100%;
      height: 290px;
      background: #0d0d0d;
      border-radius: 10px;
      overflow: hidden;
      margin-bottom: 12px;
      user-select: none;
      touch-action: none;
    }

    .crop-img {
      position: absolute;
      top: 0;
      left: 0;
      max-width: none;
      pointer-events: none;
    }

    .crop-box {
      position: absolute;
      border: 2px solid #ffffff;
      box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.55);
      cursor: move;
      touch-action: none;
    }

    .crop-box-label {
      position: absolute;
      top: 6px;
      left: 6px;
      background: rgba(0, 0, 0, 0.7);
      color: #fff;
      font-size: 0.7rem;
      padding: 2px 6px;
      border-radius: 4px;
      pointer-events: none;
    }

    .crop-handle {
      position: absolute;
      width: 14px;
      height: 14px;
      right: -7px;
      bottom: -7px;
      background: #e50914;
      border: 2px solid #ffffff;
      border-radius: 50%;
      cursor: nwse-resize;
      touch-action: none;
    }

    .crop-hint {
      font-size: 0.8rem;
      color: #b5b5b5;
      margin-bottom: 14px;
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

    :root[data-theme="light"] .file-upload-label,
    :root[data-theme="light"] .crop-hint,
    :root[data-theme="light"] .modal-subtitle,
    :root[data-theme="light"] .loading-state {
      color: #6e6e73;
    }

    :root[data-theme="light"] #imageFileInput {
      background: #f2f2f7;
      color: #1d1d1f;
      border-color: rgba(0, 0, 0, 0.12);
      border-radius: 12px;
    }

    :root[data-theme="light"] .fav-btn {
      background: transparent;
      color: #007aff;
      border: none;
      border-radius: 0;
    }

    :root[data-theme="light"] .fav-btn:hover:not(:disabled) {
      background: transparent;
      text-decoration: underline;
    }

    :root[data-theme="light"] .fav-btn.is-favorite {
      background: transparent;
      color: #0051a8;
      border: none;
      font-weight: 700;
    }

    :root[data-theme="light"] .fav-ribbon {
      background: rgba(0, 122, 255, 0.12);
      color: #007aff;
      border-color: rgba(0, 122, 255, 0.28);
    }

    :root[data-theme="light"] .pin-ribbon {
      background: rgba(50, 173, 230, 0.14);
      color: #0284c7;
      border-color: rgba(2, 132, 199, 0.3);
    }

    :root[data-theme="light"] .card.card-favorite {
      border: 1.5px solid #007aff;
      box-shadow: 0 10px 26px rgba(0, 122, 255, 0.14);
    }

    :root[data-theme="light"] .card.card-pinned:not(.card-favorite) {
      border: 1.5px solid rgba(2, 132, 199, 0.45);
      box-shadow: 0 8px 20px rgba(2, 132, 199, 0.1);
    }

    :root[data-theme="light"] .settings-trigger-btn {
      background: #f2f2f7;
      color: #1d1d1f;
      border: 1px solid rgba(0, 0, 0, 0.08);
      border-radius: 999px;
      font-weight: 600;
    }

    :root[data-theme="light"] .settings-trigger-btn:hover:not(:disabled) {
      background: #e5e5ea;
    }

    :root[data-theme="light"] .settings-option-btn {
      background: #f2f2f7;
      color: #1d1d1f;
      border: 1px solid rgba(0, 0, 0, 0.08);
      border-radius: 12px;
    }

    :root[data-theme="light"] .settings-option-btn:hover:not(:disabled) {
      background: #e5e5ea;
    }

    :root[data-theme="light"] .settings-option-btn.danger {
      background: rgba(255, 59, 48, 0.1);
      border-color: rgba(255, 59, 48, 0.25);
      color: #ff3b30;
    }

    :root[data-theme="light"] .settings-option-btn.danger:hover:not(:disabled) {
      background: rgba(255, 59, 48, 0.18);
    }

    :root[data-theme="light"] .modal-badge {
      background: rgba(0, 122, 255, 0.12);
      color: #007aff;
      border-color: rgba(0, 122, 255, 0.25);
    }

    :root[data-theme="light"] .card-no-image {
      background: linear-gradient(155deg, #ffffff 0%, #f2f2f7 100%);
      border-top: 1px solid rgba(0, 0, 0, 0.06);
    }

    :root[data-theme="light"] .no-poster-banner {
      color: #8e8e93;
    }

    :root[data-theme="light"] .no-poster-tag {
      background: #f2f2f7;
      border-color: rgba(0, 0, 0, 0.08);
      color: #6e6e73;
    }

    :root[data-theme="light"] .modal-cancel-btn,
    :root[data-theme="light"] .crop-ratio-btn {
      background: #f2f2f7;
      color: #007aff;
      border: 1px solid rgba(0, 122, 255, 0.16);
      border-radius: 999px;
      font-weight: 600;
    }

    :root[data-theme="light"] .modal-ok-btn,
    :root[data-theme="light"] .crop-ratio-btn.active {
      background: #007aff;
      color: #ffffff;
      border-radius: 999px;
      font-weight: 600;
    }

    :root[data-theme="light"] .modal-backdrop {
      background: rgba(0, 0, 0, 0.35);
      backdrop-filter: blur(8px);
    }

    :root[data-theme="light"] .modal-box,
    :root[data-theme="light"] .crop-modal-box {
      background: #ffffff;
      color: #1d1d1f;
      border: 1px solid rgba(0, 0, 0, 0.08);
      border-radius: 20px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.18);
    }

    :root[data-theme="light"] .loading-state {
      background: #ffffff;
      border: 1px solid rgba(0, 0, 0, 0.06);
      border-radius: 18px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.04);
    }

    :root[data-theme="light"] .loading-spinner {
      border-color: rgba(0, 122, 255, 0.18);
      border-top-color: #007aff;
    }
  `;
  document.head.appendChild(style);
})();

const initialTheme = getSavedTheme();
applyTheme(initialTheme);

const themeToggleBtn = document.getElementById("themeToggleBtn");
if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const nextTheme =
      document.documentElement.dataset.theme === "light" ? "dark" : "light";
    saveTheme(nextTheme);
    applyTheme(nextTheme);
  });
}

function renderLoadingState() {
  if (!cardGrid) return;
  const label = COLLECTION_LABELS[COLLECTION_TYPE].singular;
  cardGrid.innerHTML = `
    <div class="loading-state" role="status" aria-live="polite">
      <div class="loading-spinner"></div>
      <span>Memuat daftar ${label}...</span>
    </div>
  `;
}

function openCropModalForFile(file, maxOutputWidth = 420, quality = 0.65) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const backdrop = document.createElement("div");
        backdrop.className = "modal-backdrop";
        backdrop.innerHTML = `
          <div class="crop-modal-box" role="dialog" aria-modal="true">
            <div class="modal-badge">Crop Foto</div>
            <div class="modal-title">Pilih bagian foto yang mau dipakai</div>
            <div class="crop-ratio-bar">
              <button type="button" class="crop-ratio-btn active" data-ratio="1.777">16:9</button>
              <button type="button" class="crop-ratio-btn" data-ratio="0.667">2:3 Poster</button>
              <button type="button" class="crop-ratio-btn" data-ratio="free">Bebas</button>
            </div>
            <div class="crop-stage">
              <img class="crop-img" src="${img.src}" alt="Preview Crop" />
              <div class="crop-box">
                <span class="crop-box-label">Area Crop</span>
                <div class="crop-handle" title="Ubah ukuran"></div>
              </div>
            </div>
            <div class="crop-hint">Geser kotak putih untuk memilih bagian, tarik titik merah di pojok untuk mengubah ukuran.</div>
            <div class="modal-actions">
              <button type="button" class="modal-cancel-btn">Batal</button>
              <button type="button" class="modal-ok-btn">Potong & Gunakan</button>
            </div>
          </div>
        `;

        document.body.appendChild(backdrop);
        requestAnimationFrame(() => backdrop.classList.add("show"));

        const stage = backdrop.querySelector(".crop-stage");
        const cropImg = backdrop.querySelector(".crop-img");
        const cropBox = backdrop.querySelector(".crop-box");
        const handle = backdrop.querySelector(".crop-handle");
        const ratioBtns = backdrop.querySelectorAll(".crop-ratio-btn");
        const cancelBtn = backdrop.querySelector(".modal-cancel-btn");
        const confirmBtn = backdrop.querySelector(".modal-ok-btn");

        const stageW = stage.clientWidth || 418;
        const stageH = stage.clientHeight || 290;

        const imgScale = Math.min(stageW / img.naturalWidth, stageH / img.naturalHeight);
        const dispW = img.naturalWidth * imgScale;
        const dispH = img.naturalHeight * imgScale;
        const offsetX = (stageW - dispW) / 2;
        const offsetY = (stageH - dispH) / 2;

        cropImg.style.width = `${dispW}px`;
        cropImg.style.height = `${dispH}px`;
        cropImg.style.left = `${offsetX}px`;
        cropImg.style.top = `${offsetY}px`;

        let lockedRatio = 16 / 9;
        let box = { x: offsetX, y: offsetY, w: dispW, h: dispH };

        function applyRatio(ratioVal) {
          lockedRatio = ratioVal === "free" ? null : Number(ratioVal);
          let w = dispW * 0.85;
          let h = lockedRatio ? w / lockedRatio : dispH * 0.85;

          if (h > dispH * 0.9) {
            h = dispH * 0.9;
            w = lockedRatio ? h * lockedRatio : w;
          }
          if (w > dispW * 0.9) {
            w = dispW * 0.9;
            h = lockedRatio ? w / lockedRatio : h;
          }

          box = {
            x: offsetX + (dispW - w) / 2,
            y: offsetY + (dispH - h) / 2,
            w,
            h
          };
          renderBox();
        }

        function renderBox() {
          box.w = Math.max(40, Math.min(box.w, offsetX + dispW - box.x));
          box.h = Math.max(40, Math.min(box.h, offsetY + dispH - box.y));
          box.x = Math.max(offsetX, Math.min(box.x, offsetX + dispW - box.w));
          box.y = Math.max(offsetY, Math.min(box.y, offsetY + dispH - box.h));

          cropBox.style.left = `${box.x}px`;
          cropBox.style.top = `${box.y}px`;
          cropBox.style.width = `${box.w}px`;
          cropBox.style.height = `${box.h}px`;
        }

        applyRatio("1.777");

        ratioBtns.forEach((btn) => {
          btn.addEventListener("click", () => {
            ratioBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            applyRatio(btn.dataset.ratio);
          });
        });

        let dragMode = null;
        let startPointer = { x: 0, y: 0 };
        let startBox = { ...box };

        function onPointerDown(mode, e) {
          e.preventDefault();
          e.stopPropagation();
          dragMode = mode;
          startPointer = { x: e.clientX, y: e.clientY };
          startBox = { ...box };
        }

        cropBox.addEventListener("pointerdown", (e) => onPointerDown("move", e));
        handle.addEventListener("pointerdown", (e) => onPointerDown("resize", e));

        function onPointerMove(e) {
          if (!dragMode) return;
          const dx = e.clientX - startPointer.x;
          const dy = e.clientY - startPointer.y;

          if (dragMode === "move") {
            box.x = Math.max(
              offsetX,
              Math.min(startBox.x + dx, offsetX + dispW - startBox.w)
            );
            box.y = Math.max(
              offsetY,
              Math.min(startBox.y + dy, offsetY + dispH - startBox.h)
            );
          } else if (dragMode === "resize") {
            let newW = Math.max(40, startBox.w + dx);
            let newH = lockedRatio ? newW / lockedRatio : Math.max(40, startBox.h + dy);

            if (box.x + newW > offsetX + dispW) {
              newW = offsetX + dispW - box.x;
              if (lockedRatio) newH = newW / lockedRatio;
            }
            if (box.y + newH > offsetY + dispH) {
              newH = offsetY + dispH - box.y;
              if (lockedRatio) newW = newH * lockedRatio;
            }

            box.w = newW;
            box.h = newH;
          }

          renderBox();
        }

        function onPointerUp() {
          dragMode = null;
        }

        window.addEventListener("pointermove", onPointerMove);
        window.addEventListener("pointerup", onPointerUp);

        function cleanup(resultDataUrl) {
          window.removeEventListener("pointermove", onPointerMove);
          window.removeEventListener("pointerup", onPointerUp);
          backdrop.classList.remove("show");
          setTimeout(() => {
            backdrop.remove();
            resolve(resultDataUrl);
          }, 220);
        }

        cancelBtn.addEventListener("click", () => cleanup(null));
        backdrop.addEventListener("click", (e) => {
          if (e.target === backdrop) cleanup(null);
        });

        confirmBtn.addEventListener("click", () => {
          const sx = Math.max(0, Math.round((box.x - offsetX) / imgScale));
          const sy = Math.max(0, Math.round((box.y - offsetY) / imgScale));
          const sw = Math.max(1, Math.round(box.w / imgScale));
          const sh = Math.max(1, Math.round(box.h / imgScale));

          const scaleOut = Math.min(1, maxOutputWidth / sw);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(sw * scaleOut));
          canvas.height = Math.max(1, Math.round(sh * scaleOut));

          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

          cleanup(canvas.toDataURL("image/jpeg", quality));
        });
      };
      img.onerror = () => resolve(null);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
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

    const croppedUrl = await openCropModalForFile(file);
    if (!croppedUrl) {
      imageFileInput.value = "";
      uploadedFormImage = "";
      return;
    }

    uploadedFormImage = croppedUrl;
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

function askDeleteConfirmation(itemTitle) {
  const itemWord = COLLECTION_LABELS[COLLECTION_TYPE].singular;
  return new Promise((resolve) => {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <div class="modal-badge">Konfirmasi Hapus</div>
        <div class="modal-title">Apakah Anda yakin ingin menghapus ${itemWord} ini?</div>
        <div class="modal-subtitle">"${itemTitle || "Item terpilih"}" akan dihapus dari daftar.</div>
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

function togglePin(id) {
  const targetItem = collections.find((item) => String(item.id) === String(id));
  if (!targetItem) return;

  const currentPinned = getPinnedIds();
  const strId = String(id);
  const alreadyPinned = currentPinned.includes(strId);

  if (alreadyPinned) {
    setPinnedIds(currentPinned.filter((itemId) => itemId !== strId));
    renderCards();
    showPopup(`"${targetItem.title}" dilepas dari pin`, "Pin Dilepas");
  } else {
    setPinnedIds([...currentPinned, strId]);
    renderCards();
    showPopup(`"${targetItem.title}" di-pin ke barisan atas`, "Di-Pin");
  }
}

function openItemSettingsModal(id, triggerBtnEl) {
  const targetItem = collections.find((item) => String(item.id) === String(id));
  if (!targetItem) return;

  const hasImage = Boolean(targetItem.image && targetItem.image.trim() !== "");
  const photoLabel = hasImage ? "🖼️ Ganti Foto" : "🖼️ Tambah Foto";
  const pinLabel = isItemPinned(id) ? "📍 Lepas Pin" : "📌 Pin ke Atas";

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal-box" role="dialog" aria-modal="true">
      <div class="modal-badge">⚙️ Setting</div>
      <div class="modal-title">${targetItem.title}</div>
      <div class="modal-subtitle">Pilih tindakan untuk item ini:</div>
      <div class="settings-menu-list">
        <button type="button" class="settings-option-btn" data-action="pin">${pinLabel}</button>
        <button type="button" class="settings-option-btn" data-action="photo">${photoLabel}</button>
        <button type="button" class="settings-option-btn" data-action="edit">✏️ Edit Catatan</button>
        <button type="button" class="settings-option-btn danger" data-action="delete">🗑️ Hapus</button>
      </div>
      <div class="modal-actions">
        <button type="button" class="modal-cancel-btn">Tutup</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);
  requestAnimationFrame(() => backdrop.classList.add("show"));

  const closeBtn = backdrop.querySelector(".modal-cancel-btn");
  const pinOptBtn = backdrop.querySelector('[data-action="pin"]');
  const photoOptBtn = backdrop.querySelector('[data-action="photo"]');
  const editOptBtn = backdrop.querySelector('[data-action="edit"]');
  const deleteOptBtn = backdrop.querySelector('[data-action="delete"]');

  let chosenAction = null;

  function closeSettings(action) {
    chosenAction = action || null;
    backdrop.classList.remove("show");
    setTimeout(() => {
      backdrop.remove();
      if (chosenAction === "pin") {
        togglePin(id);
      } else if (chosenAction === "photo") {
        updateFilmPhoto(id, triggerBtnEl);
      } else if (chosenAction === "edit") {
        editNote(id, triggerBtnEl);
      } else if (chosenAction === "delete") {
        deleteItem(id, triggerBtnEl);
      }
    }, 200);
  }

  closeBtn.addEventListener("click", () => closeSettings(null));
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeSettings(null);
  });

  pinOptBtn.addEventListener("click", () => closeSettings("pin"));
  photoOptBtn.addEventListener("click", () => closeSettings("photo"));
  editOptBtn.addEventListener("click", () => closeSettings("edit"));
  deleteOptBtn.addEventListener("click", () => closeSettings("delete"));
}

function detectCollectionFromTitle(rawTitle = "") {
  for (const [type, tag] of Object.entries(COLLECTION_TAGS)) {
    if (rawTitle.endsWith(tag)) {
      return { type, cleanTitle: rawTitle.slice(0, -tag.length) };
    }
  }
  return { type: "film", cleanTitle: rawTitle };
}

async function fetchFilms(showLoading = false) {
  if (!cardGrid) return;

  if (showLoading || collections.length === 0) {
    renderLoadingState();
  }

  try {
    const response = await fetch(API_URL);
    const result = await response.json();

    if (!response.ok || !Array.isArray(result)) {
      throw new Error(result?.error || "Respon API tidak valid");
    }

    collections = result
      .map((item) => {
        const { type, cleanTitle } = detectCollectionFromTitle(item.title || "");
        return { ...item, _collectionType: type, title: cleanTitle };
      })
      .filter((item) => item._collectionType === COLLECTION_TYPE);

    const validIds = new Set(collections.map((item) => String(item.id)));

    const currentFavId = getFavoriteId();
    if (currentFavId && !validIds.has(String(currentFavId))) {
      setFavoriteId(null);
    }

    const cleanedPinned = getPinnedIds().filter((id) => validIds.has(String(id)));
    setPinnedIds(cleanedPinned);

    renderCards();
  } catch (error) {
    cardGrid.innerHTML = `<p class="empty-text">Gagal terhubung ke API. Pastikan API sudah aktif dan environment variable terisi ya!</p>`;
  }
}

function getFilteredCollections() {
  const keyword = searchInput ? searchInput.value.toLowerCase().trim() : "";
  const favoriteId = getFavoriteId();
  const pinnedIds = getPinnedIds();

  return collections
    .filter((item) => {
      const matchCategory = activeFilter === "Semua" || item.category === activeFilter;
      const matchKeyword =
        (item.title || "").toLowerCase().includes(keyword) ||
        (item.category || "").toLowerCase().includes(keyword);
      return matchCategory && matchKeyword;
    })
    .sort((a, b) => {
      const aFav = favoriteId && String(a.id) === String(favoriteId) ? 2 : 0;
      const bFav = favoriteId && String(b.id) === String(favoriteId) ? 2 : 0;
      const aPin = pinnedIds.includes(String(a.id)) ? 1 : 0;
      const bPin = pinnedIds.includes(String(b.id)) ? 1 : 0;

      const aScore = Math.max(aFav, aPin);
      const bScore = Math.max(bFav, bPin);
      return bScore - aScore;
    });
}

function toggleFavorite(id) {
  const targetItem = collections.find((item) => String(item.id) === String(id));
  if (!targetItem) return;

  const currentFavId = getFavoriteId();
  const singular = COLLECTION_LABELS[COLLECTION_TYPE].singular;
  const labelCap = singular.charAt(0).toUpperCase() + singular.slice(1);

  if (currentFavId && String(currentFavId) === String(id)) {
    setFavoriteId(null);
    renderCards();
    showPopup(
      `"${targetItem.title}" dilepas dari favorit`,
      "Favorit Dihapus",
      `Koleksi ${labelCap} sekarang belum punya favorit utama.`
    );
  } else {
    setFavoriteId(id);
    renderCards();
    showPopup(
      `"${targetItem.title}" jadi 1 favorit utama ${singular}`,
      "Favorit Dipilih",
      `Aturan 1 per koleksi: favorit ${singular} sebelumnya otomatis diganti.`
    );
  }
}

hiddenPhotoPicker.addEventListener("change", async function () {
  const file = hiddenPhotoPicker.files && hiddenPhotoPicker.files[0];
  const currentTarget = activePhotoTarget;
  hiddenPhotoPicker.value = "";
  activePhotoTarget = null;

  if (!file || !currentTarget) return;

  const croppedDataUrl = await openCropModalForFile(file);
  if (!croppedDataUrl) return;

  const { id, btnEl } = currentTarget;
  setButtonLoading(btnEl, true, "Mengupload...");

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: croppedDataUrl })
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
      String(item.id) === String(id) ? { ...item, image: croppedDataUrl } : item
    );
    renderCards();
    await fetchFilms();
    showPopup("Foto berhasil disimpan", "Berhasil");
  } catch (err) {
    showPopup("Terjadi kesalahan saat menyimpan foto", "Error");
  } finally {
    setButtonLoading(btnEl, false, "⚙️ Setting");
  }
});

function updateFilmPhoto(id, btnEl) {
  activePhotoTarget = { id, btnEl };
  hiddenPhotoPicker.click();
}

function renderCards() {
  if (!cardGrid) return;

  const filteredList = getFilteredCollections();
  const laterCategory = COLLECTION_LABELS[COLLECTION_TYPE].later;
  const favoriteId = getFavoriteId();
  const pinnedIds = getPinnedIds();
  cardGrid.innerHTML = "";

  if (filteredList.length === 0) {
    const emptyLabel = COLLECTION_LABELS[COLLECTION_TYPE].singular;
    cardGrid.innerHTML = `<p class="empty-text">Belum ada ${emptyLabel} di daftar ini.</p>`;
    return;
  }

  filteredList.forEach((item) => {
    const isLater = item.category === laterCategory || item.category === "Tonton Nanti";
    const badgeClass = isLater ? "badge badge-watch-later" : "badge";
    const isFav = Boolean(favoriteId && String(item.id) === String(favoriteId));
    const isPinned = pinnedIds.includes(String(item.id));

    const moveButtonHtml = isLater
      ? `<button class="move-btn" onclick="moveToLiked(${item.id})">Pindah ke Suka</button>`
      : "";

    const favButtonHtml = isFav
      ? `<button class="fav-btn is-favorite" onclick="toggleFavorite(${item.id})">★ Favorit</button>`
      : `<button class="fav-btn" onclick="toggleFavorite(${item.id})">☆ Jadikan Favorit</button>`;

    const favRibbonHtml = isFav ? `<span class="fav-ribbon">⭐ FAVORIT UTAMA</span>` : "";
    const pinRibbonHtml = isPinned ? `<span class="pin-ribbon">📌 PINNED</span>` : "";

    const hasImage = Boolean(item.image && item.image.trim() !== "");

    const card = document.createElement("article");
    const extraClasses = [
      hasImage ? "" : "card-no-image",
      isFav ? "card-favorite" : "",
      isPinned ? "card-pinned" : ""
    ]
      .filter(Boolean)
      .join(" ");
    card.className = extraClasses ? `card ${extraClasses}` : "card";
    card.dataset.id = item.id;

    const topMediaHtml = hasImage
      ? `<img src="${item.image}" alt="${item.title}" />`
      : `<div class="no-poster-banner"><span>Tanpa Poster</span><span class="no-poster-tag">Mode Teks</span></div>`;

    card.innerHTML = `
      ${topMediaHtml}
      <div class="card-body">
        <div>
          <span class="${badgeClass}">${item.category.toUpperCase()}</span>
          ${favRibbonHtml}
          ${pinRibbonHtml}
        </div>
        <h3>${item.title}</h3>
        <p>${item.note || "Belum ada catatan."}</p>
        <div class="card-actions">
          ${favButtonHtml}
          ${moveButtonHtml}
          <button class="settings-trigger-btn" onclick="openItemSettingsModal(${item.id}, this)">⚙️ Setting</button>
        </div>
      </div>
    `;

    cardGrid.appendChild(card);
  });
}

if (itemForm) {
  itemForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const submitBtn = itemForm.querySelector('button[type="submit"]');
    const labelConfig = COLLECTION_LABELS[COLLECTION_TYPE];
    setButtonLoading(submitBtn, true, "Menyimpan...");

    try {
      const finalImage = uploadedFormImage || imageInput.value.trim();
      const rawTitle = titleInput.value.trim();
      const tag = COLLECTION_TAGS[COLLECTION_TYPE] || "";
      const storedTitle = `${rawTitle}${tag}`;

      const newItem = {
        title: storedTitle,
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
        const successMsg =
          labelConfig.singular.charAt(0).toUpperCase() +
          labelConfig.singular.slice(1) +
          " telah ditambahkan";
        showPopup(successMsg, "Berhasil");
      }
    } finally {
      setButtonLoading(submitBtn, false, labelConfig.button);
    }
  });
}

async function moveToLiked(id) {
  const targetCategory = COLLECTION_LABELS[COLLECTION_TYPE].liked;
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category: targetCategory })
  });

  if (response.ok) {
    await fetchFilms();
    showPopup(`Dipindahkan ke ${targetCategory}`, "Diperbarui");
  }
}

async function deleteItem(id, btnEl) {
  const targetItem = collections.find((item) => item.id === id);
  const confirmed = await askDeleteConfirmation(targetItem?.title);
  if (!confirmed) return;

  setButtonLoading(btnEl, true, "Menghapus...");

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "DELETE"
    });

    if (response.ok) {
      if (String(getFavoriteId()) === String(id)) {
        setFavoriteId(null);
      }
      removePinnedId(id);
      const cardEl = cardGrid.querySelector(`.card[data-id="${id}"]`);
      if (cardEl) {
        cardEl.classList.add("card-removing");
        await new Promise((resolve) => setTimeout(resolve, 240));
      }
      await fetchFilms();
      const singular = COLLECTION_LABELS[COLLECTION_TYPE].singular;
      const deletedMsg =
        singular.charAt(0).toUpperCase() + singular.slice(1) + " telah dihapus";
      showPopup(deletedMsg, "Dihapus");
    }
  } finally {
    setButtonLoading(btnEl, false, "⚙️ Setting");
  }
}

if (searchInput) {
  searchInput.addEventListener("input", renderCards);
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", function () {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderCards();
  });
});

async function editNote(id, triggerBtnEl) {
  const targetItem = collections.find((item) => item.id === id);
  if (!targetItem) return;

  const updatedNote = prompt("Tulis catatan baru:", targetItem.note || "");
  if (updatedNote === null) return;

  setButtonLoading(triggerBtnEl, true, "Memperbarui catatan...");

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: updatedNote.trim() })
    });

    if (response.ok) {
      await fetchFilms();
      showPopup("Catatan berhasil diperbarui", "Diperbarui");
    } else {
      showPopup("Gagal memperbarui catatan", "Gagal");
    }
  } catch (err) {
    showPopup("Terjadi kesalahan saat memperbarui catatan", "Error");
  } finally {
    setButtonLoading(triggerBtnEl, false, "⚙️ Setting");
  }
}

fetchFilms(true);