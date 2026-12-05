
import { db } from "./firebase.js";

import {
  collection,
  query,
  where,
  limit,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const gallery = document.getElementById("prepsa-media-gallery");
const MEDIA_LIMIT = 30;

const categories = [
  "All",
  "Events",
  "Academic",
  "Sports",
  "Chapel",
  "STEM",
  "Activities"
];

let mediaItems = [];
let activeCategory = "All";

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showMessage(title, description, icon = "✦") {
  gallery.innerHTML = `
    <div class="gallery-loading">
      <div>
        <div style="font-size:32px;margin-bottom:12px;color:#D4AF37">
          ${icon}
        </div>
        <strong>${escapeHTML(title)}</strong>
        <p style="margin-top:9px;line-height:1.7">
          ${escapeHTML(description)}
        </p>
      </div>
    </div>
  `;
}

function getDateValue(item) {
  const date = item.createdAt;

  if (date && typeof date.toMillis === "function") {
    return date.toMillis();
  }

  if (date instanceof Date) {
    return date.getTime();
  }

  return 0;
}

function getCategory(item) {
  return String(item.category || "Activities").trim();
}

function getMediaType(item) {
  return String(item.resourceType || "image").toLowerCase();
}

function createFilterBar() {
  const existing = document.getElementById("prepsa-gallery-filters");

  if (existing) existing.remove();

  const wrapper = document.createElement("div");
  wrapper.id = "prepsa-gallery-filters";

  wrapper.style.cssText = `
    display:flex;
    flex-wrap:wrap;
    gap:10px;
    margin:0 0 25px;
  `;

  categories.forEach(category => {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = category;
    button.dataset.category = category;

    button.style.cssText = `
      padding:10px 17px;
      border:1px solid rgba(255,255,255,.15);
      border-radius:30px;
      background:rgba(255,255,255,.05);
      color:#b6c6dc;
      font-size:11px;
      font-weight:700;
      cursor:pointer;
      transition:all .3s ease;
    `;

    button.addEventListener("click", () => {
      activeCategory = category;
      updateFilterButtons();
      renderGallery();
    });

    wrapper.appendChild(button);
  });

  gallery.before(wrapper);
  updateFilterButtons();
}

function updateFilterButtons() {
  document.querySelectorAll("#prepsa-gallery-filters button")
    .forEach(button => {
      const active = button.dataset.category === activeCategory;

      button.style.background = active
        ? "linear-gradient(120deg,#D4AF37,#f3d77f)"
        : "rgba(255,255,255,.05)";

      button.style.color = active ? "#0A1F44" : "#b6c6dc";

      button.style.borderColor = active
        ? "#D4AF37"
        : "rgba(255,255,255,.15)";

      button.style.boxShadow = active
        ? "0 5px 20px rgba(212,175,55,.18)"
        : "none";
    });
}

function injectGalleryStyles() {
  if (document.getElementById("prepsa-gallery-styles")) return;

  const style = document.createElement("style");
  style.id = "prepsa-gallery-styles";

  style.textContent = `
    .prepsa-card {
      position:relative;
      overflow:hidden;
      border-radius:19px;
      border:1px solid rgba(255,255,255,.11);
      background:rgba(255,255,255,.055);
      box-shadow:0 12px 35px rgba(0,0,0,.17);
      opacity:0;
      transform:translateY(22px);
      animation:prepsaCardIn .65s ease forwards;
      transition:border-color .35s, box-shadow .35s, transform .35s;
    }

    .prepsa-card:hover {
      transform:translateY(-7px);
      border-color:rgba(0,180,216,.55);
      box-shadow:0 20px 45px rgba(0,0,0,.3),
                 0 0 20px rgba(0,180,216,.08);
    }

    .prepsa-card-media {
      position:relative;
      overflow:hidden;
      aspect-ratio:4 / 3;
      background:#06152f;
    }

    .prepsa-card-media img,
    .prepsa-card-media video {
      width:100%;
      height:100%;
      display:block;
      object-fit:cover;
      transition:transform .7s cubic-bezier(.2,.7,.2,1);
    }

    .prepsa-card:hover .prepsa-card-media img {
      transform:scale(1.07);
    }

    .prepsa-card-info {
      padding:17px;
    }

    .prepsa-card-info h3 {
      color:#fff;
      font-family:Poppins,sans-serif;
      font-size:14px;
      font-weight:700;
      overflow-wrap:anywhere;
    }

    .prepsa-card-info p {
      margin-top:8px;
      color:#a9bad3;
      font-size:11px;
      line-height:1.7;
      overflow-wrap:anywhere;
    }

    .prepsa-category {
      display:inline-block;
      margin-bottom:10px;
      padding:5px 10px;
      border-radius:20px;
      color:#9cecff;
      background:rgba(0,180,216,.1);
      border:1px solid rgba(0,180,216,.2);
      font-size:9px;
      font-weight:800;
      letter-spacing:.8px;
      text-transform:uppercase;
    }

    .prepsa-view-button {
      display:inline-flex;
      margin-top:14px;
      padding:9px 13px;
      border:1px solid rgba(212,175,55,.35);
      border-radius:20px;
      background:rgba(212,175,55,.08);
      color:#f0d47c;
      font-size:10px;
      font-weight:700;
      cursor:pointer;
      transition:.3s;
    }

    .prepsa-view-button:hover {
      background:#D4AF37;
      color:#0A1F44;
    }

    .prepsa-lightbox {
      position:fixed;
      inset:0;
      z-index:9999;
      display:flex;
      align-items:center;
      justify-content:center;
      padding:20px;
      background:rgba(2,9,23,.94);
      backdrop-filter:blur(14px);
      opacity:0;
      animation:prepsaFadeIn .25s ease forwards;
    }

    .prepsa-lightbox-inner {
      position:relative;
      width:min(100%,1000px);
      max-height:90vh;
      display:flex;
      flex-direction:column;
      align-items:center;
      gap:15px;
    }

    .prepsa-lightbox img,
    .prepsa-lightbox video {
      max-width:100%;
      max-height:75vh;
      object-fit:contain;
      border-radius:12px;
      box-shadow:0 15px 60px rgba(0,0,0,.5);
    }

    .prepsa-lightbox-title {
      color:#fff;
      font-size:14px;
      text-align:center;
      overflow-wrap:anywhere;
    }

    .prepsa-lightbox-close {
      position:fixed;
      top:20px;
      right:20px;
      width:43px;
      height:43px;
      border:1px solid rgba(255,255,255,.25);
      border-radius:50%;
      background:rgba(255,255,255,.1);
      color:#fff;
      font-size:24px;
      cursor:pointer;
    }

    .prepsa-empty {
      grid-column:1 / -1;
      padding:50px 20px;
      text-align:center;
      border:1px solid rgba(255,255,255,.1);
      border-radius:18px;
      background:rgba(255,255,255,.04);
      color:#b6c6dc;
    }

    @keyframes prepsaCardIn {
      to { opacity:1; transform:translateY(0); }
    }

    @keyframes prepsaFadeIn {
      to { opacity:1; }
    }

    @media(max-width:600px) {
      .prepsa-card-info { padding:14px; }
      .prepsa-lightbox { padding:12px; }
      .prepsa-lightbox img,
      .prepsa-lightbox video { max-height:70vh; }
    }

    @media(prefers-reduced-motion:reduce) {
      .prepsa-card {
        animation:none;
        opacity:1;
        transform:none;
      }
      .prepsa-card,
      .prepsa-card-media img {
        transition:none;
      }
    }
  `;

  document.head.appendChild(style);
}

function openLightbox(item) {
  const existing = document.querySelector(".prepsa-lightbox");
  if (existing) existing.remove();

  const type = getMediaType(item);
  const isVideo = type === "video";

  const overlay = document.createElement("div");
  overlay.className = "prepsa-lightbox";

  const inner = document.createElement("div");
  inner.className = "prepsa-lightbox-inner";

  const close = document.createElement("button");
  close.className = "prepsa-lightbox-close";
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", "Close viewer");

  const media = document.createElement(isVideo ? "video" : "img");
  media.src = item.url;
  media.alt = item.alt || item.title || "PREPSA media";

  if (isVideo) {
    media.controls = true;
    media.autoplay = true;
    media.playsInline = true;
  }

  const title = document.createElement("div");
  title.className = "prepsa-lightbox-title";
  title.textContent = item.title || "PREPSA School Moments";

  function closeViewer() {
    if (media.tagName === "VIDEO") media.pause();
    overlay.remove();
    document.removeEventListener("keydown", handleKey);
  }

  function handleKey(event) {
    if (event.key === "Escape") closeViewer();
  }

  close.addEventListener("click", closeViewer);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) closeViewer();
  });

  document.addEventListener("keydown", handleKey);

  inner.append(media, title);
  overlay.append(inner, close);
  document.body.appendChild(overlay);
}

function renderGallery() {
  const filtered = activeCategory === "All"
    ? mediaItems
    : mediaItems.filter(item =>
        getCategory(item).toLowerCase() === activeCategory.toLowerCase()
      );

  gallery.replaceChildren();

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "prepsa-empty";
    empty.textContent = activeCategory === "All"
      ? "No published media is available yet."
      : `No published media found in ${activeCategory}.`;

    gallery.appendChild(empty);
    return;
  }

  filtered.forEach((item, index) => {
    if (!item.url) return;

    const card = document.createElement("article");
    card.className = "prepsa-card";
    card.style.animationDelay = `${Math.min(index * 70, 700)}ms`;

    const mediaBox = document.createElement("div");
    mediaBox.className = "prepsa-card-media";

    const isVideo = getMediaType(item) === "video";

    const media = document.createElement(isVideo ? "video" : "img");

    media.src = item.url;
    media.alt = item.alt || item.title || "PREPSA school media";
    media.loading = "lazy";
    media.decoding = "async";

    if (isVideo) {
      media.controls = true;
      media.preload = "metadata";
      media.playsInline = true;
    }

    const info = document.createElement("div");
    info.className = "prepsa-card-info";

    const category = document.createElement("span");
    category.className = "prepsa-category";
    category.textContent = getCategory(item);

    const title = document.createElement("h3");
    title.textContent = item.title || "PREPSA School Moments";

    const description = document.createElement("p");
    description.textContent = item.description || item.alt || "A special moment at PREPSA.";

    const viewButton = document.createElement("button");
    viewButton.type = "button";
    viewButton.className = "prepsa-view-button";
    viewButton.textContent = isVideo ? "▶ View Video" : "↗ View Image";

    viewButton.addEventListener("click", () => openLightbox(item));

    if (!isVideo) {
      media.addEventListener("click", () => openLightbox(item));
      media.style.cursor = "zoom-in";
    }

    info.append(category, title, description, viewButton);
    mediaBox.appendChild(media);
    card.append(mediaBox, info);

    gallery.appendChild(card);
  });
}

async function loadGallery() {
  if (!gallery) return;

  injectGalleryStyles();

  showMessage("Loading PREPSA Moments", "Preparing your school memories...");

  try {
    const mediaQuery = query(
      collection(db, "media"),
      where("status", "==", "published"),
      limit(MEDIA_LIMIT)
    );

    const snapshot = await getDocs(mediaQuery);

    mediaItems = snapshot.docs
      .map(document => ({
        id: document.id,
        ...document.data()
      }))
      .sort((a, b) => getDateValue(b) - getDateValue(a));

    if (!mediaItems.length) {
      showMessage(
        "Your Gallery Is Ready",
        "Our school memories will appear here as soon as media is published."
      );
      return;
    }

    createFilterBar();
    renderGallery();

  } catch (error) {
    console.error("PREPSA gallery error:", error);

    showMessage(
      "Gallery temporarily unavailable",
      "We couldn't load the media right now. Please refresh the page and try again."
    );
  }
}

loadGallery();
