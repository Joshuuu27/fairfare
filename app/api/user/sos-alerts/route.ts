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
      console.log("[USER SOS ALERTS GET] Firebase admin not configured, returning empty array");
      return NextResponse.json([]);
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      console.log("[USER SOS ALERTS GET] No userId provided, returning empty array");
      return NextResponse.json([]);
    }

    console.log("[USER SOS ALERTS GET] Fetching SOS alerts for user:", userId);
    const snapshot = await db
      .collection("sos_alerts")
      .where("userId", "==", userId)
      .orderBy("timestamp", "desc")
      .get();

    console.log("[USER SOS ALERTS GET] Found", snapshot.docs.length, "SOS alerts");

    const alerts = snapshot.docs.map((doc: QueryDocumentSnapshot) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        timestamp: data?.timestamp?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
      };
    });

    console.log("[USER SOS ALERTS GET] Successfully fetched SOS alerts:", alerts.length);
    return NextResponse.json(alerts);
  } catch (err: any) {
    console.error("[USER SOS ALERTS GET] Error fetching user SOS alerts:", err);
    // Handle permission errors gracefully
    if (err?.code === 'permission-denied' || err?.message?.includes('Missing or insufficient permissions')) {
      console.warn("[USER SOS ALERTS GET] Permission denied, returning empty array");
      return NextResponse.json([]);
    }
    return NextResponse.json([]);
  }
}

export async function DELETE(req: Request) {
  if (!db) {
    return NextResponse.json(
      { error: "Firebase admin not configured. Please set FIREBASE_PRIVATE_KEY, FIREBASE_PROJECT_ID, and FIREBASE_CLIENT_EMAIL environment variables." },
      { status: 503 }
    );
  }

  const userId = await verifyUser(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const alertId = searchParams.get("id");
    if (!alertId) {
      return NextResponse.json({ error: "Alert id is required" }, { status: 400 });
    }
    const alertRef = db.collection("sos_alerts").doc(alertId);
    const alertDoc = await alertRef.get();
    if (!alertDoc.exists) {
      return NextResponse.json({ error: "Alert not found" }, { status: 404 });
    }
    const data = alertDoc.data();
    if (data?.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    await alertRef.delete();
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Error deleting SOS alert:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to delete SOS alert" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  if (!db) {
    return NextResponse.json(
      { error: "Firebase admin not configured. Please set FIREBASE_PRIVATE_KEY, FIREBASE_PROJECT_ID, and FIREBASE_CLIENT_EMAIL environment variables." },
      { status: 503 }
    );
  }

  const userId = await verifyUser(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { alertId, latitude, longitude } = body;
    if (!alertId || latitude == null || longitude == null) {
      return NextResponse.json(
        { error: "alertId, latitude, and longitude are required" },
        { status: 400 }
      );
    }
    const alertRef = db.collection("sos_alerts").doc(alertId);
    const alertDoc = await alertRef.get();
    if (!alertDoc.exists) {
      return NextResponse.json({ error: "Alert not found" }, { status: 404 });
    }
    const data = alertDoc.data();
    if (data?.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    await alertRef.update({
      latitude: Number(latitude),
      longitude: Number(longitude),
      updatedAt: new Date(),
    });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Error updating SOS location:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update location" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  if (!db) {
    console.log("[USER SOS ALERTS POST] Firebase admin not configured, returning error");
    return NextResponse.json(
      { error: "Firebase admin not configured. Please set FIREBASE_PRIVATE_KEY, FIREBASE_PROJECT_ID, and FIREBASE_CLIENT_EMAIL environment variables." },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();

    const {
      userId,
      userName,
      userEmail,
      userPhone,
      latitude,
      longitude,
      address,
      driverId,
      driverName,
      vehicleType,
      plateNumber,
      licenseNumber,
    } = body;

    if (!userId || latitude == null || longitude == null) {
      return NextResponse.json(
        { error: "userId, latitude, and longitude are required" },
        { status: 400 }
      );
    }

    const dataToSave: Record<string, unknown> = {
      userId,
      userName: userName ?? "Unknown User",
      userEmail: userEmail ?? "",
      latitude: Number(latitude),
      longitude: Number(longitude),
      address,
      driverId,
      driverName,
      vehicleType,
      plateNumber,
      licenseNumber,
      userPhone,
      timestamp: new Date(),
      status: "active",
    };

    console.log("[USER SOS ALERTS POST] Creating SOS alert for user:", userId, dataToSave);

    const docRef = await db.collection("sos_alerts").add(
      Object.fromEntries(Object.entries(dataToSave).filter(([_, v]) => v !== undefined && v !== null))
    );

    console.log("[USER SOS ALERTS POST] Successfully created SOS alert:", docRef.id);
    return NextResponse.json({ success: true, id: docRef.id });
  } catch (err: any) {
    console.error("[USER SOS ALERTS POST] Error creating SOS alert:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create SOS alert" },
      { status: 500 }
    );
  }
}
