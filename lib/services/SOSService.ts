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

export interface SOSAlert {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  latitude: number;
  longitude: number;
  address?: string;
  driverId?: string;
  driverName?: string;
  vehicleType?: string;
  plateNumber?: string;
  licenseNumber?: string;
  timestamp: Date;
  status: "active" | "resolved" | "cancelled";
}

export interface SOSAlertInput {
  userId: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  latitude: number;
  longitude: number;
  address?: string;
  driverId?: string;
  driverName?: string;
  vehicleType?: string;
  plateNumber?: string;
  licenseNumber?: string;
}

const SOS_COLLECTION = "sos_alerts";

/**
 * Create a new SOS alert (client-side Firestore)
 */
export async function createSOSAlert(sosData: SOSAlertInput): Promise<string> {
  if (!db) {
    console.warn("[SOSService] Firestore not initialized, cannot create SOS alert");
    throw new Error("Firestore not initialized");
  }

  try {
    console.log("[SOSService] Creating SOS alert via client-side Firestore for user:", sosData.userId);
    const docRef = await addDoc(collection(db, SOS_COLLECTION), {
      ...sosData,
      timestamp: Timestamp.now(),
      status: "active",
    });
    console.log("[SOSService] Successfully created SOS alert via client-side Firestore:", docRef.id);
    return docRef.id;
  } catch (error: any) {
    console.error("[SOSService] Error creating SOS alert:", error);
    // Handle permission errors gracefully
    if (error?.code === 'permission-denied' || error?.message?.includes('Missing or insufficient permissions')) {
      console.warn("[SOSService] Permission denied on client-side create");
      throw new Error("Permission denied: Cannot create SOS alert due to Firestore security rules");
    }
    throw new Error("Failed to create SOS alert");
  }
}

/**
 * Create SOS alert via API (server-side, bypasses Firestore rules)
 * Returns empty string if server fails (no client-side fallback to prevent permission errors)
 */
export async function createSOSAlertViaAPI(sosData: SOSAlertInput): Promise<string> {
  try {
    console.log("[SOSService] Creating SOS alert via API for user:", sosData.userId);
    const res = await fetch("/api/user/sos-alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sosData),
    });
    
    console.log("[SOSService] API response status:", res.status);
    
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error("[SOSService] Server API failed:", err);
      return "";
    }
    const data = (await res.json()) as { id?: string };
    console.log("[SOSService] Successfully created SOS alert via API:", data.id);
    return data.id ?? "";
  } catch (error: any) {
    console.error("[SOSService] Error creating SOS alert via API:", error);
    return "";
  }
}

/**
 * Get all active SOS alerts (for police)
 */
export async function getAllActiveSOSAlerts(): Promise<SOSAlert[]> {
  if (!db) {
    throw new Error("Firestore not initialized");
  }

  try {
    const q = query(
      collection(db, SOS_COLLECTION),
      where("status", "==", "active"),
      orderBy("timestamp", "desc")
    );

    const querySnapshot = await getDocs(q);
    const alerts: SOSAlert[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      alerts.push({
        id: doc.id,
        userId: data.userId,
        userName: data.userName,
        userEmail: data.userEmail,
        userPhone: data.userPhone,
        latitude: data.latitude,
        longitude: data.longitude,
        address: data.address,
        driverId: data.driverId,
        driverName: data.driverName,
        vehicleType: data.vehicleType,
        plateNumber: data.plateNumber,
        licenseNumber: data.licenseNumber,
        timestamp: data.timestamp?.toDate() || new Date(),
        status: data.status || "active",
      });
    });

    return alerts;
  } catch (error) {
    console.error("Error fetching SOS alerts:", error);
    throw new Error("Failed to fetch SOS alerts");
  }
}

/**
 * Get user's SOS alerts via API (server-side, bypasses Firestore rules)
 * Returns empty array if server fails (no client-side fallback to prevent permission errors)
 */
export async function getUserSOSAlertsViaAPI(userId: string): Promise<SOSAlert[]> {
  try {
    console.log("[SOSService] Fetching SOS alerts from API for user:", userId);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    const res = await fetch(`/api/user/sos-alerts?userId=${encodeURIComponent(userId)}`, {
      credentials: "include",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    console.log("[SOSService] API response status:", res.status);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.warn("[SOSService] Server API failed:", err);
      return [];
    }
    const data = (await res.json()) as any[];
    console.log("[SOSService] Successfully fetched SOS alerts from API:", data.length);
    return data.map((d) => ({
      id: d.id,
      userId: d.userId,
      userName: d.userName,
      userEmail: d.userEmail,
      userPhone: d.userPhone,
      latitude: d.latitude,
      longitude: d.longitude,
      address: d.address,
      driverId: d.driverId,
      driverName: d.driverName,
      vehicleType: d.vehicleType,
      plateNumber: d.plateNumber,
      licenseNumber: d.licenseNumber,
      timestamp: d.timestamp ? new Date(d.timestamp) : new Date(),
      status: d.status || "active",
    }));
  } catch (error: any) {
    console.error("[SOSService] Error fetching SOS alerts via API:", error);
    // Return empty array instead of falling back to client-side Firestore
    return [];
  }
}

/**
 * Delete user's SOS alert via API (server-side, bypasses Firestore rules)
 */
export async function deleteSOSAlertViaAPI(alertId: string): Promise<void> {
  const res = await fetch(`/api/user/sos-alerts?id=${encodeURIComponent(alertId)}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || "Failed to delete SOS alert");
  }
}

/**
 * Get all SOS alerts for a specific user (client-side Firestore)
 */
export async function getUserSOSAlerts(userId: string): Promise<SOSAlert[]> {
  if (!db) {
    console.warn("[SOSService] Firestore not initialized, returning empty array");
    return [];
  }

  try {
    const q = query(
      collection(db, SOS_COLLECTION),
      where("userId", "==", userId),
      orderBy("timestamp", "desc")
    );

    const querySnapshot = await getDocs(q);
    const alerts: SOSAlert[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      alerts.push({
        id: doc.id,
        userId: data.userId,
        userName: data.userName,
        userEmail: data.userEmail,
        userPhone: data.userPhone,
        latitude: data.latitude,
        longitude: data.longitude,
        address: data.address,
        driverId: data.driverId,
        driverName: data.driverName,
        vehicleType: data.vehicleType,
        plateNumber: data.plateNumber,
        licenseNumber: data.licenseNumber,
        timestamp: data.timestamp?.toDate() || new Date(),
        status: data.status || "active",
      });
    });

    return alerts;
  } catch (error: any) {
    console.error("[SOSService] Error fetching user SOS alerts:", error);
    // Handle permission errors gracefully - don't throw, just return empty
    if (error?.code === 'permission-denied' || error?.message?.includes('Missing or insufficient permissions')) {
      console.warn("[SOSService] Permission denied on client-side, returning empty array");
      return [];
    }
    // Return empty array instead of throwing to prevent console errors
    return [];
  }
}

/**
 * Get all SOS alerts for a specific driver
 */
export async function getDriverSOSAlerts(driverId: string): Promise<SOSAlert[]> {
  if (!db) {
    throw new Error("Firestore not initialized");
  }

  try {
    const q = query(
      collection(db, SOS_COLLECTION),
      where("driverId", "==", driverId),
      orderBy("timestamp", "desc")
    );

    const querySnapshot = await getDocs(q);
    const alerts: SOSAlert[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      alerts.push({
        id: doc.id,
        userId: data.userId,
        userName: data.userName,
        userEmail: data.userEmail,
        userPhone: data.userPhone,
        latitude: data.latitude,
        longitude: data.longitude,
        address: data.address,
        driverId: data.driverId,
        driverName: data.driverName,
        vehicleType: data.vehicleType,
        plateNumber: data.plateNumber,
        licenseNumber: data.licenseNumber,
        timestamp: data.timestamp?.toDate() || new Date(),
        status: data.status || "active",
      });
    });

    return alerts;
  } catch (error) {
    console.error("Error fetching driver SOS alerts:", error);
    throw new Error("Failed to fetch driver SOS alerts");
  }
}

/**
 * Update SOS alert status (client-side Firestore – requires rules for sos_alerts)
 */
export async function updateSOSAlertStatus(
  alertId: string,
  status: "active" | "resolved" | "cancelled"
): Promise<void> {
  if (!db) {
    throw new Error("Firestore not initialized");
  }

  try {
    const { doc, updateDoc } = await import("firebase/firestore");
    const alertRef = doc(db, SOS_COLLECTION, alertId);
    await updateDoc(alertRef, { status });
  } catch (error) {
    console.error("Error updating SOS alert status:", error);
    throw new Error("Failed to update SOS alert status");
  }
}

/**
 * Update SOS alert location (live tracking) via API. Call periodically while SOS is active.
 */
export async function updateSOSAlertLocationViaAPI(
  alertId: string,
  latitude: number,
  longitude: number
): Promise<void> {
  const res = await fetch("/api/user/sos-alerts", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ alertId, latitude, longitude }),
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || "Failed to update SOS location");
  }
}

/**
 * Update SOS alert status via Police/CTTMO API (server-side, bypasses Firestore rules)
 * Use this from Police and CTTMO pages for reliable status updates.
 */
export async function updateSOSAlertStatusViaAPI(
  alertId: string,
  status: "active" | "resolved" | "cancelled"
): Promise<void> {
  const res = await fetch("/api/police/sos-alerts", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ alertId, status }),
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || "Failed to update SOS alert status");
  }
}
