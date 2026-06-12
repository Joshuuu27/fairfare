import { NextResponse } from "next/server";
import type { QueryDocumentSnapshot } from "firebase-admin/firestore";
import { db } from "@/lib/firebase.admin";

/**
 * GET: Fetch commendations for a specific driver by ID
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!db) {
    return NextResponse.json(
      { error: "Firebase admin not configured. Please set FIREBASE_PRIVATE_KEY, FIREBASE_PROJECT_ID, and FIREBASE_CLIENT_EMAIL environment variables." },
      { status: 503 }
    );
  }

  try {
    const { id: driverId } = await params;

    if (!driverId) {
      return NextResponse.json({ error: "Driver ID is required" }, { status: 400 });
    }

    const snapshot = await db
      .collection("commendations")
      .where("driverId", "==", driverId)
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

    return NextResponse.json(commendations);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch driver commendations";
    console.error("Error fetching driver commendations:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
