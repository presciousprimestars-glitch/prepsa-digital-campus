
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

/* HTML ELEMENTS */

const section = document.getElementById(
  "featured-moments"
);

const container = document.getElementById(
  "prepsa-featured-moments"
);

/* CONFIGURATION */

const MEDIA_LIMIT = 30;
const FEATURED_LIMIT = 6;

/* SCROLL OBSERVER INSTANCE */

let featuredObserver = null;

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
   FEATURED MOMENTS LOADING SKELETON
========================================= */

function showLoadingSkeleton() {
  if (!container) return;

  container.replaceChildren();

  for (let i = 0; i < 3; i++) {

    const card = document.createElement("div");

    card.className = "featured-skeleton";

    const image = document.createElement("div");

    image.className =
      "featured-shimmer featured-skeleton-image";

    const content = document.createElement("div");

    content.className = "p-6 md:p-7";

    const line1 = document.createElement("div");

    line1.className =
      "featured-shimmer featured-skeleton-line short";

    const line2 = document.createElement("div");

    line2.className =
      "featured-shimmer featured-skeleton-line long";

    const line3 = document.createElement("div");

    line3.className =
      "featured-shimmer featured-skeleton-line medium";

    content.append(line1, line2, line3);

    card.append(image, content);

    container.appendChild(card);
  }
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
    "featured-reveal group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-lg transition-all duration-500 hover:-translate-y-2 hover:border-brand-gold/60 hover:shadow-2xl";

  card.style.setProperty(
  "--featured-delay",
  `${index * 150}ms`
);
  /* IMAGE WRAPPER */

  const imageWrapper = document.createElement("div");

  imageWrapper.className =
    "relative aspect-[4/3] overflow-hidden bg-slate-100";

  /* IMAGE */

  const image = document.createElement("img");

  image.src = imageURL;

  image.alt =
    item.alt || item.title || "PREPSA school moment";

  image.loading = "lazy";
  image.decoding = "async";

  image.className =
    "h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110";

  image.addEventListener(
    "error",
    () => {
      image.removeAttribute("src");

      image.alt =
        "Photograph temporarily unavailable";

      image.className =
        "h-full w-full bg-slate-200 object-contain";

      const fallback = document.createElement("p");

      fallback.className =
        "absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-slate-500";

      fallback.textContent =
        "Photograph temporarily unavailable.";

      imageWrapper.appendChild(fallback);
    },
    { once: true }
  );

  /* IMAGE OVERLAY */

  const overlay = document.createElement("div");

  overlay.className =
    "absolute inset-0 bg-gradient-to-t from-brand-blue/75 via-transparent to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-100";

  /* CATEGORY BADGE */

  const category = document.createElement("span");

  category.className =
    "absolute left-5 top-5 rounded-full border border-brand-gold/50 bg-brand-blue/90 px-4 py-2 text-[10px] font-extrabold uppercase tracking-widest text-white shadow-lg backdrop-blur-md";

  category.textContent =
    item.category || "PREPSA Moments";

  /* IMAGE CAPTION */

  const imageCaption = document.createElement("div");

  imageCaption.className =
    "absolute bottom-5 left-5 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white";

  const captionDot = document.createElement("span");

  captionDot.className =
    "h-2 w-2 rounded-full bg-brand-gold";

  const captionText = document.createElement("span");

  captionText.textContent = "Life at PREPSA";

  imageCaption.append(captionDot, captionText);

  imageWrapper.append(
    image,
    overlay,
    category,
    imageCaption
  );

  /* CARD CONTENT */

  const content = document.createElement("div");

  content.className =
    "relative p-6 md:p-7";

  /* GOLD ACCENT */

  const goldLine = document.createElement("div");

  goldLine.className =
    "mb-4 h-1 w-12 rounded-full bg-brand-gold transition-all duration-500 group-hover:w-20";

  /* TITLE */

  const title = document.createElement("h3");

  title.className =
    "text-lg font-extrabold leading-snug text-brand-blue transition-colors duration-300 group-hover:text-brand-gold";

  title.textContent =
    item.title || "A Special PREPSA Moment";

  /* DESCRIPTION */

  const description = document.createElement("p");

  description.className =
    "mt-3 text-sm leading-7 text-slate-500";

  description.textContent =
    item.alt ||
    "Celebrating learning, growth and excellence at PREPSA.";

  /* GALLERY LINK */

  const link = document.createElement("a");

  link.href = "gallery.html";

  link.className =
    "mt-6 inline-flex items-center gap-3 text-sm font-extrabold text-brand-blue transition-all duration-300 hover:gap-5 hover:text-brand-gold";

  link.textContent = "Explore Moment";

  const arrow = document.createElement("span");

  arrow.textContent = "→";

  link.appendChild(arrow);

  /* ASSEMBLE CARD */

  content.append(
    goldLine,
    title,
    description,
    link
  );

  card.append(
    imageWrapper,
    content
  );

  return card;
}

/* =========================================
   FEATURED MOMENTS SCROLL OBSERVER
========================================= */

function observeFeaturedCards() {

  if (!section) return;

  /* FIND ALL ANIMATED ELEMENTS */

  const elements = section.querySelectorAll(
    ".featured-reveal"
  );

  /* BROWSER FALLBACK */

  if (!("IntersectionObserver" in window)) {

    elements.forEach(element => {
      element.classList.add("is-visible");
    });

    return;
  }

  /* CREATE OBSERVER ONLY ONCE */

  if (!featuredObserver) {

    featuredObserver = new IntersectionObserver(
      (entries, currentObserver) => {

        entries.forEach(entry => {

          if (entry.isIntersecting) {

            entry.target.classList.add("is-visible");

            currentObserver.unobserve(entry.target);
          }

        });

      },
      {
        threshold: 0.15,
        rootMargin: "0px 0px -40px 0px"
      }
    );

  }

  /* OBSERVE ALL FEATURED ELEMENTS */

  elements.forEach(element => {
    featuredObserver.observe(element);
  });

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
    /* SHOW LOADING SKELETON */

  showLoadingSkeleton();

  try {
      
    /* FIRESTORE QUERY */

    const mediaQuery = query(
      collection(db, "media"),
      where("status", "==", "published"),
      limit(MEDIA_LIMIT)
    );

    const snapshot = await getDocs(mediaQuery);

    /* FILTER PHOTOGRAPHS ONLY */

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

      /* NEWEST FIRST */

      .sort(
        (a, b) =>
          getDateValue(b) - getDateValue(a)
      )

      /* MAXIMUM SIX PHOTOGRAPHS */

      .slice(0, FEATURED_LIMIT);

    console.log(
      "PREPSA Featured Photographs:",
      photographs.length
    );

    /* EMPTY STATE */

    if (!photographs.length) {

      showMessage(
        "Our Memories Are Growing!",
        "Beautiful PREPSA moments will appear here as soon as photographs are published in our gallery."
      );

      return;
    }

    /* CLEAR LOADING MESSAGE */

    container.replaceChildren();

    /* CREATE PHOTOGRAPH CARDS */

    photographs.forEach((item, index) => {

      const card = createFeaturedCard(
        item,
        index
      );

      if (card) {
        container.appendChild(card);
      }

    });

    /* ACTIVATE CARD ANIMATIONS */

    observeFeaturedCards();

    /* EMPTY CARD FALLBACK */

    if (!container.querySelector("article")) {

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

/* OBSERVE HEADING BEFORE PHOTOGRAPHS LOAD */

observeFeaturedCards();

console.log(
  "PREPSA Featured Moments script loaded successfully."
);

/* LOAD PHOTOGRAPHS */

loadFeaturedMoments();
