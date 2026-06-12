import { NextResponse } from "next/server";
import type { QueryDocumentSnapshot } from "firebase-admin/firestore";
import { db } from "@/lib/firebase.admin";

/**
 * GET: Fetch reports for a specific driver by ID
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
      .collection("reports")
      .where("driverId", "==", driverId)
      .orderBy("createdAt", "desc")
      .get();

    const reports = snapshot.docs.map((doc: QueryDocumentSnapshot) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data?.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
        incidentDate: data?.incidentDate?.toDate?.()?.toISOString?.() ?? null,
      };
    });

    return NextResponse.json(reports);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch driver reports";
    console.error("Error fetching driver reports:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
