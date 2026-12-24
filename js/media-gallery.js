import { db } from "./firebase.js";

import {
  collection,
  query,
  where,
  limit,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* =========================================
   PREPSA PREMIUM MEDIA GALLERY
   Firebase + Cloudinary Integration
========================================= */

const gallery = document.getElementById("prepsa-media-gallery");

const MEDIA_LIMIT = 30;

const COLORS = {
  navy: "#0A1F44",
  gold: "#D4AF37",
  cyan: "#00B4D8",
  white: "#FFFFFF"
};

/* Categories that must never appear in the gallery */
const EXCLUDED_CATEGORIES = new Set([
  "school-logo",
  "promotions"
]);

let mediaItems = [];
let activeCategory = "all";
let filterContainer = null;

/* =========================================
   UTILITY FUNCTIONS
========================================= */

function createElement(tag, className, text = "") {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text) element.textContent = text;

  return element;
}

function getMediaURL(item) {
  return typeof item.secureUrl === "string"
    ? item.secureUrl.trim()
    : "";
}

function getMediaType(item) {
  return String(item.resourceType || "image").toLowerCase();
}

function getCategory(item) {
  return String(item.category || "Uncategorised").trim();
}

/* Normalize categories for reliable comparison */
function getCategoryKey(item) {
  return getCategory(item)
    .toLowerCase()
    .replace(/[\s_]+/g, "-");
}

function isExcludedCategory(item) {
  return EXCLUDED_CATEGORIES.has(getCategoryKey(item));
}

function getDateValue(item) {
  const date = item.createdAt;

  if (date && typeof date.toMillis === "function") {
    return date.toMillis();
  }

  if (date instanceof Date) {
    return date.getTime();
  }

  if (typeof date === "number") {
    return date;
  }

  return 0;
}

/* =========================================
   INJECT PREMIUM GALLERY STYLES
========================================= */

function injectStyles() {
  if (document.getElementById("prepsa-gallery-styles")) return;

  const style = document.createElement("style");

  style.id = "prepsa-gallery-styles";

  style.textContent = `

    /* GALLERY FILTERS */

    #prepsa-gallery-filters {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
      gap: 10px;
      margin: 0 0 34px;
      padding: 0 4px;
    }

    .prepsa-filter {
      padding: 10px 18px;
      border: 1px solid #DCE5F0;
      border-radius: 30px;
      background: #FFFFFF;
      color: #334B69;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 3px 12px rgba(10,31,68,.05);
      transition:
        color .25s ease,
        background .25s ease,
        border-color .25s ease,
        box-shadow .25s ease,
        transform .25s ease;
    }

    .prepsa-filter:hover {
      border-color: ${COLORS.gold};
      color: ${COLORS.navy};
      box-shadow: 0 5px 15px rgba(212,175,55,.14);
      transform: translateY(-2px);
    }

    .prepsa-filter.active {
      background: ${COLORS.navy};
      color: #FFFFFF;
      border-color: ${COLORS.navy};
      box-shadow: 0 6px 18px rgba(10,31,68,.2);
    }

    .prepsa-filter:focus-visible,
    .prepsa-view-button:focus-visible,
    .prepsa-lightbox-close:focus-visible {
      outline: 3px solid ${COLORS.gold};
      outline-offset: 3px;
    }

    /* PREMIUM MEDIA CARD */

    .prepsa-gallery-card {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-width: 0;
      overflow: hidden;
      border: 1px solid #E1E8F1;
      border-radius: 18px;
      background: #FFFFFF;
      box-shadow: 0 7px 25px rgba(10,31,68,.08);
      opacity: 0;
      animation: prepsaReveal .55s ease forwards;
      transition:
        transform .35s ease,
        border-color .35s ease,
        box-shadow .35s ease;
    }

    .prepsa-gallery-card:hover {
      transform: translateY(-5px);
      border-color: ${COLORS.gold};
      box-shadow:
        0 16px 35px rgba(10,31,68,.13),
        0 0 0 2px rgba(212,175,55,.10);
    }

    /* IMAGE / VIDEO FRAME */

    .prepsa-media-frame {
      position: relative;
      flex-shrink: 0;
      overflow: hidden;
      width: 100%;
      aspect-ratio: 4 / 3;
      background: #E8EEF5;
    }

    .prepsa-media-frame img,
    .prepsa-media-frame video {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .prepsa-media-frame img {
      cursor: zoom-in;
      transition: transform .65s ease;
    }

    .prepsa-gallery-card:hover .prepsa-media-frame img {
      transform: scale(1.045);
    }

    /* CARD INFORMATION */

    .prepsa-card-content {
      position: relative;
      display: flex;
      flex: 1;
      flex-direction: column;
      align-items: flex-start;
      min-width: 0;
      padding: 22px;
      border-top: 1px solid #EDF1F6;
      background: #FFFFFF;
    }

    .prepsa-card-content::before {
      content: "";
      position: absolute;
      top: 0;
      left: 22px;
      width: 45px;
      height: 3px;
      background: linear-gradient(
        90deg,
        ${COLORS.gold},
        ${COLORS.cyan}
      );
      border-radius: 0 0 5px 5px;
    }

    .prepsa-category-label {
      display: inline-flex;
      align-items: center;
      max-width: 100%;
      margin: 3px 0 12px;
      padding: 6px 11px;
      overflow: hidden;
      border: 1px solid #BDEBF3;
      border-radius: 20px;
      background: #E9F9FC;
      color: #075D75;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: .7px;
      text-transform: uppercase;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .prepsa-card-title {
      width: 100%;
      min-height: 3.2em;
      margin: 0;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      color: ${COLORS.navy};
      font-family: Poppins, sans-serif;
      font-size: 15px;
      font-weight: 800;
      line-height: 1.6;
      overflow-wrap: anywhere;
    }

    .prepsa-card-description {
      width: 100%;
      min-height: 3.6em;
      margin: 9px 0 0;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      color: #52647B;
      font-size: 11px;
      font-weight: 500;
      line-height: 1.8;
      overflow-wrap: anywhere;
    }

    /* VIEW BUTTON */

    .prepsa-view-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      margin-top: auto;
      padding: 10px 17px;
      border: 1px solid ${COLORS.navy};
      border-radius: 25px;
      background: ${COLORS.navy};
      color: #FFFFFF;
      font-family: Poppins, sans-serif;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
      transition:
        color .25s ease,
        background .25s ease,
        border-color .25s ease,
        box-shadow .25s ease,
        transform .25s ease;
    }

    .prepsa-view-button:hover {
      border-color: ${COLORS.gold};
      background: ${COLORS.gold};
      color: ${COLORS.navy};
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(212,175,55,.22);
    }

    /* EMPTY STATE */

    .prepsa-gallery-empty {
      grid-column: 1 / -1;
      padding: 55px 20px;
      border: 1px solid #E1E8F1;
      border-radius: 18px;
      background: #FFFFFF;
      color: #52647B;
      text-align: center;
      box-shadow: 0 7px 25px rgba(10,31,68,.06);
    }

    .prepsa-gallery-empty strong {
      display: block;
      margin-bottom: 10px;
      color: ${COLORS.navy};
      font-size: 17px;
    }

    .prepsa-gallery-empty p {
      font-size: 12px;
      line-height: 1.8;
    }

    /* LIGHTBOX */

    .prepsa-lightbox {
      position: fixed;
      inset: 0;
      z-index: 99999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(2,9,23,.95);
      backdrop-filter: blur(14px);
      animation: prepsaFade .25s ease;
    }

    .prepsa-lightbox-inner {
      width: min(100%, 1000px);
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 15px;
    }

    .prepsa-lightbox-media {
      max-width: 100%;
      max-height: 75vh;
      object-fit: contain;
      border-radius: 12px;
      box-shadow: 0 15px 60px rgba(0,0,0,.5);
    }

    .prepsa-lightbox-title {
      color: #FFFFFF;
      font-size: 14px;
      text-align: center;
      overflow-wrap: anywhere;
    }

    .prepsa-lightbox-close {
      position: fixed;
      top: 20px;
      right: 20px;
      width: 44px;
      height: 44px;
      border: 1px solid rgba(255,255,255,.25);
      border-radius: 50%;
      background: rgba(255,255,255,.1);
      color: #FFFFFF;
      font-size: 25px;
      cursor: pointer;
    }

    /* LOADING */

    .prepsa-loading {
      grid-column: 1 / -1;
      min-height: 190px;
      display: grid;
      place-items: center;
      border: 1px solid #E1E8F1;
      border-radius: 18px;
      background: #FFFFFF;
      color: #52647B;
      text-align: center;
      font-size: 13px;
    }

    .prepsa-loader {
      width: 34px;
      height: 34px;
      margin: 0 auto 14px;
      border: 3px solid #E1E8F1;
      border-top-color: ${COLORS.cyan};
      border-right-color: ${COLORS.gold};
      border-radius: 50%;
      animation: prepsaSpin 1s linear infinite;
    }

    /* ANIMATIONS */

    @keyframes prepsaSpin {
      to { transform: rotate(360deg); }
    }

    @keyframes prepsaReveal {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes prepsaFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    /* TABLET */

    @media (max-width: 900px) {
      .prepsa-card-content {
        padding: 19px;
      }
    }

    /* MOBILE */

    @media (max-width: 600px) {
      #prepsa-gallery-filters {
        gap: 7px;
        margin-bottom: 23px;
        padding: 0 5px;
      }

      .prepsa-filter {
        padding: 9px 13px;
        font-size: 10px;
      }

      .prepsa-gallery-card {
        border-radius: 15px;
      }

      .prepsa-card-content {
        padding: 17px;
      }

      .prepsa-card-content::before {
        left: 17px;
      }

      .prepsa-category-label {
        margin-bottom: 10px;
        font-size: 8px;
      }

      .prepsa-card-title {
        font-size: 14px;
        min-height: 3.2em;
      }

      .prepsa-card-description {
        font-size: 11px;
        min-height: 3.6em;
      }

      .prepsa-view-button {
        padding: 10px 15px;
        font-size: 10px;
      }

      .prepsa-lightbox {
        padding: 12px;
      }

      .prepsa-lightbox-media {
        max-height: 70vh;
      }

      .prepsa-lightbox-close {
        top: 12px;
        right: 12px;
      }
    }

    /* SMALL PHONES */

    @media (max-width: 380px) {
      #prepsa-gallery-filters {
        gap: 6px;
      }

      .prepsa-filter {
        padding: 8px 10px;
        font-size: 9px;
      }

      .prepsa-card-content {
        padding: 15px;
      }

      .prepsa-card-title {
        font-size: 13px;
      }
    }

    /* ACCESSIBILITY */

    @media (prefers-reduced-motion: reduce) {
      .prepsa-gallery-card {
        animation: none;
        opacity: 1;
        transition: none;
      }

      .prepsa-gallery-card:hover,
      .prepsa-filter:hover,
      .prepsa-view-button:hover {
        transform: none;
      }

      .prepsa-media-frame img {
        transition: none;
      }

      .prepsa-loader {
        animation-duration: 2s;
      }
    }
  `;

  document.head.appendChild(style);
}

/* =========================================
   MESSAGE DISPLAY
========================================= */

function showMessage(title, description, icon = "✦") {
  if (!gallery) return;

  gallery.replaceChildren();

  const box = createElement("div", "prepsa-gallery-empty");
  const symbol = createElement("div", "", icon);

  symbol.style.cssText = `
    font-size:32px;
    color:${COLORS.gold};
    margin-bottom:14px;
  `;

  const heading = createElement("strong", "", title);
  const paragraph = createElement("p", "", description);

  box.append(symbol, heading, paragraph);
  gallery.appendChild(box);
}

function showLoading() {
  if (!gallery) return;

  gallery.replaceChildren();

  const loading = createElement("div", "prepsa-loading");
  const content = document.createElement("div");
  const spinner = createElement("div", "prepsa-loader");

  const message = createElement(
    "div",
    "",
    "Preparing your PREPSA memories..."
  );

  content.append(spinner, message);
  loading.appendChild(content);
  gallery.appendChild(loading);
}

/* =========================================
   DYNAMIC CATEGORY FILTERS
========================================= */

function createFilterBar() {
  if (filterContainer) {
    filterContainer.remove();
    filterContainer = null;
  }

  filterContainer = document.createElement("div");
  filterContainer.id = "prepsa-gallery-filters";

  /* Build unique, permitted categories only */
  const categories = new Map([
  ["school-life", "School Life"]
]);
  
  mediaItems.forEach(item => {
    const key = getCategoryKey(item);

    if (
      !key ||
      key === "all" ||
      EXCLUDED_CATEGORIES.has(key) ||
      categories.has(key)
    ) {
      return;
    }

    categories.set(key, getCategory(item));
  });

  const filters = [
    { key: "all", label: "All" },
    ...Array.from(categories, ([key, label]) => ({
      key,
      label
    }))
  ];

  filters.forEach(({ key, label }) => {
    const button = createElement(
      "button",
      "prepsa-filter",
      label
    );

    button.type = "button";
    button.dataset.category = key;

    if (key === activeCategory) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      activeCategory = key;

      filterContainer
        .querySelectorAll(".prepsa-filter")
        .forEach(filter => {
          filter.classList.toggle(
            "active",
            filter.dataset.category === activeCategory
          );
        });

      renderGallery();
    });

    filterContainer.appendChild(button);
  });

  gallery.before(filterContainer);
}

/* =========================================
   FULL-SCREEN MEDIA VIEWER
========================================= */

function openLightbox(item) {
  const mediaURL = getMediaURL(item);

  if (!mediaURL) return;

  const existing = document.querySelector(
    ".prepsa-lightbox"
  );

  if (existing) existing.remove();

  const isVideo = getMediaType(item) === "video";

  const overlay = createElement(
    "div",
    "prepsa-lightbox"
  );

  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute(
    "aria-label",
    item.title || "PREPSA media viewer"
  );

  const inner = createElement(
    "div",
    "prepsa-lightbox-inner"
  );

  const closeButton = createElement(
    "button",
    "prepsa-lightbox-close",
    "×"
  );

  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close viewer");

  const media = document.createElement(
    isVideo ? "video" : "img"
  );

  media.className = "prepsa-lightbox-media";
  media.src = mediaURL;

  if (isVideo) {
    media.controls = true;
    media.autoplay = true;
    media.playsInline = true;
  } else {
    media.alt = item.alt || item.title || "PREPSA media";
  }

  const title = createElement(
    "div",
    "prepsa-lightbox-title",
    item.title || "PREPSA School Moments"
  );

  function closeViewer() {
    if (media.tagName === "VIDEO") {
      media.pause();
      media.removeAttribute("src");
      media.load();
    }

    overlay.remove();

    document.removeEventListener(
      "keydown",
      handleKeyboard
    );
  }

  function handleKeyboard(event) {
    if (event.key === "Escape") {
      closeViewer();
    }
  }

  closeButton.addEventListener("click", closeViewer);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) {
      closeViewer();
    }
  });

  document.addEventListener(
    "keydown",
    handleKeyboard
  );

  inner.append(media, title);
  overlay.append(inner, closeButton);

  document.body.appendChild(overlay);
  closeButton.focus();
}

/* =========================================
   CREATE PREMIUM MEDIA CARD
========================================= */

function createMediaCard(item, index) {
  const mediaURL = getMediaURL(item);

  if (!mediaURL) return null;

  const isVideo = getMediaType(item) === "video";

  const card = createElement(
    "article",
    "prepsa-gallery-card"
  );

  card.style.animationDelay =
    `${Math.min(index * 70, 700)}ms`;

  const frame = createElement(
    "div",
    "prepsa-media-frame"
  );

  const media = document.createElement(
    isVideo ? "video" : "img"
  );

  media.src = mediaURL;

  if (isVideo) {
    media.controls = true;
    media.preload = "metadata";
    media.playsInline = true;
  } else {
    media.alt =
      item.alt || item.title || "PREPSA school media";

    media.loading = "lazy";
    media.decoding = "async";

    media.addEventListener("click", () => {
      openLightbox(item);
    });
  }

  const content = createElement(
    "div",
    "prepsa-card-content"
  );

  const category = createElement(
    "span",
    "prepsa-category-label",
    getCategory(item)
  );

  const title = createElement(
    "h3",
    "prepsa-card-title",
    item.title || "PREPSA School Moments"
  );

  const description = createElement(
    "p",
    "prepsa-card-description",
    item.alt || "A special moment at PREPSA."
  );

  const viewButton = createElement(
    "button",
    "prepsa-view-button",
    isVideo ? "▶ View Video" : "↗ View Image"
  );

  viewButton.type = "button";

  viewButton.addEventListener("click", () => {
    openLightbox(item);
  });

  frame.appendChild(media);

  content.append(
    category,
    title,
    description,
    viewButton
  );

  card.append(frame, content);

  return card;
}

/* =========================================
   RENDER GALLERY
========================================= */

function renderGallery() {
  if (!gallery) return;

  gallery.replaceChildren();

  /*
   * Final safety filter:
   * excluded categories cannot appear in All
   * or in any individual category.
   */
  const galleryItems = mediaItems.filter(item =>
    getMediaURL(item) && !isExcludedCategory(item)
  );

  const filteredItems =
    activeCategory === "all"
      ? galleryItems
      : galleryItems.filter(item =>
          getCategoryKey(item) === activeCategory
        );

  if (!filteredItems.length) {
    showMessage(
      "No Media Found",
      activeCategory === "all"
        ? "Published school memories will appear here."
        : `There are currently no published items in ${activeCategory}.`
    );

    return;
  }

  filteredItems.forEach((item, index) => {
    const card = createMediaCard(item, index);

    if (card) {
      gallery.appendChild(card);
    }
  });

  if (!gallery.children.length) {
    showMessage(
      "Media Unavailable",
      "The published records do not contain usable media URLs."
    );
  }
}

/* =========================================
   FETCH PUBLISHED MEDIA FROM FIRESTORE
========================================= */

async function loadGallery() {
  if (!gallery) {
    console.error(
      "PREPSA gallery container was not found."
    );
    return;
  }

  injectStyles();
  showLoading();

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
      .filter(item =>
        getMediaURL(item) &&
        !isExcludedCategory(item)
      )
      .sort(
        (a, b) => getDateValue(b) - getDateValue(a)
      );

    console.log(
      "PREPSA published gallery media loaded:",
      mediaItems.length
    );

    if (!mediaItems.length) {
      showMessage(
        "Your Gallery Is Ready",
        "No published gallery media with a valid Cloudinary URL was found. Publish media from the admin dashboard to display it here."
      );

      if (filterContainer) {
        filterContainer.remove();
        filterContainer = null;
      }

      return;
    }

    activeCategory = "all";

    createFilterBar();
    renderGallery();

  } catch (error) {
    console.error(
      "PREPSA gallery loading error:",
      error
    );

    showMessage(
      "Gallery Temporarily Unavailable",
      "We couldn't retrieve the published media. Please refresh the page and try again."
    );
  }
}

/* =========================================
   START GALLERY
========================================= */

loadGallery();
