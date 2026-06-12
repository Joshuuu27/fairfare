"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Header from "@/components/commuter/trip-history-header";
import { useAuthContext } from "@/app/context/AuthContext";
import { createSOSAlertViaAPI } from "@/lib/services/SOSService";
import { toast } from "react-toastify";
import { 
  AlertCircle, 
  Star, 
  AlertTriangle, 
  ThumbsUp, 
  Car, 
  User, 
  Palette, 
  CreditCard,
  Phone,
  MapPin
} from "lucide-react";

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

interface OperatorData {
  id: string;
  fullname: string;
  vehicles: Vehicle[];
}

export default function OperatorScanResultPage() {
  const params = useSearchParams();
  const encodedData = params.get("data");
  const { user } = useAuthContext();

  const [operatorData, setOperatorData] = useState<OperatorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCommendation, setShowCommendation] = useState(false);
  const [showComplaint, setShowComplaint] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [commendationText, setCommendationText] = useState("");
  const [complaintText, setComplaintText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingSOS, setIsSendingSOS] = useState(false);

  useEffect(() => {
    if (!encodedData) return;

    try {
      const decoded = JSON.parse(atob(encodedData));
      setOperatorData(decoded);
    } catch (error) {
      console.error("Error decoding operator data:", error);
      toast.error("Invalid operator data");
    } finally {
      setLoading(false);
    }
  }, [encodedData]);

  const handleSOS = async () => {
    if (!user || !operatorData) return;

    setIsSendingSOS(true);
    try {
      // Get user's location
      let latitude = 0;
      let longitude = 0;
      let address = "QR Code Scan Location";

      if (navigator.geolocation) {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            timeout: 10000,
            enableHighAccuracy: true
          });
        });
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      }

      const sosData = {
        userId: user.uid,
        userName: user.displayName || "Anonymous User",
        userEmail: user.email || "",
        userPhone: user.phoneNumber || "",
        latitude,
        longitude,
        address,
        driverId: operatorData.id, // Using operator ID as reference
        driverName: operatorData.fullname,
        vehicleType: operatorData.vehicles.length > 0 ? operatorData.vehicles[0].typeOfTricycle : "Unknown",
        plateNumber: operatorData.vehicles.length > 0 ? operatorData.vehicles[0].plateNumber : "Unknown",
        licenseNumber: operatorData.vehicles.length > 0 && operatorData.vehicles[0].driver 
          ? operatorData.vehicles[0].driver.licenseNumber 
          : "Unknown"
      };

      await createSOSAlertViaAPI(sosData);
      toast.success("SOS alert sent successfully! Help is on the way.");
    } catch (error) {
      console.error("Error sending SOS:", error);
      toast.error("Failed to send SOS alert. Please try again.");
    } finally {
      setIsSendingSOS(false);
    }
  };

  const handleCommendation = async () => {
    if (!commendationText.trim() || !selectedVehicle || !user || !operatorData) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/commendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commuterId: user.uid,
          commuterName: user.displayName || "Anonymous User",
          commuterEmail: user.email || "",
          driverId: selectedVehicle.driver?.licenseNumber || selectedVehicle.plateNumber,
          driverName: selectedVehicle.driver?.fullname || "Unassigned",
          vehicleNumber: selectedVehicle.plateNumber,
          plateNumber: selectedVehicle.plateNumber,
          rating: 5,
          comment: commendationText,
          commendationType: "operator_service",
        }),
      });

      if (response.ok) {
        toast.success("Commendation sent successfully!");
        setCommendationText("");
        setShowCommendation(false);
        setSelectedVehicle(null);
      } else {
        throw new Error("Failed to send commendation");
      }
    } catch (error) {
      console.error("Error sending commendation:", error);
      toast.error("Failed to send commendation");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplaint = async () => {
    if (!complaintText.trim() || !selectedVehicle || !user || !operatorData) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commuterId: user.uid,
          commuterName: user.displayName || "Anonymous User",
          commuterEmail: user.email || "",
          driverId: selectedVehicle.driver?.licenseNumber || selectedVehicle.plateNumber,
          driverName: selectedVehicle.driver?.fullname || "Unassigned",
          vehicleNumber: selectedVehicle.plateNumber,
          plateNumber: selectedVehicle.plateNumber,
          reportType: "operator_complaint",
          description: complaintText,
          location: "QR Code Scan Location",
        }),
      });

      if (response.ok) {
        toast.success("Report submitted successfully!");
        setComplaintText("");
        setShowComplaint(false);
        setSelectedVehicle(null);
      } else {
        throw new Error("Failed to submit report");
      }
    } catch (error) {
      console.error("Error submitting report:", error);
      toast.error("Failed to submit report");
    } finally {
      setIsSubmitting(false);
    }
  };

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

  if (!operatorData) {
    return (
      <>
        <Header />
        <main className="max-w-5xl mx-auto px-6 py-8">
          <Card>
            <CardContent className="text-center py-8">
              <p className="text-red-600">Invalid operator data</p>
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
        {/* Operator Info Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              Operator Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="text-xl font-semibold">{operatorData.fullname}</h3>
              <p className="text-sm text-gray-600">Registered Operator</p>
            </div>

            {/* Vehicles List */}
            <div className="space-y-3">
              <h4 className="font-semibold">Vehicles ({operatorData.vehicles.length})</h4>
              <div className="grid gap-3">
                {operatorData.vehicles.map((vehicle, index) => (
                  <div key={index} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-blue-600" />
                        <span className="font-medium">{vehicle.plateNumber}</span>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedVehicle(vehicle);
                            setShowCommendation(true);
                          }}
                        >
                          <ThumbsUp className="w-4 h-4 mr-1" />
                          Commend
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedVehicle(vehicle);
                            setShowComplaint(true);
                          }}
                        >
                          <AlertTriangle className="w-4 h-4 mr-1" />
                          Report
                        </Button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <Car className="w-4 h-4 text-gray-500" />
                        <span>{vehicle.typeOfTricycle}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Palette className="w-4 h-4 text-gray-500" />
                        <span>{vehicle.color}</span>
                      </div>
                    </div>

                    {vehicle.driver && (
                      <div className="flex items-center gap-2 text-sm bg-green-50 p-3 rounded">
                        <User className="w-4 h-4 text-green-600" />
                        <div>
                          <div className="font-medium">{vehicle.driver.fullname}</div>
                          <div className="text-xs text-gray-600">License: {vehicle.driver.licenseNumber}</div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SOS Button */}
        <Card>
          <CardContent className="p-6">
            <Button
              onClick={handleSOS}
              className="w-full bg-red-600 hover:bg-red-700"
              size="lg"
              disabled={isSendingSOS}
            >
              {isSendingSOS ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Sending SOS...
                </>
              ) : (
                <>
                  <AlertCircle className="w-5 h-5 mr-2" />
                  Send SOS Alert
                </>
              )}
            </Button>
            <p className="text-sm text-gray-600 mt-2 text-center">
              For emergency situations only
            </p>
          </CardContent>
        </Card>

        {/* Commendation Modal */}
        {showCommendation && selectedVehicle && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Send Commendation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600 mb-2">
                    For: {selectedVehicle.plateNumber} - {selectedVehicle.typeOfTricycle}
                  </p>
                  {selectedVehicle.driver && (
                    <p className="text-sm text-gray-600">
                      Driver: {selectedVehicle.driver.fullname}
                    </p>
                  )}
                </div>
                <textarea
                  value={commendationText}
                  onChange={(e) => setCommendationText(e.target.value)}
                  placeholder="What was good about this service?"
                  className="w-full p-3 border rounded-lg resize-none"
                  rows={4}
                />
                <div className="flex gap-2">
                  <Button
                    onClick={handleCommendation}
                    disabled={!commendationText.trim() || isSubmitting}
                    className="flex-1"
                  >
                    {isSubmitting ? "Sending..." : "Send"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowCommendation(false);
                      setCommendationText("");
                      setSelectedVehicle(null);
                    }}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Complaint Modal */}
        {showComplaint && selectedVehicle && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>File a Report</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600 mb-2">
                    For: {selectedVehicle.plateNumber} - {selectedVehicle.typeOfTricycle}
                  </p>
                  {selectedVehicle.driver && (
                    <p className="text-sm text-gray-600">
                      Driver: {selectedVehicle.driver.fullname}
                    </p>
                  )}
                </div>
                <textarea
                  value={complaintText}
                  onChange={(e) => setComplaintText(e.target.value)}
                  placeholder="Describe the issue..."
                  className="w-full p-3 border rounded-lg resize-none"
                  rows={4}
                />
                <div className="flex gap-2">
                  <Button
                    onClick={handleComplaint}
                    disabled={!complaintText.trim() || isSubmitting}
                    className="flex-1"
                  >
                    {isSubmitting ? "Submitting..." : "Submit"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowComplaint(false);
                      setComplaintText("");
                      setSelectedVehicle(null);
                    }}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </>
  );
}
