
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

function displayMessage(text, className) {
  if (!gallery) return;

  gallery.replaceChildren();

  const paragraph = document.createElement("p");
  paragraph.className = className;
  paragraph.textContent = text;

  gallery.appendChild(paragraph);
}

function getTimestamp(media) {
  if (!media.createdAt) return 0;

  if (typeof media.createdAt.toMillis === "function") {
    return media.createdAt.toMillis();
  }

  return 0;
}

function createMediaCard(media) {
  if (!media.secureUrl) return null;

  const card = document.createElement("article");
  card.className = "prepsa-media-card";

  const isVideo = media.resourceType === "video";

  const mediaElement = document.createElement(
    isVideo ? "video" : "img"
  );

  mediaElement.src = media.secureUrl;
  mediaElement.className = "prepsa-media-item";

  if (isVideo) {
    mediaElement.controls = true;
    mediaElement.preload = "metadata";
    mediaElement.playsInline = true;
  } else {
    mediaElement.alt =
      media.alt || media.title || "PREPSA school activity";

    mediaElement.loading = "lazy";
    mediaElement.decoding = "async";
  }

  const caption = document.createElement("div");
  caption.className = "prepsa-media-caption";

  const heading = document.createElement("h3");
  heading.textContent = media.title || "PREPSA School Moments";

  const category = document.createElement("p");
  category.textContent = (
    media.category || "school-life"
  ).replace(/-/g, " ").toUpperCase();

  caption.append(heading, category);
  card.append(mediaElement, caption);

  return card;
}

async function loadPublishedMedia() {
  if (!gallery) {
    console.error("PREPSA gallery container not found.");
    return;
  }

  displayMessage("Loading school media...", "media-loading");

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

    mediaItems.sort(
      (a, b) => getTimestamp(b) - getTimestamp(a)
    );

    const fragment = document.createDocumentFragment();

    mediaItems.forEach((media) => {
      const card = createMediaCard(media);

      if (card) {
        fragment.appendChild(card);
      }
    });

    gallery.replaceChildren(fragment);

    if (!gallery.children.length) {
      displayMessage(
        "No published media is available.",
        "media-empty"
      );
    }

    console.log(
      "PREPSA gallery loaded:",
      gallery.children.length
    );

  } catch (error) {
    console.error("PREPSA GALLERY ERROR:", error);

    displayMessage(
      "Gallery error: " + error.message,
      "media-error"
    );
  }
}

loadPublishedMedia();
