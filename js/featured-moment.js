
import { db } from "./firebase.js";

import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* =========================================
   PREPSA FEATURED MOMENTS
   Firebase + Cloudinary Integration
========================================= */

const section = document.getElementById("featured-moments");

const container = document.getElementById(
  "prepsa-featured-moments"
);

const MEDIA_LIMIT = 30;
const FEATURED_LIMIT = 6;
const MINIMUM_SKELETON_TIME = 700;

let featuredObserver = null;
let featuredLoadObserver = null;
let featuredLoadingStarted = false;

/* =========================================
   DATE HANDLING
========================================= */

function getDateValue(value) {
  if (!value) return 0;

  if (typeof value.toDate === "function") {
    return value.toDate().getTime();
  }

  if (value instanceof Date) {
    return value.getTime();
  }

  const parsed = new Date(value).getTime();

  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatDate(value) {
  const timestamp = getDateValue(value);

  if (!timestamp) return "";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date(timestamp));
}

/* =========================================
   MESSAGE DISPLAY
========================================= */

function showMessage(message) {
  if (!container) return;

  container.replaceChildren();

  const wrapper = document.createElement("div");

  wrapper.className =
    "col-span-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm";

  const text = document.createElement("p");

  text.className =
    "text-sm leading-7 text-slate-600";

  text.textContent = message;

  wrapper.appendChild(text);

  container.appendChild(wrapper);
}

/* =========================================
   LOADING SKELETON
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
   CREATE FEATURED PHOTO CARD
========================================= */

function createFeaturedCard(item, index) {
  const card = document.createElement("article");

  card.className =
    "featured-reveal group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-lg transition-all duration-500 hover:-translate-y-2 hover:border-brand-gold/60 hover:shadow-2xl";

  card.style.setProperty(
    "--featured-delay",
    `${index * 150}ms`
  );

  const imageWrapper = document.createElement("div");

  imageWrapper.className =
    "relative aspect-[4/3] overflow-hidden bg-slate-100";

  const image = document.createElement("img");

  image.src = item.secureUrl;

  image.alt =
    item.title ||
    item.caption ||
    "A memorable moment at Prescious Prime Stars Academy";

  image.loading = "lazy";
  image.decoding = "async";

  image.className =
    "h-full w-full object-cover transition-transform duration-700 group-hover:scale-110";

  image.addEventListener("error", () => {
    image.removeAttribute("src");
    image.alt = "Image currently unavailable";
  });

  imageWrapper.appendChild(image);

  const imageOverlay = document.createElement("div");

  imageOverlay.className =
    "pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1F44]/25 via-transparent to-transparent";

  imageWrapper.appendChild(imageOverlay);

  const content = document.createElement("div");

  content.className = "p-6 md:p-7";

  const category = document.createElement("span");

  category.className =
    "inline-flex rounded-full bg-[#0A1F44]/5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#0A1F44]";

  category.textContent =
    item.category || "School Life";

  content.appendChild(category);

  const title = document.createElement("h3");

  title.className =
    "mt-4 text-lg font-bold leading-snug text-[#0A1F44] transition-colors duration-300 group-hover:text-[#B58B20]";

  title.textContent =
    item.title ||
    item.caption ||
    "A Moment to Remember";

  content.appendChild(title);

  const dateText = formatDate(item.createdAt);

  if (dateText) {
    const date = document.createElement("p");

    date.className =
      "mt-3 text-sm font-medium text-slate-500";

    date.textContent = dateText;

    content.appendChild(date);
  }

  card.append(imageWrapper, content);

  return card;
}

/* =========================================
   FEATURED ELEMENT REVEAL ANIMATIONS
========================================= */

function observeFeaturedCards() {
  if (!section) return;

  const elements = section.querySelectorAll(
    ".featured-reveal"
  );

  if (!("IntersectionObserver" in window)) {
    elements.forEach(element => {
      element.classList.add("is-visible");
    });

    return;
  }

  if (!featuredObserver) {
    featuredObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");

            featuredObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px"
      }
    );
  }

  elements.forEach(element => {
    if (
      element.dataset.revealObserved === "true" ||
      element.classList.contains("is-visible")
    ) {
      return;
    }

    element.dataset.revealObserved = "true";

    featuredObserver.observe(element);
  });
}

/* =========================================
   LOAD FEATURED PHOTOS
========================================= */

async function loadFeaturedMoments() {
  if (!container || featuredLoadingStarted) return;

  featuredLoadingStarted = true;

  showLoadingSkeleton();

  try {
    const mediaQuery = query(
  collection(db, "media"),
  where("status", "==", "published"),
  orderBy("createdAt", "desc"),
  limit(MEDIA_LIMIT)
);

    /*
      Fetch the photos and allow the shimmer
      to remain visible for at least 700ms.
    */

    const [snapshot] = await Promise.all([
      getDocs(mediaQuery),

      new Promise(resolve => {
        setTimeout(
          resolve,
          MINIMUM_SKELETON_TIME
        );
      })
    ]);

    const photos = snapshot.docs
      .map(document => ({
        id: document.id,
        ...document.data()
      }))
      .filter(item =>
  item.resourceType === "image" &&
  item.category !== "school-logo" &&
  item.category !== "promotions" &&
  typeof item.secureUrl === "string" &&
  item.secureUrl.startsWith("https://")
)
      .sort((a, b) => {
        return (
          getDateValue(b.createdAt) -
          getDateValue(a.createdAt)
        );
      })
      .slice(0, FEATURED_LIMIT);

    if (photos.length === 0) {
      showMessage(
        "Our Featured Moments will appear here soon. Please visit our Gallery to explore more of life at PREPSA."
      );

      return;
    }

    container.replaceChildren();

    photos.forEach((photo, index) => {
      const card = createFeaturedCard(
        photo,
        index
      );

      container.appendChild(card);
    });

    /*
      Observe newly created photo cards
      so their entrance animations work.
    */

    observeFeaturedCards();

  } catch (error) {
    console.error(
      "PREPSA Featured Moments loading error:",
      error
    );

    showMessage(
      "We couldn't load the Featured Moments right now. Please try again later."
    );
  }
}

/* =========================================
   LOAD WHEN SECTION APPROACHES VIEWPORT
========================================= */

function startFeaturedLoadingWhenVisible() {
  if (!section || !container) {
    console.error(
      "PREPSA Featured Moments section or container not found."
    );

    return;
  }

  if (!("IntersectionObserver" in window)) {
    loadFeaturedMoments();
    return;
  }

  featuredLoadObserver = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          featuredLoadObserver.unobserve(
            entry.target
          );

          featuredLoadObserver.disconnect();

          loadFeaturedMoments();
        }
      });
    },
    {
      rootMargin: "250px 0px",
      threshold: 0
    }
  );

  featuredLoadObserver.observe(section);
}

/* =========================================
   INITIALISE FEATURED MOMENTS
========================================= */

/* Observe the heading and other existing elements. */

observeFeaturedCards();

console.log(
  "PREPSA Featured Moments script loaded successfully."
);

/* Start loading photos near the visitor's screen. */

startFeaturedLoadingWhenVisible();
