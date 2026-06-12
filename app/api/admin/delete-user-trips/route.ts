import { NextResponse } from "next/server";
import { adminAuth, db } from "@/lib/firebase.admin";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    if (!adminAuth || !db) {
      return NextResponse.json({ error: "Firebase admin not configured" }, { status: 500 });
    }

    // Get user by email
    const userRecord = await adminAuth.getUserByEmail(email);
    const userId = userRecord.uid;

    // Get all trips for this user
    const tripsSnapshot = await db.collection('trips').where('userId', '==', userId).get();
    
    if (tripsSnapshot.empty) {
      return NextResponse.json({ message: "No trips found for this user" });
    }

    // Delete all trips in batches
    const batchSize = 500;
    const batches = Math.ceil(tripsSnapshot.size / batchSize);
    
    for (let i = 0; i < batches; i++) {
      const batch = db.batch();
      const start = i * batchSize;
      const end = Math.min(start + batchSize, tripsSnapshot.size);
      
      for (let j = start; j < end; j++) {
        batch.delete(tripsSnapshot.docs[j].ref);
      }
      
      await batch.commit();
    }

    return NextResponse.json({ 
      message: `Successfully deleted ${tripsSnapshot.size} trips for ${email}` 
    });
  } catch (error: any) {
    console.error("Error deleting user trips:", error);
    if (error.code === 'auth/user-not-found') {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    return NextResponse.json({ error: error.message || "Failed to delete trips" }, { status: 500 });
  }
}
