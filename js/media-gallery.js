
import { db } from "./firebase.js";

import {
  collection,
  query,
  where,
  limit,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* =========================================
   PREPSA MEDIA GALLERY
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

let mediaItems = [];
let activeCategory = "All";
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
   INJECT GALLERY STYLES
========================================= */

function injectStyles() {
  if (document.getElementById("prepsa-gallery-styles")) return;

  const style = document.createElement("style");

  style.id = "prepsa-gallery-styles";

  style.textContent = `
    #prepsa-gallery-filters {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: 0 0 28px;
    }

    .prepsa-filter {
      padding: 10px 17px;
      border: 1px solid rgba(255,255,255,.14);
      border-radius: 30px;
      background: rgba(255,255,255,.05);
      color: #b6c6dc;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      transition: .3s ease;
    }

    .prepsa-filter:hover {
      border-color: ${COLORS.cyan};
      color: white;
      transform: translateY(-2px);
    }

    .prepsa-filter.active {
      background: linear-gradient(
        120deg,
        ${COLORS.gold},
        #f3d77f
      );
      color: ${COLORS.navy};
      border-color: ${COLORS.gold};
      box-shadow: 0 5px 20px rgba(212,175,55,.2);
    }

    .prepsa-gallery-card {
      overflow: hidden;
      min-width: 0;
      border: 1px solid rgba(255,255,255,.11);
      border-radius: 19px;
      background: rgba(255,255,255,.055);
      box-shadow: 0 12px 35px rgba(0,0,0,.17);
      opacity: 0;
      transform: translateY(20px);
      animation: prepsaReveal .65s ease forwards;
      transition:
        transform .35s ease,
        border-color .35s ease,
        box-shadow .35s ease;
    }

    .prepsa-gallery-card:hover {
      transform: translateY(-7px);
      border-color: rgba(0,180,216,.55);
      box-shadow:
        0 20px 45px rgba(0,0,0,.3),
        0 0 20px rgba(0,180,216,.08);
    }

    .prepsa-media-frame {
      position: relative;
      overflow: hidden;
      aspect-ratio: 4 / 3;
      background: #06152f;
    }

    .prepsa-media-frame img,
    .prepsa-media-frame video {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
    }

    .prepsa-media-frame img {
      cursor: zoom-in;
      transition: transform .7s ease;
    }

    .prepsa-gallery-card:hover .prepsa-media-frame img {
      transform: scale(1.07);
    }

    .prepsa-card-content {
      padding: 17px;
    }

    .prepsa-category-label {
      display: inline-block;
      margin-bottom: 10px;
      padding: 5px 10px;
      border: 1px solid rgba(0,180,216,.2);
      border-radius: 20px;
      background: rgba(0,180,216,.1);
      color: #9cecff;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: .8px;
      text-transform: uppercase;
    }

    .prepsa-card-title {
      color: white;
      font-family: Poppins, sans-serif;
      font-size: 14px;
      font-weight: 700;
      overflow-wrap: anywhere;
    }

    .prepsa-card-description {
      margin-top: 8px;
      color: #a9bad3;
      font-size: 11px;
      line-height: 1.7;
      overflow-wrap: anywhere;
    }

    .prepsa-view-button {
      display: inline-flex;
      margin-top: 14px;
      padding: 9px 14px;
      border: 1px solid rgba(212,175,55,.4);
      border-radius: 22px;
      background: rgba(212,175,55,.08);
      color: #f0d47c;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
      transition: .3s ease;
    }

    .prepsa-view-button:hover {
      background: ${COLORS.gold};
      color: ${COLORS.navy};
    }

    .prepsa-gallery-empty {
      grid-column: 1 / -1;
      padding: 55px 20px;
      border: 1px solid rgba(255,255,255,.1);
      border-radius: 18px;
      background: rgba(255,255,255,.04);
      color: #b6c6dc;
      text-align: center;
    }

    .prepsa-gallery-empty strong {
      display: block;
      margin-bottom: 10px;
      color: white;
      font-size: 17px;
    }

    .prepsa-gallery-empty p {
      font-size: 12px;
      line-height: 1.8;
    }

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
      color: white;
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
      color: white;
      font-size: 25px;
      cursor: pointer;
    }

    .prepsa-loading {
      grid-column: 1 / -1;
      min-height: 190px;
      display: grid;
      place-items: center;
      border: 1px solid rgba(255,255,255,.1);
      border-radius: 18px;
      background: rgba(255,255,255,.04);
      color: #b6c6dc;
      text-align: center;
      font-size: 13px;
    }

    .prepsa-loader {
      width: 34px;
      height: 34px;
      margin: 0 auto 14px;
      border: 3px solid rgba(255,255,255,.12);
      border-top-color: ${COLORS.cyan};
      border-right-color: ${COLORS.gold};
      border-radius: 50%;
      animation: prepsaSpin 1s linear infinite;
    }

    @keyframes prepsaSpin {
      to { transform: rotate(360deg); }
    }

    @keyframes prepsaReveal {
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @keyframes prepsaFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @media(max-width:600px) {
      #prepsa-gallery-filters {
        gap: 8px;
      }

      .prepsa-filter {
        padding: 9px 13px;
        font-size: 10px;
      }

      .prepsa-card-content {
        padding: 14px;
      }

      .prepsa-lightbox {
        padding: 12px;
      }

      .prepsa-lightbox-media {
        max-height: 70vh;
      }
    }

    @media(prefers-reduced-motion:reduce) {
      .prepsa-gallery-card {
        animation: none;
        opacity: 1;
        transform: none;
      }

      .prepsa-gallery-card,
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
  }

  filterContainer = document.createElement("div");
  filterContainer.id = "prepsa-gallery-filters";

  const uniqueCategories = [
    "All",
    ...new Set(
      mediaItems
        .map(getCategory)
        .filter(category =>
          category &&
          category.toLowerCase() !== "all"
        )
    )
  ];

  uniqueCategories.forEach(category => {
    const button = createElement(
      "button",
      "prepsa-filter",
      category
    );

    button.type = "button";

    if (category === activeCategory) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      activeCategory = category;

      filterContainer
        .querySelectorAll(".prepsa-filter")
        .forEach(filter => {
          filter.classList.toggle(
            "active",
            filter.textContent === activeCategory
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
}

/* =========================================
   CREATE MEDIA CARD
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
  gallery.replaceChildren();

  const filteredItems =
    activeCategory === "All"
      ? mediaItems
      : mediaItems.filter(item =>
          getCategory(item).toLowerCase() ===
          activeCategory.toLowerCase()
        );

  if (!filteredItems.length) {
    showMessage(
      "No Media Found",
      activeCategory === "All"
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
      .filter(item => getMediaURL(item))
      .sort(
        (a, b) => getDateValue(b) - getDateValue(a)
      );

    console.log(
      "PREPSA published media loaded:",
      mediaItems.length
    );

    if (!mediaItems.length) {
      showMessage(
        "Your Gallery Is Ready",
        "No published media with a valid Cloudinary URL was found. Publish media from the admin dashboard to display it here."
      );

      if (filterContainer) {
        filterContainer.remove();
        filterContainer = null;
      }

      return;
    }

    activeCategory = "All";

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
