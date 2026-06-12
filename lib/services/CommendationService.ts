import { db } from "@/lib/firebase.browser";
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  Timestamp,
  orderBy,
} from "firebase/firestore";

export interface Commendation {
  id: string;
  commuterId: string;
  commuterName: string;
  commuterEmail: string;
  phoneNumber?: string;
  driverId: string;
  driverName?: string;
  vehicleNumber?: string;
  plateNumber?: string;
  rating: number;
  comment: string;
  commendationType: string;
  createdAt: Date;
}

export interface CommendationInput {
  commuterId: string;
  commuterName: string;
  commuterEmail: string;
  phoneNumber?: string;
  driverId: string;
  driverName?: string;
  vehicleNumber?: string;
  plateNumber?: string;
  rating: number;
  comment: string;
  commendationType: string;
}

const COMMENDATIONS_COLLECTION = "commendations";

/**
 * Submit a new commendation for a driver (client-side Firestore)
 */
export async function submitCommendation(
  commendationData: CommendationInput
): Promise<string> {
  if (!db) {
    throw new Error("Firestore not initialized");
  }

  try {
    const dataToSave = Object.fromEntries(
      Object.entries(commendationData).filter(([_, value]) => value !== undefined)
    );

    const docRef = await addDoc(collection(db, COMMENDATIONS_COLLECTION), {
      ...dataToSave,
      createdAt: Timestamp.now(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error submitting commendation:", error);
    throw new Error("Failed to submit commendation");
  }
}

/**
 * Submit commendation via API (server-side, bypasses Firestore rules)
 * Returns empty string if server fails (no client-side fallback to prevent permission errors)
 */
export async function submitCommendationViaAPI(
  commendationData: CommendationInput
): Promise<string> {
  try {
    console.log("[CommendationService] Submitting commendation via API");
    const res = await fetch("/api/commendations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(commendationData),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error("[CommendationService] Server API failed:", err);
      return "";
    }
    const data = (await res.json()) as { id?: string };
    console.log("[CommendationService] Successfully submitted commendation via API:", data.id);
    return data.id ?? "";
  } catch (error: any) {
    console.error("[CommendationService] Error submitting commendation via API:", error);
    return "";
  }
}

/**
 * Get commuter's commendations via API (server-side, bypasses Firestore rules)
 * Returns empty array if server fails (no client-side fallback to prevent permission errors)
 */
export async function getCommuterCommendationsViaAPI(
  commuterId: string
): Promise<Commendation[]> {
  try {
    console.log("[CommendationService] Fetching commendations from API for commuter:", commuterId);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    const res = await fetch(`/api/user/commendations?userId=${encodeURIComponent(commuterId)}`, {
      credentials: "include",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    console.log("[CommendationService] API response status:", res.status);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.warn("[CommendationService] Server API failed:", err);
      return [];
    }
    const data = (await res.json()) as any[];
    console.log("[CommendationService] Successfully fetched commendations from API:", data.length);
    return data.map((d) => ({
      id: d.id,
      commuterId: d.commuterId,
      commuterName: d.commuterName,
      commuterEmail: d.commuterEmail,
      phoneNumber: d.phoneNumber,
      driverId: d.driverId,
      driverName: d.driverName,
      vehicleNumber: d.vehicleNumber,
      plateNumber: d.plateNumber,
      rating: d.rating,
      comment: d.comment,
      commendationType: d.commendationType,
      createdAt: d.createdAt ? new Date(d.createdAt) : new Date(),
    }));
  } catch (error: any) {
    console.error("[CommendationService] Error fetching commendations via API:", error);
    // Return empty array instead of falling back to client-side Firestore
    return [];
  }
}

/**
 * Get all commendations submitted by a specific commuter (client-side Firestore)
 */
export async function getCommuterCommendations(
  commuterId: string
): Promise<Commendation[]> {
  if (!db) {
    console.warn("[CommendationService] Firestore not initialized, returning empty array");
    return [];
  }

  try {
    const q = query(
      collection(db, COMMENDATIONS_COLLECTION),
      where("commuterId", "==", commuterId),
      orderBy("createdAt", "desc")
    );

    const querySnapshot = await getDocs(q);
    const commendations: Commendation[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      commendations.push({
        id: doc.id,
        commuterId: data.commuterId,
        commuterName: data.commuterName,
        commuterEmail: data.commuterEmail,
        phoneNumber: data.phoneNumber,
        driverId: data.driverId,
        driverName: data.driverName,
        vehicleNumber: data.vehicleNumber,
        plateNumber: data.plateNumber,
        rating: data.rating,
        comment: data.comment,
        commendationType: data.commendationType,
        createdAt: data.createdAt?.toDate() || new Date(),
      });
    });

    return commendations;
  } catch (error: any) {
    console.error("[CommendationService] Error fetching commendations:", error);
    // Handle permission errors gracefully - return empty array instead of throwing
    if (error?.code === 'permission-denied' || error?.message?.includes('Missing or insufficient permissions')) {
      console.warn("[CommendationService] Permission denied on client-side, returning empty array");
      return [];
    }
    return [];
  }
}

/**
 * Get commendations for a driver via API (server-side, for driver account)
 */
export async function getDriverCommendationsViaAPI(): Promise<Commendation[]> {
  const res = await fetch("/api/driver/commendations", { credentials: "include" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || "Failed to fetch commendations");
  }
  const data = (await res.json()) as any[];
  return data.map((d) => ({
    id: d.id,
    commuterId: d.commuterId,
    commuterName: d.commuterName,
    commuterEmail: d.commuterEmail,
    phoneNumber: d.phoneNumber,
    driverId: d.driverId,
    driverName: d.driverName,
    vehicleNumber: d.vehicleNumber,
    plateNumber: d.plateNumber,
    rating: d.rating,
    comment: d.comment,
    commendationType: d.commendationType,
    createdAt: d.createdAt ? new Date(d.createdAt) : new Date(),
  }));
}

/**
 * Get all commendations for a specific driver (admin view)
 */
export async function getDriverCommendations(
  driverId: string
): Promise<Commendation[]> {
  if (!db) {
    throw new Error("Firestore not initialized");
  }

  try {
    const q = query(
      collection(db, COMMENDATIONS_COLLECTION),
      where("driverId", "==", driverId),
      orderBy("createdAt", "desc")
    );

    const querySnapshot = await getDocs(q);
    const commendations: Commendation[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      commendations.push({
        id: doc.id,
        commuterId: data.commuterId,
        commuterName: data.commuterName,
        commuterEmail: data.commuterEmail,
        phoneNumber: data.phoneNumber,
        driverId: data.driverId,
        driverName: data.driverName,
        vehicleNumber: data.vehicleNumber,
        plateNumber: data.plateNumber,
        rating: data.rating,
        comment: data.comment,
        commendationType: data.commendationType,
        createdAt: data.createdAt?.toDate() || new Date(),
      });
    });

    return commendations;
  } catch (error) {
    console.error("Error fetching driver commendations:", error);
    throw new Error("Failed to fetch commendations");
  }
}

/**
 * Get all commendations (admin view)
 */
export async function getAllCommendations(): Promise<Commendation[]> {
  if (!db) {
    throw new Error("Firestore not initialized");
  }

  try {
    const q = query(
      collection(db, COMMENDATIONS_COLLECTION),
      orderBy("createdAt", "desc")
    );

    const querySnapshot = await getDocs(q);
    const commendations: Commendation[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      commendations.push({
        id: doc.id,
        commuterId: data.commuterId,
        commuterName: data.commuterName,
        commuterEmail: data.commuterEmail,
        phoneNumber: data.phoneNumber,
        driverId: data.driverId,
        driverName: data.driverName,
        vehicleNumber: data.vehicleNumber,
        plateNumber: data.plateNumber,
        rating: data.rating,
        comment: data.comment,
        commendationType: data.commendationType,
        createdAt: data.createdAt?.toDate() || new Date(),
      });
    });

    return commendations;
  } catch (error) {
    console.error("Error fetching all commendations:", error);
    throw new Error("Failed to fetch commendations");
  }
}
