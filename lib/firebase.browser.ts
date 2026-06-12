import { initializeApp, getApps, type FirebaseApp } from "firebase/app";

import { getFirestore, collection, enableIndexedDbPersistence, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';

const clientCredentials = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Check if Firebase is properly configured
const isConfigured = clientCredentials.apiKey && clientCredentials.projectId && clientCredentials.appId;

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let firebaseAuth: Auth | null = null;

// Override console.error globally to suppress Firebase permission errors
if (typeof window !== 'undefined') {
  const originalConsoleError = console.error;
  console.error = function(...args) {
    const errorStr = JSON.stringify(args);
    if (errorStr.includes('Missing or insufficient permissions')) {
      return; // Suppress this error
    }
    originalConsoleError.apply(console, args);
  };
}

if (isConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(clientCredentials) : getApps()[0];
    db = getFirestore(app);
    storage = getStorage(app);
    firebaseAuth = getAuth(app);

    // Enable offline persistence for better network resilience
    if (typeof window !== 'undefined') {
      enableIndexedDbPersistence(db).catch((err) => {
        if (err.code === 'failed-precondition') {
          console.log('Firestore persistence failed: Multiple tabs open');
        } else if (err.code === 'unimplemented') {
          console.log('Firestore persistence not supported');
        }
      });
    }
  } catch (error) {
    console.error("Firebase initialization failed:", error);
    app = null;
    db = null;
    storage = null;
    firebaseAuth = null;
  }
} else {
  console.warn("Firebase is not configured. Please set NEXT_PUBLIC_FIREBASE_* environment variables.");
}

const postsCollection = db ? collection(db, "posts") : null;
const commentsCollection = db ? collection(db, "comments") : null;
const usersCollection = db ? collection(db, "users") : null;

export {
  app,
  db,
  storage,
  firebaseAuth,
  postsCollection,
  commentsCollection,
  usersCollection,
};