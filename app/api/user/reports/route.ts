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
      console.log("[USER REPORTS] Firebase admin not configured, returning empty array");
      return NextResponse.json([]);
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      console.log("[USER REPORTS] No userId provided, returning empty array");
      return NextResponse.json([]);
    }

    console.log("[USER REPORTS] Fetching reports for user:", userId);
    const snapshot = await db
      .collection("reports")
      .where("commuterId", "==", userId)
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

    console.log("[USER REPORTS] Successfully fetched reports:", reports.length);
    return NextResponse.json(reports);
  } catch (err: any) {
    console.error("[USER REPORTS] Error fetching user reports:", err);
    // Handle permission errors gracefully
    if (err?.code === 'permission-denied' || err?.message?.includes('Missing or insufficient permissions')) {
      console.warn("[USER REPORTS] Permission denied, returning empty array");
      return NextResponse.json([]);
    }
    return NextResponse.json([]);
  }
}

export async function DELETE(req: Request) {
  const userId = await verifyUser(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const reportId = searchParams.get("id");
    if (!reportId) {
      return NextResponse.json({ error: "Report id is required" }, { status: 400 });
    }
    const reportRef = db.collection("reports").doc(reportId);
    const reportDoc = await reportRef.get();
    if (!reportDoc.exists) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }
    const data = reportDoc.data();
    if (data?.commuterId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (data?.status !== "pending") {
      return NextResponse.json(
        { error: "Only pending reports can be deleted" },
        { status: 400 }
      );
    }
    await reportRef.delete();
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Error deleting report:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to delete report" },
      { status: 500 }
    );
  }
}
