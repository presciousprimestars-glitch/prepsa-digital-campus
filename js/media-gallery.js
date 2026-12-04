
import { db } from "./firebase.js";

import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const gallery = document.getElementById("prepsa-media-gallery");

if (gallery) {
  loadPublishedMedia();
}

async function loadPublishedMedia() {
  gallery.innerHTML = `
    <p class="media-loading">Loading school media...</p>
  `;

  try {
    const mediaQuery = query(
      collection(db, "media"),
      where("status", "==", "published"),
      orderBy("createdAt", "desc"),
      limit(30)
    );

    const snapshot = await getDocs(mediaQuery);

    if (snapshot.empty) {
      gallery.innerHTML = `
        <p class="media-empty">
          No media has been published yet. Please check back soon.
        </p>
      `;
      return;
    }

    gallery.replaceChildren();

    snapshot.forEach((mediaDoc) => {
      const media = mediaDoc.data();

      if (!media.secureUrl || !media.resourceType) return;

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
        mediaElement.alt = media.alt || media.title || "PREPSA school activity";
        mediaElement.loading = "lazy";
      }

      const caption = document.createElement("div");
      caption.className = "prepsa-media-caption";

      const heading = document.createElement("h3");
      heading.textContent = media.title || "PREPSA School Moments";

      const category = document.createElement("p");
      category.textContent = (media.category || "school-life")
        .replaceAll("-", " ")
        .toUpperCase();

      caption.append(heading, category);
      card.append(mediaElement, caption);
      gallery.appendChild(card);
    });

    if (!gallery.children.length) {
      gallery.textContent = "No published media is available.";
    }

  } catch (error) {
    console.error("PREPSA gallery error:", error);

    gallery.innerHTML = `
      <p class="media-error">
        The gallery could not load at the moment. Please try again later.
      </p>
    `;
  }
}
