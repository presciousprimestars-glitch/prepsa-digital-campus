
const { onCall, HttpsError } =
  require("firebase-functions/v2/https");

const { defineSecret } =
  require("firebase-functions/params");

const { initializeApp } =
  require("firebase-admin/app");

const { getFirestore } =
  require("firebase-admin/firestore");

const cloudinary = require("cloudinary").v2;

initializeApp();

const db = getFirestore();

const CLOUDINARY_API_KEY =
  defineSecret("CLOUDINARY_API_KEY");

const CLOUDINARY_API_SECRET =
  defineSecret("CLOUDINARY_API_SECRET");

const CLOUD_NAME = "vzrmk3lg";

const REGION = "africa-south1";

const CATEGORIES = [
  "gallery",
  "events",
  "academics",
  "school-life",
  "news"
];

async function verifyAdmin(uid) {
  const adminSnap = await db
    .collection("admins")
    .doc(uid)
    .get();

  if (
    !adminSnap.exists ||
    adminSnap.data().role !== "admin" ||
    adminSnap.data().active !== true
  ) {
    throw new HttpsError(
      "permission-denied",
      "Administrator access required."
    );
  }
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY.value(),
    api_secret: CLOUDINARY_API_SECRET.value()
  });
}

// Generate secure Cloudinary upload signature.
exports.createMediaUploadSignature = onCall(
  {
    region: REGION,
    secrets: [
      CLOUDINARY_API_KEY,
      CLOUDINARY_API_SECRET
    ],
    maxInstances: 5
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "Please sign in first."
      );
    }

    await verifyAdmin(request.auth.uid);

    const category = request.data.category;

    if (!CATEGORIES.includes(category)) {
      throw new HttpsError(
        "invalid-argument",
        "Invalid media category."
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);

    const folder = `prepsa/${category}`;

    const parameters = {
      folder,
      timestamp
    };

    const signature =
      cloudinary.utils.api_sign_request(
        parameters,
        CLOUDINARY_API_SECRET.value()
      );

    return {
      cloudName: CLOUD_NAME,
      apiKey: CLOUDINARY_API_KEY.value(),
      timestamp,
      folder,
      signature
    };
  }
);

// Delete Cloudinary media securely.
exports.deleteMediaAsset = onCall(
  {
    region: REGION,
    secrets: [
      CLOUDINARY_API_KEY,
      CLOUDINARY_API_SECRET
    ],
    maxInstances: 5
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "Please sign in first."
      );
    }

    await verifyAdmin(request.auth.uid);

    const mediaId = request.data.mediaId;

    if (
      typeof mediaId !== "string" ||
      !/^[a-zA-Z0-9_-]{1,150}$/.test(mediaId)
    ) {
      throw new HttpsError(
        "invalid-argument",
        "Invalid media ID."
      );
    }

    const mediaRef = db.collection("media").doc(mediaId);

    const mediaSnap = await mediaRef.get();

    if (!mediaSnap.exists) {
      throw new HttpsError(
        "not-found",
        "Media record not found."
      );
    }

    const media = mediaSnap.data();

    if (
      typeof media.publicId !== "string" ||
      !media.publicId.startsWith("prepsa/")
    ) {
      throw new HttpsError(
        "permission-denied",
        "Invalid media asset."
      );
    }

    if (
      !["image", "video", "raw"].includes(media.resourceType)
    ) {
      throw new HttpsError(
        "invalid-argument",
        "Invalid resource type."
      );
    }

    configureCloudinary();

    const result = await cloudinary.uploader.destroy(
      media.publicId,
      {
        resource_type: media.resourceType,
        invalidate: true
      }
    );

    if (!["ok", "not found"].includes(result.result)) {
      throw new HttpsError(
        "internal",
        "Cloudinary deletion failed."
      );
    }

    await mediaRef.delete();

    return {
      success: true,
      message: "Media deleted successfully."
    };
  }
);
