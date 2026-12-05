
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
   Loads the latest published school logo
   from the Firestore media collection.
========================================= */

const LOGO_CATEGORY = "school-logo";
const MEDIA_COLLECTION = "media";
const MAX_MEDIA_RECORDS = 100;

const logoImages = document.querySelectorAll("[data-prepsa-logo]");
const logoFallbacks = document.querySelectorAll(
  "[data-prepsa-logo-fallback]"
);
const favicon = document.getElementById("prepsa-favicon");

/* Keep the text logo visible until an image loads. */
function showFallback() {
  logoImages.forEach((image) => {
    image.classList.add("hidden");
    image.removeAttribute("src");
  });

  logoFallbacks.forEach((fallback) => {
    fallback.classList.remove("hidden");
  });
}

/* Display the uploaded logo safely. */
function displayLogo(url) {
  if (!url || typeof url !== "string") {
    showFallback();
    return;
  }

  logoImages.forEach((image) => {
    image.onload = () => {
      image.classList.remove("hidden");

      const fallback = image.parentElement?.querySelector(
        "[data-prepsa-logo-fallback]"
      );

      fallback?.classList.add("hidden");
    };

    image.onerror = () => {
      image.classList.add("hidden");

      const fallback = image.parentElement?.querySelector(
        "[data-prepsa-logo-fallback]"
      );

      fallback?.classList.remove("hidden");
    };

    image.src = url;
  });

  if (favicon) {
    favicon.href = url;
  }
}

/* Find the most recently published school logo. */
async function loadSchoolLogo() {
  showFallback();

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
      showFallback();
      return;
    }

    logoRecords.sort((a, b) => {
      const dateA = a.createdAt?.toMillis?.() || 0;
      const dateB = b.createdAt?.toMillis?.() || 0;

      return dateB - dateA;
    });

    displayLogo(logoRecords[0].secureUrl);

  } catch (error) {
    console.error("PREPSA logo could not be loaded:", error);
    showFallback();
  }
}

loadSchoolLogo();
