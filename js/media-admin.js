
import { auth, db } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  collection,
  doc,
  getDoc,
  addDoc,
  getDocs,
  query,
  orderBy,
  limit,
  updateDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const WORKER_URL =
  "https://prepsa-media-api.kunbipeter.workers.dev";

const CLOUDINARY_UPLOAD_URL =
  "https://api.cloudinary.com/v1_1/vzrmk3lg/auto/upload";

const loginPanel = document.getElementById("loginPanel");
const adminPanel = document.getElementById("adminPanel");
const libraryPanel = document.getElementById("libraryPanel");

const loginForm = document.getElementById("loginForm");
const uploadForm = document.getElementById("uploadForm");

const uploadButton = document.getElementById("uploadButton");
const logoutButton = document.getElementById("logoutButton");

const mediaGrid = document.getElementById("mediaGrid");
const message = document.getElementById("message");

function showMessage(text, type = "info") {
  if (!message) return;

  message.textContent = text;
  message.dataset.type = type;
  message.style.display = "block";
}

function showLogin() {
  if (loginPanel) loginPanel.style.display = "block";
  if (adminPanel) adminPanel.style.display = "none";
  if (libraryPanel) libraryPanel.style.display = "none";
}

function showAdmin() {
  if (loginPanel) loginPanel.style.display = "none";
  if (adminPanel) adminPanel.style.display = "block";
  if (libraryPanel) libraryPanel.style.display = "block";
}

async function verifyAdmin(user) {
  const adminRef = doc(db, "admins", user.uid);
  const adminSnapshot = await getDoc(adminRef);

  if (!adminSnapshot.exists()) {
  console.error("ADMIN DOCUMENT NOT FOUND:", user.uid);
  return false;
  }

  const admin = adminSnapshot.data();

  return admin.role === "admin" && admin.active === true;
}

// Send authenticated requests to Cloudflare Worker.
async function workerRequest(endpoint, payload) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please sign in again.");
  }

  const idToken = await user.getIdToken();

  const response = await fetch(
    `${WORKER_URL}/${endpoint}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${idToken}`
      },
      body: JSON.stringify(payload)
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Backend request failed.");
  }

  return result;
}

// Administrator login.
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = loginForm.querySelector(
      'input[type="email"]'
    )?.value.trim();

    const password = loginForm.querySelector(
      'input[type="password"]'
    )?.value;

    try {
      await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

    } catch (error) {
      alert("Login failed: " + error.message);
    }
  });
}

// Authentication and administrator verification.
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    showLogin();
    return;
  }

  try {
    const allowed = await verifyAdmin(user);

    if (!allowed) {
      await signOut(auth);
      showLogin();
      alert("Access denied. This account is not an active administrator.");
      return;
    }

    showAdmin();
    showMessage("Administrator access verified.", "success");

    await loadMediaLibrary();

  } catch (error) {
    console.error(error);
    showLogin();
    alert("Unable to verify administrator access. Please try again.");
  }
});

// Administrator logout.
if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    await signOut(auth);
    showLogin();
  });
}

// Upload school media.
if (uploadForm) {
  uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = document.getElementById("mediaTitle")?.value.trim();
    const alt = document.getElementById("mediaAlt")?.value.trim();
    const category = document.getElementById("category")?.value;
    const file = document.getElementById("mediaFile")?.files?.[0];

    if (!file || !title || !category) {
      showMessage("Please complete all required fields.", "error");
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
      showMessage("Unsupported file type.", "error");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      showMessage("File size must not exceed 20MB.", "error");
      return;
    }

    uploadButton.disabled = true;
    uploadButton.textContent = "Preparing upload...";

    try {
      // Request a signed upload from our Worker.
      const signatureData = await workerRequest(
        "createMediaUploadSignature",
        { category }
      );

      const formData = new FormData();

      formData.append("file", file);
      formData.append("api_key", signatureData.apiKey);
      formData.append("timestamp", signatureData.timestamp);
      formData.append("folder", signatureData.folder);
      formData.append("signature", signatureData.signature);

      uploadButton.textContent = "Uploading media...";

      const cloudinaryResponse = await fetch(
        CLOUDINARY_UPLOAD_URL,
        {
          method: "POST",
          body: formData
        }
      );

      const cloudinaryData = await cloudinaryResponse.json();

      if (!cloudinaryResponse.ok || !cloudinaryData.secure_url) {
        throw new Error(
          cloudinaryData.error?.message || "Cloudinary upload failed."
        );
      }

      uploadButton.textContent = "Saving media record...";

      // Save metadata as a draft in Firestore.
      await addDoc(collection(db, "media"), {
        title,
        alt: alt || title,
        category,
        secureUrl: cloudinaryData.secure_url,
        publicId: cloudinaryData.public_id,
        resourceType: cloudinaryData.resource_type,
        format: cloudinaryData.format || "",
        bytes: cloudinaryData.bytes || file.size,
        status: "draft",
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });

      uploadForm.reset();

      showMessage(
        "Upload successful! Media saved as a draft.",
        "success"
      );

      await loadMediaLibrary();

    } catch (error) {
      console.error("Upload error:", error);

      showMessage(
        error.message || "Upload failed. Please try again.",
        "error"
      );

    } finally {
      uploadButton.disabled = false;
      uploadButton.textContent = "Upload Media";
    }
  });
}

// Load administrator media library.
async function loadMediaLibrary() {
  if (!mediaGrid) return;

  mediaGrid.replaceChildren();

  try {
    const mediaQuery = query(
      collection(db, "media"),
      orderBy("createdAt", "desc"),
      limit(50)
    );

    const snapshot = await getDocs(mediaQuery);

    if (snapshot.empty) {
      mediaGrid.textContent = "No media uploaded yet.";
      return;
    }

    snapshot.forEach((mediaSnapshot) => {
      const media = mediaSnapshot.data();
      const mediaId = mediaSnapshot.id;

      const card = document.createElement("article");
      card.className = "media-card";

      let preview;

      if (media.resourceType === "video") {
        preview = document.createElement("video");
        preview.controls = true;
        preview.preload = "metadata";
      } else {
        preview = document.createElement("img");
        preview.alt = media.alt || media.title || "School media";
        preview.loading = "lazy";
      }

      preview.src = media.secureUrl || "";
      preview.className = "media-preview";

      const heading = document.createElement("h3");
      heading.textContent = media.title || "Untitled media";

      const status = document.createElement("p");
      status.textContent = `Status: ${media.status || "draft"}`;

      const publishButton = document.createElement("button");
      publishButton.type = "button";
      publishButton.textContent =
        media.status === "published" ? "Unpublish" : "Publish";

      publishButton.addEventListener("click", async () => {
        try {
          const nextStatus =
            media.status === "published" ? "draft" : "published";

          await updateDoc(
            doc(db, "media", mediaId),
            { status: nextStatus }
          );

          showMessage(
            `Media ${nextStatus} successfully.`,
            "success"
          );

          await loadMediaLibrary();

        } catch (error) {
          showMessage(error.message, "error");
        }
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", async () => {
        if (!confirm("Are you sure you want to delete this media?")) {
          return;
        }

        deleteButton.disabled = true;

        try {
          await workerRequest("deleteMediaAsset", {
            mediaId
          });

          showMessage("Media deleted successfully.", "success");

          await loadMediaLibrary();

        } catch (error) {
          deleteButton.disabled = false;
          showMessage(error.message, "error");
        }
      });

      card.append(
        preview,
        heading,
        status,
        publishButton,
        deleteButton
      );

      mediaGrid.appendChild(card);
    });

  } catch (error) {
    console.error("Media library error:", error);

    showMessage(
      "Unable to load the media library: " + error.message,
      "error"
    );
  }
}
