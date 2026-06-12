import { NextResponse } from "next/server";
import { db } from "@/lib/firebase.admin";

const SAMPLE_POLICE: Array<{
  id: string;
  displayName: string;
  email: string;
  lastLocation: { latitude: number; longitude: number };
}> = [
  {
    id: "sample-police-001",
    displayName: "PO1 Juan dela Cruz",
    email: "jdelacruz.pnp@mati.gov.ph",
    lastLocation: { latitude: 6.9572, longitude: 126.2190 },
  },
  {
    id: "sample-police-002",
    displayName: "PO2 Maria Santos",
    email: "msantos.pnp@mati.gov.ph",
    lastLocation: { latitude: 6.9538, longitude: 126.2148 },
  },
  {
    id: "sample-police-003",
    displayName: "SPO1 Roberto Garcia",
    email: "rgarcia.pnp@mati.gov.ph",
    lastLocation: { latitude: 6.9560, longitude: 126.2220 },
  },
  {
    id: "sample-police-004",
    displayName: "PO3 Ana Reyes",
    email: "areyes.pnp@mati.gov.ph",
    lastLocation: { latitude: 6.9520, longitude: 126.2175 },
  },
  {
    id: "sample-police-005",
    displayName: "SPO2 Carlos Mendoza",
    email: "cmendoza.pnp@mati.gov.ph",
    lastLocation: { latitude: 6.9580, longitude: 126.2135 },
  },
];

export async function GET() {
  if (!db) {
    return NextResponse.json({ error: "Database not available" }, { status: 500 });
  }

  try {
    const batch = db.batch();
    const now = new Date();

    for (const officer of SAMPLE_POLICE) {
      const ref = db.collection("users").doc(officer.id);
      batch.set(ref, {
        displayName: officer.displayName,
        email: officer.email,
        role: "police",
        lastLocation: officer.lastLocation,
        lastLocationTimestamp: now,
        createdAt: now,
        isSample: true,
      });
    }

    await batch.commit();

    return NextResponse.json({
      success: true,
      message: `Seeded ${SAMPLE_POLICE.length} sample police officers`,
      officers: SAMPLE_POLICE.map(o => ({ id: o.id, name: o.displayName })),
    });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { error: "Failed to seed data", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  if (!db) {
    return NextResponse.json({ error: "Database not available" }, { status: 500 });
  }

  try {
    const batch = db.batch();
    for (const officer of SAMPLE_POLICE) {
      batch.delete(db.collection("users").doc(officer.id));
    }
    await batch.commit();
    return NextResponse.json({ success: true, message: "Sample police officers removed" });
  } catch (error) {
    return NextResponse.json({ error: "Failed to remove sample data" }, { status: 500 });
  }
}
