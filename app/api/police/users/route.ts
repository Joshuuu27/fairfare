import { NextResponse } from "next/server";
import { db, adminAuth } from "@/lib/firebase.admin";
import { SESSION_COOKIE_NAME } from "@/constant";
import { DocumentSnapshot } from "firebase-admin/firestore";

const ALLOWED_ROLES = ["police", "police_head", "cttmo"];

async function verifyPoliceOrCttmo(request: Request): Promise<{ uid: string; role: string } | null> {
  if (!adminAuth || !db) {
    console.error("[POLICE AUTH] Firebase admin not configured");
    return null;
  }

  const cookieHeader = request.headers.get("cookie") || "";
  const cookie = cookieHeader
    .split("; ")
    .find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));

  if (!cookie) return null;

  try {
    const token = cookie.split("=")[1];
    const decoded = await adminAuth.verifySessionCookie(token, true);
    const userDoc = await db.collection("users").doc(decoded.uid).get();
    const userData = userDoc.data();
    const role = userData?.role || "user";

    if (!ALLOWED_ROLES.includes(role)) return null;
    return { uid: decoded.uid, role };
  } catch (error) {
    console.error("Error verifying police/cttmo auth:", error);
    return null;
  }
}

async function retryOperation<T>(operation: () => Promise<T>, maxRetries = 3, delay = 1000): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error: any) {
      if (i === maxRetries - 1) throw error;
      if (error.code === 'network-request-failed' || error.code === 'DEADLINE_EXCEEDED') {
        console.log(`Retrying operation... Attempt ${i + 1}/${maxRetries}`);
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
      } else {
        throw error;
      }
    }
  }
  throw new Error('Max retries exceeded');
}

export async function GET(request: Request) {
  if (!db) {
    return NextResponse.json(
      { error: "Firebase admin not configured. Please set FIREBASE_PRIVATE_KEY, FIREBASE_PROJECT_ID, and FIREBASE_CLIENT_EMAIL environment variables." },
      { status: 503 }
    );
  }

  const auth = await verifyPoliceOrCttmo(request);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Fetch all users from Firestore with retry logic
    const usersSnapshot = await retryOperation(() => db.collection("users").get()) as any;
    
    const users: any[] = [];
    usersSnapshot.forEach((doc: DocumentSnapshot) => {
      const data = doc.data() || {};
      users.push({
        uid: doc.id,
        email: data.email || "",
        displayName: data.displayName || "",
        role: data.role || "user",
        lastLocation: data.lastLocation || null,
        lastLocationTimestamp: data.lastLocationTimestamp?.toDate?.() || null,
        createdAt: data.createdAt?.toDate?.() || null,
      });
    });

    return NextResponse.json(users, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: "Failed to fetch users", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
