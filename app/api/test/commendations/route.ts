import { NextResponse } from "next/server";
import { db } from "@/lib/firebase.admin";

/**
 * GET: Test endpoint to check all commendations in the database
 */
export async function GET() {
  try {
    // Get all commendations to see what's in the database
    const snapshot = await db
      .collection("commendations")
      .limit(10)
      .get();

    const commendations = snapshot.docs.map((doc: any) => {
      const data = doc.data();
      return {
        id: doc.id,
        driverId: data.driverId,
        driverName: data.driverName,
        rating: data.rating,
        comment: data.comment,
        createdAt: data?.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
      };
    });

    // Also get all drivers to see what driver IDs exist
    const driversSnapshot = await db
      .collection("users")
      .where("role", "==", "driver")
      .limit(5)
      .get();

    const drivers = driversSnapshot.docs.map((doc: any) => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name,
        email: data.email,
      };
    });

    return NextResponse.json({
      commendations,
      drivers,
      totalCommendations: snapshot.size,
      totalDrivers: driversSnapshot.size,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch test data";
    console.error("Test endpoint error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
