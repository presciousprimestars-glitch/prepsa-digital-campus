
import { db } from "./firebase.js";

import {
  collection,
  query,
  where,
  limit,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* =========================================
   PREPSA FEATURED MOMENTS
   Firebase + Cloudinary Integration
========================================= */

const container = document.getElementById(
  "prepsa-featured-moments"
);
if (container) {
  container.innerHTML = `
    <div class="col-span-full rounded-xl bg-white p-8 text-center">
      <p class="font-bold text-brand-blue">
        Featured Moments script is connected!
      </p>
    </div>
  `;
}

const MEDIA_LIMIT = 30;
const FEATURED_LIMIT = 6;

/* =========================================
   DATE HANDLING
========================================= */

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
   MESSAGE DISPLAY
========================================= */

function showMessage(title, message) {
  if (!container) return;

  container.replaceChildren();

  const box = document.createElement("div");

  box.className =
    "col-span-full rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm";

  const heading = document.createElement("h3");

  heading.className =
    "text-lg font-bold text-brand-blue";

  heading.textContent = title;

  const paragraph = document.createElement("p");

  paragraph.className =
    "mt-3 text-sm leading-7 text-slate-500";

  paragraph.textContent = message;

  box.append(heading, paragraph);

  container.appendChild(box);
}

/* =========================================
   FEATURED CARD
========================================= */

function createFeaturedCard(item, index) {
  const imageURL =
    typeof item.secureUrl === "string"
      ? item.secureUrl.trim()
      : "";

  if (!imageURL) return null;

  const card = document.createElement("article");

  card.className =
    "group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md transition duration-500 hover:-translate-y-2 hover:border-brand-gold hover:shadow-xl";

  card.style.animation =
    `featuredReveal .6s ease ${index * 100}ms both`;

  /* IMAGE */

  const imageWrapper = document.createElement("div");

  imageWrapper.className =
    "relative aspect-[4/3] overflow-hidden bg-slate-100";

  const image = document.createElement("img");

  image.src = imageURL;

  image.alt =
    item.alt || item.title || "PREPSA school moment";

  image.loading = "lazy";
  image.decoding = "async";

  image.className =
    "h-full w-full object-cover transition duration-700 group-hover:scale-110";

  image.addEventListener("error", () => {
    card.remove();

    if (
      container &&
      !container.querySelector("article")
    ) {
      showMessage(
        "Images Unavailable",
        "Please check back later to explore PREPSA moments."
      );
    }
  });

  imageWrapper.appendChild(image);

  /* CATEGORY BADGE */

  const category = document.createElement("span");

  category.className =
    "absolute left-4 top-4 rounded-full border border-white/30 bg-brand-blue/90 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md";

  category.textContent =
    item.category || "PREPSA Moments";

  imageWrapper.appendChild(category);

  /* CONTENT */

  const content = document.createElement("div");

  content.className = "p-6";

  const title = document.createElement("h3");

  title.className =
    "text-lg font-bold leading-snug text-brand-blue";

  title.textContent =
    item.title || "A Special PREPSA Moment";

  const description = document.createElement("p");

  description.className =
    "mt-3 text-sm leading-7 text-slate-500";

  description.textContent =
    item.alt || "Celebrating learning, growth and excellence at PREPSA.";

  /* GALLERY LINK */

  const link = document.createElement("a");

  link.href = "gallery.html";

  link.className =
    "mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand-blue transition hover:text-brand-gold";

  link.textContent = "Explore Moment";

  const arrow = document.createElement("span");

  arrow.textContent = "→";

  link.appendChild(arrow);

  content.append(title, description, link);

  card.append(imageWrapper, content);

  return card;
}

/* =========================================
   INJECT ANIMATIONS
========================================= */

function injectStyles() {
  if (document.getElementById("featured-moments-styles")) {
    return;
  }

  const style = document.createElement("style");

  style.id = "featured-moments-styles";

  style.textContent = `
    @keyframes featuredReveal {
      from {
        opacity: 0;
        transform: translateY(25px);
      }

      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .group {
        transition: none !important;
      }

      .group img {
        transition: none !important;
      }

      article[style*="featuredReveal"] {
        animation: none !important;
      }
    }
  `;

  document.head.appendChild(style);
}

/* =========================================
   LOAD FEATURED PHOTOGRAPHS
========================================= */

async function loadFeaturedMoments() {
  if (!container) {
    console.error(
      "PREPSA Featured Moments container not found."
    );

    return;
  }

  injectStyles();

  try {
    const mediaQuery = query(
      collection(db, "media"),
      where("status", "==", "published"),
      limit(MEDIA_LIMIT)
    );

    const snapshot = await getDocs(mediaQuery);

    const photographs = snapshot.docs
      .map(document => ({
        id: document.id,
        ...document.data()
      }))
      .filter(item => {
        const type = String(
          item.resourceType || "image"
        ).toLowerCase();

        return (
          type === "image" &&
          typeof item.secureUrl === "string" &&
          item.secureUrl.trim() !== ""
        );
      })
      .sort(
        (a, b) => getDateValue(b) - getDateValue(a)
      )
      .slice(0, FEATURED_LIMIT);

    console.log(
      "PREPSA Featured Photographs:",
      photographs.length
    );

    if (!photographs.length) {
      showMessage(
        "Our Memories Are Growing!",
        "Beautiful PREPSA moments will appear here as soon as photographs are published in our gallery."
      );

      return;
    }

    container.replaceChildren();

    photographs.forEach((item, index) => {
      const card = createFeaturedCard(item, index);

      if (card) {
        container.appendChild(card);
      }
    });

    if (!container.children.length) {
      showMessage(
        "Featured Moments Coming Soon",
        "Please visit our gallery again shortly."
      );
    }

  } catch (error) {
    console.error(
      "PREPSA Featured Moments Error:",
      error
    );

    showMessage(
      "Moments Temporarily Unavailable",
      "We couldn't load our photographs. Please refresh the page and try again."
    );
  }
}

/* =========================================
   INITIALISE
========================================= */
console.log("PREPSA Featured Moments script loaded.");
loadFeaturedMoments();
