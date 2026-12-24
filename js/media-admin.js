
import { auth, db } from "./firebase.js";
import { seedLeadership } from "./seed-leadership.js";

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

/* =========================================
   CONFIGURATION
========================================= */

const WORKER_URL =
  "https://prepsa-media-api.kunbipeter.workers.dev";

const CLOUDINARY_UPLOAD_URL =
  "https://api.cloudinary.com/v1_1/vzrmk3lg/auto/upload";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm"
];

/* =========================================
   HTML ELEMENTS
========================================= */

const loginPanel = document.getElementById("loginPanel");
const adminPanel = document.getElementById("adminPanel");
const libraryPanel = document.getElementById("libraryPanel");

const leadershipPanel =
  document.getElementById("leadershipPanel");

const seedLeadershipButton =
  document.getElementById("seedLeadershipButton");

const leadershipMessage =
  document.getElementById("leadershipMessage");

const loginForm = document.getElementById("loginForm");
const uploadForm = document.getElementById("uploadForm");

const uploadButton = document.getElementById("uploadButton");
const logoutButton = document.getElementById("logoutButton");

const mediaGrid = document.getElementById("mediaGrid");
const message = document.getElementById("message");

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const mediaTitle = document.getElementById("mediaTitle");
const mediaAlt = document.getElementById("mediaAlt");
const categoryInput = document.getElementById("category");
const mediaFile = document.getElementById("mediaFile");

/* =========================================
   INITIAL HTML VALIDATION
========================================= */

const requiredElements = {
  loginPanel,
  adminPanel,
  libraryPanel,
  loginForm,
  uploadForm,
  uploadButton,
  logoutButton,
  mediaGrid,
  message,
  emailInput,
  passwordInput,
  mediaTitle,
  mediaAlt,
  categoryInput,
  mediaFile
};

const missingElements = Object.entries(requiredElements)
  .filter(([, element]) => !element)
  .map(([name]) => name);

if (missingElements.length > 0) {
  console.error(
    "PREPSA: Missing HTML elements:",
    missingElements
  );
}

/* =========================================
   USER INTERFACE
========================================= */

function showLogin() {
  loginPanel.hidden = false;
  adminPanel.hidden = true;
  libraryPanel.hidden = true;

  if (leadershipPanel) {
    leadershipPanel.hidden = true;
  }

  if (leadershipMessage) {
    leadershipMessage.textContent = "";
  }
}

function showAdmin() {
  loginPanel.hidden = true;
  adminPanel.hidden = false;
  libraryPanel.hidden = false;

  if (leadershipPanel) {
    leadershipPanel.hidden = false;
  }
}

function showMessage(text, type = "info") {
  if (!message) return;

  message.textContent = text;
  message.dataset.type = type;
  message.style.display = "block";
}

function clearMessage() {
  if (!message) return;

  message.textContent = "";
  message.style.display = "none";
}

/* =========================================
   ADMINISTRATOR VERIFICATION
========================================= */

async function verifyAdmin(user) {
  if (!user) return false;

  const adminRef = doc(db, "admins", user.uid);
  const adminSnapshot = await getDoc(adminRef);

  if (!adminSnapshot.exists()) {
    console.error("ADMIN DOCUMENT NOT FOUND:", user.uid);
    return false;
  }

  const admin = adminSnapshot.data();

  return (
    admin.role === "admin" &&
    admin.active === true
  );
}

/* =========================================
   CLOUDFLARE WORKER REQUEST
========================================= */

async function workerRequest(endpoint, payload = {}) {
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
    throw new Error(
      result.error || "Backend request failed."
    );
  }

  return result;
}

/* =========================================
   ADMINISTRATOR LOGIN
========================================= */

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  clearMessage();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    alert("Please enter your email and password.");
    return;
  }

  const submitButton = loginForm.querySelector(
    'button[type="submit"]'
  );

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Signing in...";
  }

  try {
    await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

  } catch (error) {
    console.error("LOGIN ERROR:", error);

    alert(
      "Login failed: " +
      error.message
    );

  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Sign In";
    }
  }
});

/* =========================================
   AUTHENTICATION STATE
========================================= */

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    showLogin();
    return;
  }

  try {
    showMessage(
      "Verifying administrator account...",
      "info"
    );

    const allowed = await verifyAdmin(user);

    if (!allowed) {
      await signOut(auth);
      showLogin();

      alert(
        "Access denied. This account is not an active administrator."
      );

      return;
    }

    showAdmin();

    showMessage(
      "Administrator access verified.",
      "success"
    );

    try {
      await loadMediaLibrary();
    } catch (libraryError) {
      console.error(
        "MEDIA LIBRARY ERROR:",
        libraryError
      );

      showMessage(
        "Administrator verified, but the media library could not load: " +
        libraryError.message,
        "error"
      );
    }

  } catch (error) {
    console.error(
      "ADMIN VERIFICATION ERROR:",
      error
    );

    showLogin();

    alert(
      "Unable to verify administrator access: " +
      error.message
    );
  }
});

/* =========================================
   ADMINISTRATOR LOGOUT
========================================= */

logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
    showLogin();
    clearMessage();

  } catch (error) {
    console.error("LOGOUT ERROR:", error);

    showMessage(
      "Unable to sign out: " + error.message,
      "error"
    );
  }
});

/* =========================================
   MEDIA UPLOAD
========================================= */

uploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  clearMessage();

  const title = mediaTitle.value.trim();
  const alt = mediaAlt.value.trim();
  const category = categoryInput.value;
  const file = mediaFile.files?.[0];

  if (!title || !alt || !category || !file) {
    showMessage(
      "Please complete all required fields.",
      "error"
    );
    return;
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    showMessage(
      "Unsupported file type. Select a JPEG, PNG, WebP, MP4 or WebM file.",
      "error"
    );
    return;
  }

  if (file.size > MAX_FILE_SIZE) {
    showMessage(
      "File size must not exceed 20MB.",
      "error"
    );
    return;
  }

  uploadButton.disabled = true;

  try {
    uploadButton.textContent = "Preparing upload...";

    const signatureData = await workerRequest(
      "createMediaUploadSignature",
      { category }
    );

    if (
      !signatureData.apiKey ||
      !signatureData.timestamp ||
      !signatureData.folder ||
      !signatureData.signature
    ) {
      throw new Error(
        "The upload server returned incomplete signature information."
      );
    }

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

    if (
      !cloudinaryResponse.ok ||
      !cloudinaryData.secure_url
    ) {
      throw new Error(
        cloudinaryData.error?.message ||
        "Cloudinary upload failed."
      );
    }

    uploadButton.textContent = "Saving media record...";

    await addDoc(
      collection(db, "media"),
      {
        title,
        alt,
        category,

        secureUrl: cloudinaryData.secure_url,
        publicId: cloudinaryData.public_id,
        resourceType: cloudinaryData.resource_type,
        format: cloudinaryData.format || "",
        bytes: cloudinaryData.bytes || file.size,

        status: "draft",

        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp()
      }
    );

    uploadForm.reset();

    showMessage(
      "Upload successful! Your media has been saved as a draft.",
      "success"
    );

    await loadMediaLibrary();

  } catch (error) {
    console.error("UPLOAD ERROR:", error);

    showMessage(
      error.message || "Upload failed.",
      "error"
    );

  } finally {
    uploadButton.disabled = false;
    uploadButton.textContent = "Upload Media";
  }
});

/* =========================================
   LOAD MEDIA LIBRARY
========================================= */

async function loadMediaLibrary() {
  if (!mediaGrid) return;

  mediaGrid.replaceChildren();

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

    const content = document.createElement("div");
    content.className = "media-content";

    const heading = document.createElement("h3");
    heading.textContent = media.title || "Untitled media";

    const category = document.createElement("p");
    category.textContent =
      "Category: " + (media.category || "Uncategorised");

    const status = document.createElement("p");
    status.className = "status";
    status.textContent =
      "Status: " + (media.status || "draft");

    /* PUBLISH / UNPUBLISH */

    const publishButton = document.createElement("button");
    publishButton.type = "button";

    publishButton.textContent =
      media.status === "published"
        ? "Unpublish"
        : "Publish";

    publishButton.addEventListener("click", async () => {
      publishButton.disabled = true;

      try {
        const nextStatus =
          media.status === "published"
            ? "draft"
            : "published";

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
        console.error("PUBLISH ERROR:", error);

        showMessage(
          error.message,
          "error"
        );

        publishButton.disabled = false;
      }
    });

    /* DELETE MEDIA */

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.className = "danger";

    deleteButton.addEventListener("click", async () => {
      const confirmed = confirm(
        "Are you sure you want to permanently delete this media?"
      );

      if (!confirmed) return;

      deleteButton.disabled = true;

      try {
        await workerRequest(
          "deleteMediaAsset",
          { mediaId }
        );

        showMessage(
          "Media deleted successfully.",
          "success"
        );

        await loadMediaLibrary();

      } catch (error) {
        console.error("DELETE ERROR:", error);

        showMessage(
          error.message,
          "error"
        );

        deleteButton.disabled = false;
      }
    });

    content.append(
      heading,
      category,
      status,
      publishButton,
      deleteButton
    );

    card.append(preview, content);

    mediaGrid.appendChild(card);
  });
}
/* =========================================
   LEADERSHIP PROFILE POPULATION
========================================= */

if (seedLeadershipButton && leadershipMessage) {
  seedLeadershipButton.addEventListener(
    "click",
    async () => {
      if (!auth.currentUser) {
        leadershipMessage.textContent =
          "Please sign in again.";
        return;
      }

      seedLeadershipButton.disabled = true;
      seedLeadershipButton.textContent =
        "Populating profiles...";

      leadershipMessage.textContent =
        "Creating missing leadership profiles...";

      try {
        const result = await seedLeadership();

        leadershipMessage.textContent =
          `Completed successfully. ` +
          `${result.created} profile(s) created. ` +
          `${result.skipped} existing profile(s) skipped.`;

      } catch (error) {
        console.error("LEADERSHIP SEED ERROR:", error);

        leadershipMessage.textContent =
          "Unable to populate leadership profiles: " +
          error.message;

      } finally {
        seedLeadershipButton.disabled = false;

        seedLeadershipButton.textContent =
          "Populate Leadership Profiles";
      }
    }
  );
}

/* =========================================
   LEADERSHIP PROFILE EDITOR
========================================= */

const leadershipSelect =
  document.getElementById("leadershipSelect");

const leadershipForm =
  document.getElementById("leadershipForm");

const saveLeadershipButton =
  document.getElementById("saveLeadershipButton");

const leaderPhotoPreview =
  document.getElementById("leaderPhotoPreview");

const leaderFields = {
  name: document.getElementById("leaderName"),
  position: document.getElementById("leaderPosition"),
  qualifications: document.getElementById("leaderQualifications"),
  bio: document.getElementById("leaderBio"),
  pitch: document.getElementById("leaderPitch"),
  photoUrl: document.getElementById("leaderPhoto"),
  facebook: document.getElementById("leaderFacebook"),
  instagram: document.getElementById("leaderInstagram"),
  linkedin: document.getElementById("leaderLinkedin"),
  x: document.getElementById("leaderX"),
  order: document.getElementById("leaderOrder"),
  published: document.getElementById("leaderPublished")
};

let selectedLeadershipId = "";
let leadershipLoadVersion = 0;

/* ================= PHOTO PREVIEW ================= */

function previewLeadershipPhoto(url) {
  if (!leaderPhotoPreview) return;

  leaderPhotoPreview.hidden = true;
  leaderPhotoPreview.removeAttribute("src");

  if (!url) return;

  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:") return;

    leaderPhotoPreview.src = parsed.href;
    leaderPhotoPreview.hidden = false;

  } catch {
    leaderPhotoPreview.hidden = true;
  }
}

if (leaderPhotoPreview) {
  leaderPhotoPreview.addEventListener("error", () => {
    leaderPhotoPreview.hidden = true;
  });
}

leaderFields.photoUrl?.addEventListener("input", () => {
  previewLeadershipPhoto(
    leaderFields.photoUrl.value.trim()
  );
});

/* ================= LOAD PROFILE ================= */

async function loadLeadershipProfile(id) {
  const currentVersion = ++leadershipLoadVersion;

  selectedLeadershipId = "";
  leadershipForm.hidden = true;
  leadershipForm.reset();

  previewLeadershipPhoto("");

  leadershipMessage.textContent = "";

  if (!id) return;

  leadershipMessage.textContent = "Loading profile...";

  try {
    const snapshot = await getDoc(
      doc(db, "leadership", id)
    );

    if (currentVersion !== leadershipLoadVersion) return;

    if (!snapshot.exists()) {
      throw new Error("Leadership profile not found.");
    }

    const profile = snapshot.data();
    const socials = profile.socials || {};

    leaderFields.name.value = profile.name || "";
    leaderFields.position.value = profile.position || "";
    leaderFields.qualifications.value =
      profile.qualifications || "";

    leaderFields.bio.value = profile.bio || "";
    leaderFields.pitch.value = profile.pitch || "";
    leaderFields.photoUrl.value = profile.photoUrl || "";

    leaderFields.facebook.value = socials.facebook || "";
    leaderFields.instagram.value = socials.instagram || "";
    leaderFields.linkedin.value = socials.linkedin || "";
    leaderFields.x.value = socials.x || "";

    leaderFields.order.value = profile.order ?? 1;
    leaderFields.published.checked =
      profile.published === true;

    previewLeadershipPhoto(profile.photoUrl || "");

    selectedLeadershipId = id;
    leadershipForm.hidden = false;

    leadershipMessage.textContent =
      "Profile loaded successfully.";

  } catch (error) {
    if (currentVersion !== leadershipLoadVersion) return;

    console.error("LEADERSHIP LOAD ERROR:", error);

    leadershipMessage.textContent =
      "Unable to load profile: " + error.message;
  }
}

leadershipSelect?.addEventListener("change", () => {
  loadLeadershipProfile(leadershipSelect.value);
});

/* ================= SAVE PROFILE ================= */

leadershipForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const id = selectedLeadershipId;

  if (!id || !auth.currentUser) {
    leadershipMessage.textContent =
      "Please select a profile and sign in.";
    return;
  }

  const profileData = {
    name: leaderFields.name.value.trim(),

    position: leaderFields.position.value.trim(),

    qualifications:
      leaderFields.qualifications.value.trim(),

    bio: leaderFields.bio.value.trim(),

    pitch: leaderFields.pitch.value.trim(),

    photoUrl: leaderFields.photoUrl.value.trim(),

    socials: {
      facebook: leaderFields.facebook.value.trim(),
      instagram: leaderFields.instagram.value.trim(),
      linkedin: leaderFields.linkedin.value.trim(),
      x: leaderFields.x.value.trim()
    },

    order: Number(leaderFields.order.value),

    published: leaderFields.published.checked,

    updatedAt: serverTimestamp()
  };

  if (!profileData.name || !profileData.position) {
    leadershipMessage.textContent =
      "Enter the full name and position.";
    return;
  }

  saveLeadershipButton.disabled = true;
  leadershipSelect.disabled = true;

  saveLeadershipButton.textContent = "Saving profile...";
  leadershipMessage.textContent = "Saving changes...";

  try {
    await updateDoc(
      doc(db, "leadership", id),
      profileData
    );

    leadershipMessage.textContent =
      "Leadership profile saved successfully.";

  } catch (error) {
    console.error("LEADERSHIP SAVE ERROR:", error);

    leadershipMessage.textContent =
      "Unable to save profile: " + error.message;

  } finally {
    saveLeadershipButton.disabled = false;
    leadershipSelect.disabled = false;

    saveLeadershipButton.textContent =
      "Save Leadership Profile";
  }
});

console.log("PREPSA Media Manager initialized successfully.");
