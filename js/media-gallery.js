
import { db } from "./firebase.js";

import {
  collection,
  query,
  where,
  limit,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* =========================================
   PREPSA PUBLIC MEDIA GALLERY
========================================= */

const gallery = document.getElementById(
  "prepsa-media-gallery"
);

const MEDIA_LIMIT = 30;

/* =========================================
   DISPLAY MESSAGE
========================================= */

function displayMessage(text, className) {
  gallery.replaceChildren();

  const paragraph = document.createElement("p");
  paragraph.className = className;
  paragraph.textContent = text;

  gallery.appendChild(paragraph);
}

/* =========================================
   MEDIA DATE SORTING
========================================= */

function getTimestamp(media) {
  if (!media.createdAt) return 0;

  if (typeof media.createdAt.toMillis === "function") {
    return media.createdAt.toMillis();
  }

  return 0;
}

/* =========================================
   CREATE MEDIA CARD
========================================= */

function createMediaCard(media) {
  if (!media.secureUrl) return null;

  const card = document.createElement("article");
  card.className = "prepsa-media-card";

  const mediaElement = document.createElement(
    media.resourceType === "video" ? "video" : "img"
  );

  mediaElement.src = media.secureUrl;
  mediaElement.className = "prepsa-media-item";

  if (media.resourceType === "video") {
    mediaElement.controls = true;
    mediaElement.preload = "metadata";
    mediaElement.playsInline = true;
  } else {
    mediaElement.alt =
      media.alt ||
      media.title ||
      "PREPSA school activity";

    mediaElement.loading = "lazy";
    mediaElement.decoding = "async";
  }

  const caption = document.createElement("div");
  caption.className = "prepsa-media-caption";

  const heading = document.createElement("h3");
  heading.textContent =
    media.title || "PREPSA School Moments";

  const category = document.createElement("p");

  category.textContent = (
    media.category || "school-life"
  )
    .replaceAll("-", " ")
    .toUpperCase();

  caption.append(heading, category);
  card.append(mediaElement, caption);

  return card;
}

/* =========================================
   LOAD PUBLISHED MEDIA
========================================= */

async function loadPublishedMedia() {
  if (!gallery) {
    console.error(
      "PREPSA: Gallery container not found."
    );
    return;
  }

  displayMessage(
    "Loading school media...",
    "media-loading"
  );

  try {
    const mediaQuery = query(
      collection(db, "media"),
      where("status", "==", "published"),
      limit(MEDIA_LIMIT)
    );

    const snapshot = await getDocs(mediaQuery);

    if (snapshot.empty) {
      displayMessage(
        "No media has been published yet. Please check back soon.",
        "media-empty"
      );
      return;
    }

    const mediaItems = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));

    // Sort newest first without requiring
    // a Firestore composite index.
    mediaItems.sort(
      (a, b) => getTimestamp(b) - getTimestamp(a)
    );

    gallery.replaceChildren();

    mediaItems.forEach((media) => {
      const card = createMediaCard(media);

      if (card) {
        gallery.appendChild(card);
      }
    });

    if (!gallery.children.length) {
      displayMessage(
        "No published media is available.",
        "media-empty"
      );
    }

    console.log(
      "PREPSA gallery loaded:",
      gallery.children.length,
      "media items."
    );

  } catch (error) {
    console.error(
      "PREPSA GALLERY FIRESTORE ERROR:",
      error
    );

    displayMessage(
      "Gallery error: " +
      (error.message || "Unable to retrieve published media."),
      "media-error"
    );
  }
}

/* =========================================
   INITIALIZE
========================================= */

if (gallery) {
  loadPublishedMedia();
} else {
  console.error(
    "PREPSA: Missing #prepsa-media-gallery element."
  );
}
