import { NextResponse } from "next/server";
import { db } from "@/lib/firebase.admin";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: operatorId } = await params;

  try {
    // Get operator details
    const operatorDoc = await db.collection("users").doc(operatorId).get();
    
    if (!operatorDoc.exists) {
      return NextResponse.json(
        { error: "Operator not found" },
        { status: 404 }
      );
    }

    const operatorData = operatorDoc.data();
    
    // Get operator's vehicles
    const vehiclesSnapshot = await db
      .collection("vehicles")
      .where("operatorId", "==", operatorId)
      .get();

    const vehicles = await Promise.all(
      vehiclesSnapshot.docs.map(async (vehicleDoc: any) => {
        const vehicleData = vehicleDoc.data();
        let driverInfo = null;

        // Get driver info if assigned
        if (vehicleData.driverId) {
          const driverDoc = await db.collection("users").doc(vehicleData.driverId).get();
          if (driverDoc.exists) {
            const driverData = driverDoc.data();
            driverInfo = {
              fullname: driverData.name || `${driverData.firstName || ''} ${driverData.lastName || ''}`.trim(),
              licenseNumber: driverData.licenseNumber || 'N/A'
            };
          }
        }

        return {
          plateNumber: vehicleData.plateNumber || 'N/A',
          vehicleType: vehicleData.vehicleType || 'N/A',
          color: vehicleData.color || 'N/A',
          driver: driverInfo
        };
      })
    );

    // Format operator full name
    const fullname = operatorData.name || 
      `${operatorData.firstName || ''} ${operatorData.lastName || ''}`.trim() || 'N/A';

    const qrData = {
      id: operatorId,
      fullname,
      vehicles: vehicles.map(v => ({
        plateNumber: v.plateNumber,
        typeOfTricycle: v.vehicleType,
        color: v.color,
        driver: v.driver ? {
          fullname: v.driver.fullname,
          licenseNumber: v.driver.licenseNumber
        } : null
      }))
    };

    return NextResponse.json(qrData);
  } catch (error) {
    console.error("Error fetching operator QR data:", error);
    return NextResponse.json(
      { error: "Failed to fetch operator data" },
      { status: 500 }
    );
  }
}
