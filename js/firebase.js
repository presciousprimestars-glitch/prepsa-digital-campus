
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import { getFunctions } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";

// PREPSA Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyDsTJKAZ8fFLwq2caeJsXRSI6kmquCOVhM",
  authDomain: "prepsa-prod-61378.firebaseapp.com",
  projectId: "prepsa-prod-61378",
  storageBucket: "prepsa-prod-61378.firebasestorage.app",
  messagingSenderId: "185199333234",
  appId: "1:185199333234:web:4b90c1b5d8e0e6b2acd7eb",
  measurementId: "G-NBDL7CZYRX"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Authentication
export const auth = getAuth(app);

// Firestore Database
export const db = getFirestore(app);

// Cloud Functions
export const functions = getFunctions(
  app,
  "africa-south1"
);

console.log("PREPSA Firebase initialized successfully.");
