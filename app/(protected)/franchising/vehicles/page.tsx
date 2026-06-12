"use client";

import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/franchising/franchising-header";
import { DataTable } from "@/components/common/data-table";
import { SearchBar } from "@/components/common/SearchBar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { toast } from "react-toastify";
import {
  createVehicleColumns,
  OperatorVehicle,
} from "./vehicle-columns";
import {
  ViewReportsModal,
  ViewCommendationsModal,
} from "./view-driver-details-modals";
import { EditVehicleModal } from "./edit-vehicle-modal";
import { DeleteVehicleModal } from "./delete-vehicle-modal";
import { FranchiseRenewalHistoryModal } from "./franchise-renewal-history-modal";

const VehiclesPage = () => {
  const [vehicles, setVehicles] = useState<OperatorVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [isReportsOpen, setIsReportsOpen] = useState(false);
  const [isCommendationsOpen, setIsCommendationsOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isRenewalHistoryOpen, setIsRenewalHistoryOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<OperatorVehicle | null>(
    null
  );
  const [searchText, setSearchText] = useState("");
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState<string>("all");
  const hasFetched = useRef(false);

  const filteredVehicles = useMemo(() => {
    let list = vehicles;
    const q = searchText.trim().toLowerCase();
    if (q) {
      list = list.filter((v) => {
        const plate = String(v.plateNumber ?? "").toLowerCase();
        const driver = String(v.assignedDriverName ?? "").toLowerCase();
        const operator = String(v.operatorName ?? "").toLowerCase();
        const body = String(v.bodyNumber ?? "").toLowerCase();
        const franchise = String(v.franchiseNumber ?? "").toLowerCase();
        const type = String(v.vehicleType ?? "").toLowerCase();
        return plate.includes(q) || driver.includes(q) || operator.includes(q) || body.includes(q) || franchise.includes(q) || type.includes(q);
      });
    }
    if (vehicleTypeFilter !== "all") {
      list = list.filter((v) => String(v.vehicleType ?? "").toLowerCase() === vehicleTypeFilter.toLowerCase());
    }
    return list;
  }, [vehicles, searchText, vehicleTypeFilter]);

  const fetchAllVehicles = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/vehicles");
      if (!res.ok) throw new Error("Failed to fetch vehicles");

      let vehiclesData = await res.json();

      // Fetch license numbers and operator names for each vehicle
      const vehiclesWithDetails = await Promise.all(
        vehiclesData.map(async (vehicle: OperatorVehicle) => {
          let driverLicenseNumber = "N/A";
          let operatorName = "N/A";

          if (vehicle.assignedDriverId) {
            try {
              const profileRes = await fetch(`/api/drivers/${vehicle.assignedDriverId}/full-profile`);
              if (profileRes.ok) {
                const profileData = await profileRes.json();
                driverLicenseNumber = profileData?.license?.licenseNumber || "N/A";
              }
            } catch (error) {
              console.error("Error fetching license:", error);
            }
          }

          // Fetch operator name if operatorId exists
          if (vehicle.operatorId) {
            try {
              const operatorRes = await fetch(`/api/operators/${vehicle.operatorId}`);
              if (operatorRes.ok) {
                const operatorData = await operatorRes.json();
                operatorName = operatorData?.displayName || operatorData?.name || "N/A";
              }
            } catch (error) {
              console.error("Error fetching operator:", error);
            }
          }

          return {
            ...vehicle,
            driverLicenseNumber,
            operatorName,
          };
        })
      );

      setVehicles(vehiclesWithDetails);
    } catch (error) {
      console.error("Error fetching vehicles:", error);
      toast.error("Failed to load vehicles");
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasFetched.current) {
      hasFetched.current = true;
      fetchAllVehicles();
    }
  }, [fetchAllVehicles]);

  const handleViewReports = (vehicle: OperatorVehicle) => {
    setSelectedVehicle(vehicle);
    setIsReportsOpen(true);
  };

  const handleViewCommendations = (vehicle: OperatorVehicle) => {
    setSelectedVehicle(vehicle);
    setIsCommendationsOpen(true);
  };

  const handleEdit = (vehicle: OperatorVehicle) => {
    setSelectedVehicle(vehicle);
    setIsEditOpen(true);
  };

  const handleDelete = (vehicle: OperatorVehicle) => {
    setSelectedVehicle(vehicle);
    setIsDeleteOpen(true);
  };

  const handleViewRenewalHistory = (vehicle: OperatorVehicle) => {
    setSelectedVehicle(vehicle);
    setIsRenewalHistoryOpen(true);
  };

  const columns = createVehicleColumns({
    onViewReports: handleViewReports,
    onViewCommendations: handleViewCommendations,
    onEdit: handleEdit,
    onDelete: handleDelete,
    onViewRenewalHistory: handleViewRenewalHistory,
  });

  return (
    <>
      <Header />

      {/* Content */}
      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        {/* Vehicles Table Card */}
        <Card>
          <CardHeader>
            <CardTitle>All Assigned Vehicles</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center space-y-2">
                  <div className="inline-block">
                    <div className="animate-spin">
                      <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    </div>
                  </div>
                  <p className="text-gray-500">Loading vehicles...</p>
                </div>
              </div>
            ) : vehicles.length > 0 ? (
              <DataTable
                columns={columns}
                data={filteredVehicles}
                showOrderNumbers={true}
                rowsPerPage={10}
                showPagination={true}
                showColumnFilter={false}
                showColumnToggle={true}
                extraToolbarContent={
                  <>
                    <SearchBar
                      value={searchText}
                      onChange={setSearchText}
                      placeholder="Search plate, driver, operator, body #, franchise..."
                    />
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="h-8 text-sm">
                          {vehicleTypeFilter === "all" ? "Vehicle Type" : `Type: ${vehicleTypeFilter}`}
                          <ChevronDown className="ml-2 h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="min-w-[140px]">
                        <DropdownMenuItem onClick={() => setVehicleTypeFilter("all")} className="cursor-pointer">
                          All types
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setVehicleTypeFilter("Baobao")} className="cursor-pointer">
                          Baobao
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setVehicleTypeFilter("Tricycle")} className="cursor-pointer">
                          Tricycle
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setVehicleTypeFilter("Other")} className="cursor-pointer">
                          Other
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </>
                }
                emptyMessage={
                  searchText.trim() || vehicleTypeFilter !== "all"
                    ? "No vehicles match your filters or search."
                    : "No vehicles assigned yet."
                }
              />
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No vehicles assigned yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* View Reports Modal */}
      <ViewReportsModal
        isOpen={isReportsOpen}
        onClose={() => {
          setIsReportsOpen(false);
          setSelectedVehicle(null);
        }}
        driverId={selectedVehicle?.assignedDriverId}
        driverName={selectedVehicle?.assignedDriverName}
      />

      {/* View Commendations Modal */}
      <ViewCommendationsModal
        isOpen={isCommendationsOpen}
        onClose={() => {
          setIsCommendationsOpen(false);
          setSelectedVehicle(null);
        }}
        driverId={selectedVehicle?.assignedDriverId}
        driverName={selectedVehicle?.assignedDriverName}
      />

      {/* Edit Vehicle Modal */}
      <EditVehicleModal
        vehicle={selectedVehicle}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onUpdated={fetchAllVehicles}
      />

      {/* Delete Vehicle Modal */}
      <DeleteVehicleModal
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false);
          setSelectedVehicle(null);
        }}
        vehicle={selectedVehicle}
        onDeleted={fetchAllVehicles}
      />

      {/* Franchise Renewal History Modal */}
      <FranchiseRenewalHistoryModal
        isOpen={isRenewalHistoryOpen}
        onClose={() => {
          setIsRenewalHistoryOpen(false);
          setSelectedVehicle(null);
        }}
        vehicle={selectedVehicle}
      />
    </>
  );
};

export default VehiclesPage;
