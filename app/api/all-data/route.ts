import { NextResponse } from "next/server";
import { db } from "@/lib/firebase.admin";

export async function GET() {
  try {
    if (!db) {
      console.log("[ALL DATA] Firebase admin not configured, returning empty data");
      return NextResponse.json({
        drivers: [],
        reports: [],
        commendations: [],
        sosAlerts: [],
        summary: {
          totalDrivers: 0,
          totalReports: 0,
          totalCommendations: 0,
          totalSOSAlerts: 0,
        },
        message: "Firebase admin not configured. Please set FIREBASE_PRIVATE_KEY, FIREBASE_PROJECT_ID, and FIREBASE_CLIENT_EMAIL environment variables."
      });
    }

    console.log("[ALL DATA] Fetching all data from Firestore");

    // Fetch all drivers
    let drivers: any[] = [];
    try {
      const driversSnapshot = await db
        .collection("users")
        .where("role", "==", "driver")
        .get();
      drivers = driversSnapshot.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (err) {
      console.error("[ALL DATA] Error fetching drivers:", err);
    }

    // Fetch all reports
    let reports: any[] = [];
    try {
      const reportsSnapshot = await db.collection("reports").get();
      reports = reportsSnapshot.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (err) {
      console.error("[ALL DATA] Error fetching reports:", err);
    }

    // Fetch all commendations
    let commendations: any[] = [];
    try {
      const commendationsSnapshot = await db.collection("commendations").get();
      commendations = commendationsSnapshot.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (err) {
      console.error("[ALL DATA] Error fetching commendations:", err);
    }

    // Fetch all SOS alerts
    let sosAlerts: any[] = [];
    try {
      const sosAlertsSnapshot = await db.collection("sos_alerts").get();
      sosAlerts = sosAlertsSnapshot.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (err) {
      console.error("[ALL DATA] Error fetching SOS alerts:", err);
    }

    console.log("[ALL DATA] Successfully fetched all data:", {
      drivers: drivers.length,
      reports: reports.length,
      commendations: commendations.length,
      sosAlerts: sosAlerts.length,
    });

    return NextResponse.json({
      drivers,
      reports,
      commendations,
      sosAlerts,
      summary: {
        totalDrivers: drivers.length,
        totalReports: reports.length,
        totalCommendations: commendations.length,
        totalSOSAlerts: sosAlerts.length,
      },
    });
  } catch (err: any) {
    console.error("[ALL DATA] Error fetching all data:", err);
    return NextResponse.json(
      {
        error: err?.message || "Failed to fetch data",
        drivers: [],
        reports: [],
        commendations: [],
        sosAlerts: [],
        summary: {
          totalDrivers: 0,
          totalReports: 0,
          totalCommendations: 0,
          totalSOSAlerts: 0,
        },
      },
      { status: 500 }
    );
  }
}
