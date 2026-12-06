
import { db } from "./firebase.js";

import {
  collection,
  getDocs,
  query,
  where,
  limit
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* =========================================
   PREPSA DYNAMIC SCHOOL LOGO
   Fast loading + browser cache + Firebase
========================================= */

const LOGO_CATEGORY = "school-logo";
const MEDIA_COLLECTION = "media";
const MAX_MEDIA_RECORDS = 100;
const LOGO_CACHE_KEY = "prepsa-school-logo-url";

const logoImages = document.querySelectorAll(
  "[data-prepsa-logo]"
);

const logoFallbacks = document.querySelectorAll(
  "[data-prepsa-logo-fallback]"
);

const favicon = document.getElementById("prepsa-favicon");

/* =========================================
   BROWSER CACHE
========================================= */

function getCachedLogo() {
  try {
    return localStorage.getItem(LOGO_CACHE_KEY);
  } catch (error) {
    return null;
  }
}

function cacheLogo(url) {
  try {
    localStorage.setItem(LOGO_CACHE_KEY, url);
  } catch (error) {
    console.warn("PREPSA logo cache unavailable.");
  }
}

function clearLogoCache() {
  try {
    localStorage.removeItem(LOGO_CACHE_KEY);
  } catch (error) {
    console.warn("PREPSA logo cache could not be cleared.");
  }
}

/* =========================================
   FALLBACK DISPLAY
========================================= */

function showFallback(image) {
  image.classList.add("hidden");
  image.style.opacity = "0";

  const fallback = image.parentElement?.querySelector(
    "[data-prepsa-logo-fallback]"
  );

  fallback?.classList.remove("hidden");
}

function showAllFallbacks() {
  logoImages.forEach(showFallback);
}

/* =========================================
   DISPLAY LOGO
========================================= */

function displayLogo(url) {
  if (
    !url ||
    typeof url !== "string" ||
    !url.startsWith("https://")
  ) {
    showAllFallbacks();
    return;
  }

  if (favicon) {
    favicon.href = url;
  }

  logoImages.forEach((image) => {

    /* Avoid reloading an image already using this URL. */
    if (image.src === url && image.complete && image.naturalWidth > 0) {
      image.classList.remove("hidden");
      image.style.opacity = "1";

      const fallback = image.parentElement?.querySelector(
        "[data-prepsa-logo-fallback]"
      );

      fallback?.classList.add("hidden");
      return;
    }

    image.style.transition = "opacity 0.35s ease";
    image.style.opacity = "0";

    image.onload = () => {
      image.classList.remove("hidden");

      requestAnimationFrame(() => {
        image.style.opacity = "1";
      });

      const fallback = image.parentElement?.querySelector(
        "[data-prepsa-logo-fallback]"
      );

      fallback?.classList.add("hidden");
    };

    image.onerror = () => {
      showFallback(image);
    };

    image.src = url;
  });
}

/* =========================================
   LOAD CACHED LOGO IMMEDIATELY
========================================= */

const cachedLogo = getCachedLogo();

if (cachedLogo) {
  displayLogo(cachedLogo);
} else {
  showAllFallbacks();
}

/* =========================================
   FETCH LATEST PUBLISHED LOGO
========================================= */

async function loadSchoolLogo() {

  try {

    const mediaQuery = query(
      collection(db, MEDIA_COLLECTION),
      where("status", "==", "published"),
      limit(MAX_MEDIA_RECORDS)
    );

    const snapshot = await getDocs(mediaQuery);

    const logoRecords = snapshot.docs
      .map((document) => document.data())
      .filter((media) => {
        return (
          media.category === LOGO_CATEGORY &&
          media.resourceType === "image" &&
          typeof media.secureUrl === "string" &&
          media.secureUrl.startsWith("https://")
        );
      });

    if (logoRecords.length === 0) {
      clearLogoCache();
      showAllFallbacks();

      if (favicon) {
        favicon.removeAttribute("href");
      }

      return;
    }

    logoRecords.sort((a, b) => {
      const dateA = a.createdAt?.toMillis?.() || 0;
      const dateB = b.createdAt?.toMillis?.() || 0;

      return dateB - dateA;
    });

    const latestLogo = logoRecords[0].secureUrl;

    /* Save the latest logo for the next visit. */
    cacheLogo(latestLogo);

    /* Update only when the logo has changed. */
    if (latestLogo !== cachedLogo) {
      displayLogo(latestLogo);
    }

  } catch (error) {

    console.error(
      "PREPSA logo could not be refreshed:",
      error
    );

    /* Keep the cached logo if Firebase is temporarily unavailable. */
  }
}

loadSchoolLogo();
