import admin, { ServiceAccount } from "firebase-admin";

let cachedFirebaseAdmin: any = null;

export function getFirebaseAdmin() {
  if (cachedFirebaseAdmin) {
    return cachedFirebaseAdmin;
  }

  // Check if required environment variables are present
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

  if (!privateKey || !projectId || !clientEmail) {
    console.warn("[FIREBASE_ADMIN] Firebase credentials not configured");
    return null;
  }

  if (!admin.apps.length) {
    try {
      // Handle escaped newlines: "\\n" -> "\n"
      const formattedPrivateKey = privateKey.replace(/\\n/g, '\n');

      const serviceAccount: ServiceAccount = {
        projectId: projectId,
        clientEmail: clientEmail,
        privateKey: formattedPrivateKey,
      };

      console.log("[FIREBASE_ADMIN] Service account config:", {
        hasProjectId: !!serviceAccount.projectId,
        hasClientEmail: !!serviceAccount.clientEmail,
        hasPrivateKey: !!serviceAccount.privateKey,
        projectId: serviceAccount.projectId,
        clientEmail: serviceAccount.clientEmail,
      });

      if (!serviceAccount.projectId || !serviceAccount.clientEmail || !serviceAccount.privateKey) {
        console.error("[FIREBASE_ADMIN] Missing required Firebase credentials");
        return null;
      }

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });

      console.log("[FIREBASE_ADMIN] Firebase admin initialized successfully");
    } catch (error) {
      console.error("[FIREBASE_ADMIN] Failed to initialize Firebase admin:", error);
      return null;
    }
  }

  cachedFirebaseAdmin = admin;
  return cachedFirebaseAdmin;
}

let firebaseAdmin: any = null;
let db: any = null;
let adminAuth: any = null;
let usersCollection: any = null;

try {
  firebaseAdmin = getFirebaseAdmin();
  if (firebaseAdmin) {
    db = firebaseAdmin.firestore();
    usersCollection = db.collection("users");
    adminAuth = firebaseAdmin.auth();

    // Configure Firestore with better network settings
    db.settings({
      ignoreUndefinedProperties: true,
    });
  }
} catch (error) {
  console.error("[FIREBASE_ADMIN] Error setting up Firebase services:", error);
}

export { firebaseAdmin, db, adminAuth, usersCollection };