import { NextResponse } from "next/server";
import type { QueryDocumentSnapshot } from "firebase-admin/firestore";
import { db, adminAuth } from "@/lib/firebase.admin";
import { SESSION_COOKIE_NAME } from "@/constant";

async function verifyUser(request: Request): Promise<string | null> {
  if (!adminAuth || !db) {
    console.error("[USER AUTH] Firebase admin not configured");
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
    return decoded.uid;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  try {
    if (!db) {
      console.log("[USER COMMENDATIONS] Firebase admin not configured, returning empty array");
      return NextResponse.json([]);
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      console.log("[USER COMMENDATIONS] No userId provided, returning empty array");
      return NextResponse.json([]);
    }

    console.log("[USER COMMENDATIONS] Fetching commendations for user:", userId);
    const snapshot = await db
      .collection("commendations")
      .where("commuterId", "==", userId)
      .orderBy("createdAt", "desc")
      .get();

    const commendations = snapshot.docs.map((doc: QueryDocumentSnapshot) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data?.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
      };
    });

    console.log("[USER COMMENDATIONS] Successfully fetched commendations:", commendations.length);
    return NextResponse.json(commendations);
  } catch (err: any) {
    console.error("[USER COMMENDATIONS] Error fetching user commendations:", err);
    // Handle permission errors gracefully
    if (err?.code === 'permission-denied' || err?.message?.includes('Missing or insufficient permissions')) {
      console.warn("[USER COMMENDATIONS] Permission denied, returning empty array");
      return NextResponse.json([]);
    }
    return NextResponse.json([]);
  }
}
