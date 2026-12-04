
import { auth, db, functions } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  orderBy,
  limit,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import {
  httpsCallable
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";

const loginPanel = document.getElementById("loginPanel");
const adminPanel = document.getElementById("adminPanel");
const libraryPanel = document.getElementById("libraryPanel");

const loginForm = document.getElementById("loginForm");
const uploadForm = document.getElementById("uploadForm");

const message = document.getElementById("message");
const mediaGrid = document.getElementById("mediaGrid");
const uploadButton = document.getElementById("uploadButton");

const signUpload = httpsCallable(
  functions,
  "createMediaUploadSignature"
);

const deleteAsset = httpsCallable(
  functions,
  "deleteMediaAsset"
);

const ALLOWED_CATEGORIES = [
  "gallery",
  "events",
  "academics",
  "school-life",
  "news"
];

let currentAdmin = null;

function showMessage(text) {
  message.textContent = text;
}

// ADMINISTRATOR LOGIN
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    showMessage("Signing in...");

    await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

  } catch (error) {
    showMessage("Login failed: " + error.message);
  }
});

// ADMINISTRATOR LOGOUT
document.getElementById("logoutButton")
  .addEventListener("click", async () => {
    try {
      await signOut(auth);
    } catch (error) {
      showMessage(error.message);
    }
  });

// VERIFY ADMINISTRATOR ACCESS
onAuthStateChanged(auth, async (user) => {
  currentAdmin = null;

  loginPanel.hidden = true;
  adminPanel.hidden = true;
  libraryPanel.hidden = true;

  if (!user) {
    loginPanel.hidden = false;
    return;
  }

  try {
    showMessage("Verifying administrator access...");

    const adminRef = doc(
      db,
      "admins",
      user.uid
    );

    const adminSnap = await getDoc(adminRef);

    if (
      !adminSnap.exists() ||
      adminSnap.data().role !== "admin" ||
      adminSnap.data().active !== true
    ) {
      showMessage(
        "Access denied. This account is not an authorised administrator."
      );

      await signOut(auth);
      return;
    }

    currentAdmin = user;

    adminPanel.hidden = false;
    libraryPanel.hidden = false;

    showMessage("Welcome to PREPSA Media Manager.");

    await loadMedia();

  } catch (error) {
    showMessage(
      "Unable to verify administrator: " + error.message
    );
  }
});

// UPLOAD MEDIA
uploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentAdmin) {
    showMessage("Administrator access required.");
    return;
  }

  const file = document.getElementById("mediaFile").files[0];

  const title = document
    .getElementById("mediaTitle")
    .value.trim();

  const alt = document
    .getElementById("mediaAlt")
    .value.trim();

  const category = document
    .getElementById("category")
    .value;

  if (!file || !title || !alt) {
    showMessage("Please complete all required fields.");
    return;
  }

  if (!ALLOWED_CATEGORIES.includes(category)) {
    showMessage("Invalid media category.");
    return;
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/webm"
  ];

  if (!allowedTypes.includes(file.type)) {
    showMessage("Unsupported file type.");
    return;
  }

  if (file.size > 20 * 1024 * 1024) {
    showMessage("Maximum file size is 20MB.");
    return;
  }

  uploadButton.disabled = true;

  try {
    showMessage("Preparing secure upload...");

    // Request a signed upload from Firebase Functions.
    const signatureResponse = await signUpload({
      category
    });

    const {
      cloudName,
      apiKey,
      timestamp,
      folder,
      signature
    } = signatureResponse.data;

    const formData = new FormData();

    formData.append("file", file);
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("folder", folder);
    formData.append("signature", signature);

    showMessage("Uploading to Cloudinary...");

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
      {
        method: "POST",
        body: formData
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error?.message || "Cloudinary upload failed."
      );
    }

    showMessage("Saving media information...");

    // Save media metadata in Firestore.
    await addDoc(
      collection(db, "media"),
      {
        title,
        alt,
        category,

        secureUrl: result.secure_url,
        publicId: result.public_id,

        resourceType: result.resource_type,
        format: result.format,

        width: result.width || null,
        height: result.height || null,
        bytes: result.bytes || null,
        duration: result.duration || null,

        status: "draft",

        createdBy: currentAdmin.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }
    );

    uploadForm.reset();

    showMessage(
      "Success! Media uploaded and saved as a draft."
    );

    await loadMedia();

  } catch (error) {
    showMessage("Upload error: " + error.message);
  } finally {
    uploadButton.disabled = false;
  }
});

// LOAD MEDIA LIBRARY
async function loadMedia() {
  if (!currentAdmin) return;

  mediaGrid.replaceChildren();

  const mediaQuery = query(
    collection(db, "media"),
    orderBy("createdAt", "desc"),
    limit(50)
  );

  const snapshot = await getDocs(mediaQuery);

  if (snapshot.empty) {
    const empty = document.createElement("p");
    empty.textContent = "No media uploaded yet.";

    mediaGrid.appendChild(empty);
    return;
  }

  snapshot.forEach((mediaDoc) => {
    const media = mediaDoc.data();

    const card = document.createElement("article");
    card.className = "media-card";

    let preview;

    if (media.resourceType === "video") {
      preview = document.createElement("video");
      preview.controls = true;
      preview.preload = "metadata";
    } else {
      preview = document.createElement("img");
      preview.alt = media.alt || media.title || "PREPSA media";
      preview.loading = "lazy";
    }

    preview.src = media.secureUrl;

    const content = document.createElement("div");
    content.className = "media-content";

    const heading = document.createElement("h3");
    heading.textContent = media.title || "Untitled";

    const status = document.createElement("p");
    status.className = "status";
    status.textContent = "Status: " + media.status;

    // PUBLISH / UNPUBLISH
    const publishButton = document.createElement("button");

    publishButton.textContent =
      media.status === "published"
        ? "Unpublish"
        : "Publish";

    publishButton.addEventListener("click", async () => {
      try {
        publishButton.disabled = true;

        await updateDoc(
          doc(db, "media", mediaDoc.id),
          {
            status:
              media.status === "published"
                ? "draft"
                : "published",

            updatedAt: serverTimestamp()
          }
        );

        showMessage("Media status updated.");

        await loadMedia();

      } catch (error) {
        showMessage(error.message);
        publishButton.disabled = false;
      }
    });

    // DELETE MEDIA
    const deleteButton = document.createElement("button");

    deleteButton.className = "danger";
    deleteButton.textContent = "Delete Media";

    deleteButton.addEventListener("click", async () => {
      const confirmed = window.confirm(
        "Are you sure you want to permanently delete this media?"
      );

      if (!confirmed) return;

      try {
        deleteButton.disabled = true;

        await deleteAsset({
          mediaId: mediaDoc.id
        });

        showMessage("Media deleted successfully.");

        await loadMedia();

      } catch (error) {
        showMessage("Deletion failed: " + error.message);
        deleteButton.disabled = false;
      }
    });

    content.append(
      heading,
      status,
      publishButton,
      deleteButton
    );

    card.append(preview, content);

    mediaGrid.appendChild(card);
  });
}
