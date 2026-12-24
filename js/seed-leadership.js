import { db } from "./firebase.js";

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* ================= LEADERSHIP PROFILES ================= */

const leadershipProfiles = [
  {
    id: "proprietor",

    name: "Enter Full Name",

    position: "School Proprietor",

    qualifications: "Enter Academic Qualifications",

    bio: "Enter Professional Biography",

    pitch: "Enter Leadership Vision",

    photoUrl: "",

    socials: {
      facebook: "",
      instagram: "",
      linkedin: "",
      x: ""
    },

    order: 1,

    published: false
  },

  {
    id: "principal",

    name: "Enter Full Name",

    position: "Principal",

    qualifications: "Enter Academic Qualifications",

    bio: "Enter Professional Biography",

    pitch: "Enter Leadership Vision",

    photoUrl: "",

    socials: {
      facebook: "",
      instagram: "",
      linkedin: "",
      x: ""
    },

    order: 2,

    published: false
  }
];

/* ================= SEED FUNCTION ================= */

export async function seedLeadership() {
  let created = 0;
  let skipped = 0;

  for (const profile of leadershipProfiles) {
    const { id, ...data } = profile;

    const reference = doc(db, "leadership", id);

    const existing = await getDoc(reference);

    if (existing.exists()) {
      skipped++;
      continue;
    }

    await setDoc(reference, {
      ...data,
      createdAt: serverTimestamp()
    });

    created++;
  }

  return { created, skipped };
}
