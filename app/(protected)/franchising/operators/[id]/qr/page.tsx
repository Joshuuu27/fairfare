// app/operators/[id]/qr/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";

import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Header from "@/components/franchising/franchising-header";
import { Car, User, Palette, CreditCard } from "lucide-react";

interface Driver {
  fullname: string;
  licenseNumber: string;
}

interface Vehicle {
  plateNumber: string;
  typeOfTricycle: string;
  color: string;
  driver: Driver | null;
}

interface OperatorQRData {
  fullname: string;
  vehicles: Vehicle[];
}

export default function OperatorQRPage() {
  const { id } = useParams();
  const [qrData, setQrData] = useState<OperatorQRData | null>(null);
  const [loading, setLoading] = useState(true);

  const downloadQR = () => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return;
    const png = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = png;
    link.download = `${qrData?.fullname || id}-qr.png`;
    link.click();
  };

  useEffect(() => {
    if (!id) return;

    const fetchOperatorQRData = async () => {
      try {
        const res = await fetch(`/api/operators/${id}/qr-data`);
        const data = await res.json();
        
        if (res.ok) {
          setQrData(data);
        } else {
          console.error('Error:', data.error);
        }
      } catch (error) {
        console.error("Error fetching operator QR data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchOperatorQRData();
  }, [id]);

  if (loading) {
    return (
      <>
        <Header />
        <main className="max-w-5xl mx-auto px-6 py-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </main>
      </>
    );
  }

  if (!qrData) {
    return (
      <>
        <Header />
        <main className="max-w-5xl mx-auto px-6 py-8">
          <Card className="w-full max-w-md p-4 mx-auto">
            <CardContent className="text-center py-8">
              <p className="text-red-600">Failed to load operator data</p>
            </CardContent>
          </Card>
        </main>
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        <Card className="w-full max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="text-center text-xl">Operator QR Code</CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Operator Info */}
            <div className="text-center">
              <h3 className="text-lg font-semibold">{qrData.fullname}</h3>
              <p className="text-sm text-muted-foreground">Operator ID: {id}</p>
            </div>

            {/* QR Code */}
            <div className="flex justify-center">
              <QRCodeCanvas
                value={JSON.stringify(qrData)}
                size={256}
                bgColor="#ffffff"
                level="H"
              />
            </div>

            {/* Vehicles Summary */}
            {qrData.vehicles.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold text-center border-t pt-4">
                  Vehicles ({qrData.vehicles.length})
                </h4>
                <div className="grid gap-3">
                  {qrData.vehicles.map((vehicle, index) => (
                    <div key={index} className="border rounded-lg p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-blue-600" />
                        <span className="font-medium">{vehicle.plateNumber}</span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="flex items-center gap-1">
                          <Car className="w-3 h-3 text-gray-500" />
                          <span>{vehicle.typeOfTricycle}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Palette className="w-3 h-3 text-gray-500" />
                          <span>{vehicle.color}</span>
                        </div>
                      </div>

                      {vehicle.driver && (
                        <div className="flex items-center gap-1 text-sm bg-green-50 p-2 rounded">
                          <User className="w-3 h-3 text-green-600" />
                          <div>
                            <div className="font-medium">{vehicle.driver.fullname}</div>
                            <div className="text-xs text-gray-600">Lic: {vehicle.driver.licenseNumber}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button className="w-full" onClick={downloadQR}>
              Download QR Code
            </Button>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
