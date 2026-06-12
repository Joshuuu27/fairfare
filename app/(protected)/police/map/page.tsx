"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle, CheckCircle2, Clock, Crosshair, List, Loader2, Mail, MapPin, Phone, Users, Zap } from "lucide-react";
import { toast } from "react-toastify";
import Header from "@/components/police/police-header";
import { LoadingScreen } from "@/components/common/loading-component";
import { useSOSAlertContext } from "@/app/context/SOSAlertContext";
import { SOSAlert, updateSOSAlertStatusViaAPI } from "@/lib/services/SOSService";
import { loadLeaflet } from "@/lib/free-map-utils";

const DEFAULT_CENTER = { lat: 6.9551, lng: 126.2166 };

function isNewAlert(alertId: string, newAlertIds: Set<string>, alertAges: Map<string, number>): boolean {
  return newAlertIds.has(alertId) && (alertAges.get(alertId) || 0) < 60;
}

function markerColorForStatus(status: string): string {
  if (status === "active") return "#dc2626";
  if (status === "resolved") return "#16a34a";
  return "#6b7280";
}

export default function MapPage() {
  const { setHasNewAlert: setContextHasNewAlert } = useSOSAlertContext();
  const [alerts, setAlerts] = useState<SOSAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAlert, setSelectedAlert] = useState<SOSAlert | null>(null);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<"active" | "resolved" | "cancelled">("active");
  const [isUpdating, setIsUpdating] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [liveTracking, setLiveTracking] = useState(true);
  const [autoScanToNewAlerts, setAutoScanToNewAlerts] = useState(true);
  const [hasNewAlert, setHasNewAlert] = useState(false);
  const [newAlertIds, setNewAlertIds] = useState<Set<string>>(new Set());
  const [alertAges, setAlertAges] = useState<Map<string, number>>(new Map());
  const [lastNewAlertLocation, setLastNewAlertLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isScanningToNewAlert, setIsScanningToNewAlert] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapInitializing, setMapInitializing] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [tracingAlert, setTracingAlert] = useState<SOSAlert | null>(null);
  const [tracingOfficer, setTracingOfficer] = useState<any | null>(null);
  const [showAlertList, setShowAlertList] = useState(false);
  const [isMarkingDone, setIsMarkingDone] = useState(false);

  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const pulseIntervalsRef = useRef<NodeJS.Timeout[]>([]);
  const previousAlertsRef = useRef<SOSAlert[]>([]);
  const alarmIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const openAlertDialog = useCallback((alert: SOSAlert) => {
    setSelectedAlert(alert);
    setNewStatus(alert.status === "active" || alert.status === "resolved" || alert.status === "cancelled" ? alert.status : "active");
    setIsStatusDialogOpen(true);
  }, []);

  useEffect(() => {
    // Wait until data has loaded so the map div is actually in the DOM
    if (loading) return;
    if (mapInstanceRef.current) return; // already initialized

    let mounted = true;

    const initializeMap = async () => {
      try {
        setMapInitializing(true);

        // Small wait for the container to paint
        await new Promise(resolve => setTimeout(resolve, 100));

        if (!mounted || !mapRef.current) {
          setMapInitializing(false);
          return;
        }

        const L = await loadLeaflet();

        if (!mounted || !mapRef.current || mapInstanceRef.current) {
          setMapInitializing(false);
          return;
        }

        leafletRef.current = L;
        mapInstanceRef.current = L.map(mapRef.current, {
          center: [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng],
          zoom: 13,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        }).addTo(mapInstanceRef.current);

        setTimeout(() => mapInstanceRef.current?.invalidateSize(), 100);
        setTimeout(() => mapInstanceRef.current?.invalidateSize(), 400);

        setMapInitializing(false);
      } catch (error) {
        console.error("Map initialization error:", error);
        setMapError(error instanceof Error ? error.message : "Map failed to load");
        setMapInitializing(false);
      }
    };

    initializeMap();

    return () => {
      mounted = false;
      pulseIntervalsRef.current.forEach(clearInterval);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [loading]);

  const handleTraceOfficer = useCallback((officer: any) => {
    setTracingOfficer(officer);
    setTracingAlert(null);
    setShowAlertList(false);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(
        [officer.lastLocation.latitude, officer.lastLocation.longitude],
        17, { animate: true, duration: 1.5 }
      );
    }
  }, []);

  const handleCancelTraceOfficer = useCallback(() => {
    setTracingOfficer(null);
    const map = mapInstanceRef.current;
    if (!map) return;
    map.flyTo([DEFAULT_CENTER.lat, DEFAULT_CENTER.lng], 13, { animate: true });
  }, []);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    if (!L || !map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];
    pulseIntervalsRef.current.forEach(clearInterval);
    pulseIntervalsRef.current = [];

    const bounds: [number, number][] = [];

    // SOS alert markers
    const activeAlerts = alerts.filter((alert) => String(alert?.status) === "active");
    activeAlerts.forEach((alert) => {
      const position: [number, number] = [alert.latitude, alert.longitude];
      const color = markerColorForStatus(alert.status);
      const isNew = isNewAlert(alert.id, newAlertIds, alertAges);

      const pulse = L.circle(position, {
        radius: isNew ? 100 : 70,
        color,
        weight: isNew ? 3 : 2,
        fillColor: color,
        fillOpacity: isNew ? 0.22 : 0.14,
      }).addTo(map);

      let radius = isNew ? 80 : 55;
      let growing = true;
      const pulseInterval = setInterval(() => {
        radius += growing ? 4 : -4;
        if (radius >= (isNew ? 140 : 100)) growing = false;
        if (radius <= (isNew ? 70 : 45)) growing = true;
        pulse.setRadius(radius);
      }, 120);
      pulseIntervalsRef.current.push(pulseInterval);

      const marker = L.circleMarker(position, {
        radius: isNew ? 13 : 10,
        color: "#ffffff",
        weight: isNew ? 4 : 3,
        fillColor: isNew ? "#ff0000" : color,
        fillOpacity: 1,
      })
        .addTo(map)
        .bindPopup(`<strong>${alert.userName}</strong><br/>${alert.status}${isNew ? " (NEW)" : ""}`);

      marker.on("click", () => openAlertDialog(alert));
      markersRef.current.push(pulse, marker);
      bounds.push(position);
    });

    // Police officer markers (always visible alongside SOS alerts)
    users
      .filter(u => u.role === "police" && u.lastLocation?.latitude && u.lastLocation?.longitude)
      .forEach((officer) => {
        const pos: [number, number] = [officer.lastLocation.latitude, officer.lastLocation.longitude];
        const pm = L.circleMarker(pos, {
          radius: 9, color: "#ffffff", weight: 2.5, fillColor: "#3b82f6", fillOpacity: 1,
        }).addTo(map).bindTooltip(
          `👮 ${officer.displayName || officer.email}`,
          { permanent: false, direction: "top", className: "text-xs font-semibold" }
        );
        pm.on("click", () => handleTraceOfficer(officer));
        markersRef.current.push(pm);
      });

    if (bounds.length === 1) {
      map.setView(bounds[0], 16);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    } else {
      map.setView([DEFAULT_CENTER.lat, DEFAULT_CENTER.lng], 13);
    }
  }, [alerts, newAlertIds, alertAges, openAlertDialog, users, handleTraceOfficer]);

  const fetchAlerts = useCallback(async (noCache = false) => {
    try {
      const url = noCache ? `/api/police/sos-alerts?_=${Date.now()}` : "/api/police/sos-alerts";
      const response = await fetch(url, noCache ? { cache: "no-store", credentials: "include" } : {});
      if (!response.ok) throw new Error("Failed to fetch alerts");
      const data = (await response.json()) as SOSAlert[];

      const now = new Date();
      const currentAlertAges = new Map<string, number>();
      data.forEach((alert) => {
        const alertTime = new Date(alert.timestamp);
        currentAlertAges.set(alert.id, Math.floor((now.getTime() - alertTime.getTime()) / 1000));
      });
      setAlertAges(currentAlertAges);

      const previousAlertIds = new Set(previousAlertsRef.current.map((alert) => alert.id));
      const oneMinuteAgo = new Date(now.getTime() - 60_000);
      const actualNewAlerts = data.filter((alert) => new Date(alert.timestamp) > oneMinuteAgo && !previousAlertIds.has(alert.id));

      const nextNewAlertIds = new Set<string>();
      data.forEach((alert) => {
        if ((currentAlertAges.get(alert.id) || 0) < 60) nextNewAlertIds.add(alert.id);
      });
      setNewAlertIds(nextNewAlertIds);

      if (actualNewAlerts.length > 0) {
        setHasNewAlert(true);
        setContextHasNewAlert(true);
        setLastNewAlertLocation({
          lat: actualNewAlerts[0].latitude,
          lng: actualNewAlerts[0].longitude,
        });
        toast.error(`NEW SOS ALERT: ${actualNewAlerts.length} emergency alert${actualNewAlerts.length > 1 ? "s" : ""}`);
      }

      setAlerts(data);
      previousAlertsRef.current = data;
    } catch (error) {
      console.error("Error fetching SOS alerts:", error);
      toast.error("Failed to load SOS alerts");
    } finally {
      setLoading(false);
    }
  }, [setContextHasNewAlert]);

  const fetchUsers = useCallback(async (noCache = false) => {
    try {
      setLoadingUsers(true);
      const url = noCache ? `/api/police/users?_=${Date.now()}` : "/api/police/users";
      const response = await fetch(url, noCache ? { cache: "no-store", credentials: "include" } : {});
      if (!response.ok) throw new Error("Failed to fetch users");
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to load users");
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  const stopAlarm = useCallback(() => {
    if (alarmIntervalRef.current) clearInterval(alarmIntervalRef.current);
    setHasNewAlert(false);
    setContextHasNewAlert(false);
    document.title = "SOS Alerts";
  }, [setContextHasNewAlert]);

  const handleTrace = useCallback((alert: SOSAlert) => {
    setTracingAlert(alert);
    setTracingOfficer(null);
    setShowAlertList(false);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([alert.latitude, alert.longitude], 17, { animate: true, duration: 1.5 });
    }
  }, []);

  const handleCancelTrace = useCallback(() => {
    setTracingAlert(null);
    const map = mapInstanceRef.current;
    const L = leafletRef.current;
    if (!map) return;
    const active = alerts.filter(a => String(a.status) === 'active');
    if (active.length > 1 && L) {
      map.flyToBounds(L.latLngBounds(active.map(a => [a.latitude, a.longitude])), { padding: [60, 60], maxZoom: 15, animate: true, duration: 1 });
    } else if (active.length === 1) {
      map.flyTo([active[0].latitude, active[0].longitude], 14, { animate: true });
    } else {
      map.flyTo([DEFAULT_CENTER.lat, DEFAULT_CENTER.lng], 13, { animate: true });
    }
  }, [alerts]);

  const handleMarkDone = useCallback(async () => {
    if (!tracingAlert) return;
    setIsMarkingDone(true);
    try {
      await updateSOSAlertStatusViaAPI(tracingAlert.id, 'resolved');
      const updated = alerts.map(a => a.id === tracingAlert.id ? { ...a, status: 'resolved' as const } : a);
      setAlerts(updated);
      toast.success(`Alert for ${tracingAlert.userName} marked as resolved`);
      setTracingAlert(null);
      const map = mapInstanceRef.current;
      const L = leafletRef.current;
      if (!map) return;
      const remaining = updated.filter(a => String(a.status) === 'active');
      if (remaining.length > 1 && L) {
        map.flyToBounds(L.latLngBounds(remaining.map(a => [a.latitude, a.longitude])), { padding: [60, 60], maxZoom: 15 });
      } else if (remaining.length === 1) {
        map.flyTo([remaining[0].latitude, remaining[0].longitude], 14);
      } else {
        map.flyTo([DEFAULT_CENTER.lat, DEFAULT_CENTER.lng], 13);
      }
    } catch {
      toast.error('Failed to mark alert as done');
    } finally {
      setIsMarkingDone(false);
    }
  }, [tracingAlert, alerts]);

  useEffect(() => {
    fetchAlerts();
    fetchUsers(); // always load for police overlay
    const pollMs = liveTracking ? 2000 : autoRefresh ? 10000 : 0;
    if (!pollMs) return;
    const interval = setInterval(() => {
      fetchAlerts();
      fetchUsers();
    }, pollMs);
    return () => clearInterval(interval);
  }, [autoRefresh, liveTracking, fetchAlerts, fetchUsers]);

  useEffect(() => {
    if (!hasNewAlert) return;

    let blink = true;
    alarmIntervalRef.current = setInterval(() => {
      blink = !blink;
      document.title = blink ? "NEW SOS ALERT!" : "SOS Alerts";
    }, 500);

    const timeout = setTimeout(() => {
      stopAlarm();
    }, 60000);

    return () => {
      clearTimeout(timeout);
      if (alarmIntervalRef.current) clearInterval(alarmIntervalRef.current);
      document.title = "SOS Alerts";
    };
  }, [hasNewAlert, stopAlarm]);

  useEffect(() => {
    if (!lastNewAlertLocation || !mapInstanceRef.current || !autoScanToNewAlerts) return;
    setIsScanningToNewAlert(true);
    mapInstanceRef.current.setView([lastNewAlertLocation.lat, lastNewAlertLocation.lng], 16);
    const timeout = setTimeout(() => setIsScanningToNewAlert(false), 2000);
    return () => clearTimeout(timeout);
  }, [lastNewAlertLocation, autoScanToNewAlerts]);

  const manualScanToNewAlert = () => {
    const activeAlerts = alerts.filter((alert) => String(alert?.status) === "active");
    const target = activeAlerts.find((alert) => isNewAlert(alert.id, newAlertIds, alertAges)) || activeAlerts[0];
    if (!target || !mapInstanceRef.current) {
      toast.info("No active alerts to scan to");
      return;
    }

    setIsScanningToNewAlert(true);
    mapInstanceRef.current.setView([target.latitude, target.longitude], 16);
    setTimeout(() => setIsScanningToNewAlert(false), 2000);
  };

  const handleStatusUpdate = async () => {
    if (!selectedAlert) return;
    try {
      setIsUpdating(true);
      await updateSOSAlertStatusViaAPI(selectedAlert.id, newStatus);
      setAlerts((previous) =>
        previous.map((alert) =>
          alert.id === selectedAlert.id ? { ...alert, status: newStatus } : alert
        )
      );
      toast.success("Alert status updated successfully");
      setSelectedAlert(null);
      setIsStatusDialogOpen(false);
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error(error instanceof Error ? error.message : "Failed to update alert status");
    } finally {
      setIsUpdating(false);
    }
  };

  const openMapLocation = (latitude: number, longitude: number) => {
    window.open(`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=18/${latitude}/${longitude}`, "_blank");
  };

  if (loading) {
    return (
      <>
        <Header />
        <LoadingScreen />
      </>
    );
  }

  const activeAlerts = alerts.filter((alert) => String(alert?.status) === "active");
  const activeCount = activeAlerts.length;
  const policeWithLocations = users.filter(u => u.role === "police" && u.lastLocation?.latitude && u.lastLocation?.longitude);

  return (
    <>
      <Header />
      <div className="flex flex-col max-w-5xl mx-auto" style={{ height: 'calc(100vh - 4rem)' }}>
        <div className="flex flex-none justify-between items-center gap-4 px-4 py-3 bg-white border-b border-gray-200">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-gray-900">SOS &amp; Police Map</h1>
            <span className="text-gray-600 text-sm">{activeCount} active alert{activeCount !== 1 ? "s" : ""} · {policeWithLocations.length} officer{policeWithLocations.length !== 1 ? "s" : ""} on map</span>
            {activeCount > 0 && (
              <div className="flex items-center gap-2 px-2 py-1 bg-red-50 border border-red-200 rounded text-red-700 text-sm font-medium">
                <AlertTriangle className="w-4 h-4" />
                {activeCount} active
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {liveTracking && (
              <span className="flex items-center gap-1.5 px-2 py-1 rounded bg-red-100 text-red-700 text-xs font-semibold animate-pulse">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                Live
              </span>
            )}
            {hasNewAlert && (
              <Button onClick={stopAlarm} variant="destructive" size="sm" className="animate-pulse">
                Stop Alarm
              </Button>
            )}
            <Button onClick={manualScanToNewAlert} variant="outline" size="sm" disabled={isScanningToNewAlert}>
              <Crosshair className="w-3 h-3 mr-1" />
              {isScanningToNewAlert ? "Scanning..." : "Scan to Alert"}
            </Button>
            <Button variant={autoScanToNewAlerts ? "default" : "outline"} onClick={() => setAutoScanToNewAlerts(!autoScanToNewAlerts)} size="sm">
              {autoScanToNewAlerts ? "Auto-scan ON" : "Auto-scan OFF"}
            </Button>
            <Button variant={liveTracking ? "default" : "outline"} onClick={() => setLiveTracking(!liveTracking)} size="sm">
              {liveTracking ? "Live tracking ON" : "Live tracking OFF"}
            </Button>
            <Button variant={!liveTracking && autoRefresh ? "default" : "outline"} onClick={() => setAutoRefresh(!autoRefresh)} size="sm">
              {autoRefresh ? "Auto-refresh ON" : "Auto-refresh OFF"}
            </Button>
            <Button variant={showAlertList ? "default" : "outline"} onClick={() => setShowAlertList(v => !v)} size="sm">
              <List className="w-3 h-3 mr-1" />
              {showAlertList ? "Hide List" : "Alert List"}
            </Button>
            <Button onClick={() => { fetchAlerts(true); fetchUsers(true); }} size="sm">Refresh</Button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden" style={{ minHeight: 0 }}>

          {/* Alert list sidebar */}
          {showAlertList && (
            <div className="w-72 flex-none flex flex-col overflow-hidden bg-white border-r border-gray-200">
              <div className="px-3 py-2.5 border-b border-gray-100 bg-gray-50">
                <h2 className="text-sm font-semibold text-gray-700">Active Alerts ({activeCount})</h2>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {activeCount === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-6">No active alerts</p>
                ) : (
                  activeAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-3 rounded-lg border transition-colors ${
                        tracingAlert?.id === alert.id
                          ? 'border-blue-400 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1 mb-1">
                        <span className="font-semibold text-sm text-gray-900 truncate">{alert.userName}</span>
                        {isNewAlert(alert.id, newAlertIds, alertAges) && (
                          <span className="text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded font-bold shrink-0">NEW</span>
                        )}
                      </div>
                      {alert.address && (
                        <p className="text-xs text-gray-500 mb-1 line-clamp-2">{alert.address}</p>
                      )}
                      <p className="text-xs text-gray-400 mb-2">
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </p>
                      <button
                        onClick={() => handleTrace(alert)}
                        className={`w-full py-1.5 rounded text-xs font-semibold transition-colors ${
                          tracingAlert?.id === alert.id
                            ? 'bg-blue-600 text-white cursor-default'
                            : 'bg-red-600 hover:bg-red-700 text-white'
                        }`}
                      >
                        {tracingAlert?.id === alert.id ? '📍 Tracing…' : '📍 Trace Location'}
                      </button>
                    </div>
                  ))
                )}

                {/* Police Officers section */}
                {policeWithLocations.length > 0 && (
                  <>
                    <div className="pt-3 pb-1 border-t border-gray-100">
                      <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">👮 Police Officers ({policeWithLocations.length})</p>
                    </div>
                    {policeWithLocations.map((officer, idx) => (
                      <div
                        key={officer.id || officer.email || idx}
                        className={`p-3 rounded-lg border transition-colors ${
                          tracingOfficer?.email === officer.email
                            ? 'border-blue-400 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300 bg-white'
                        }`}
                      >
                        <span className="font-semibold text-sm text-gray-900 truncate block">{officer.displayName || officer.email}</span>
                        {officer.lastLocationTimestamp && (
                          <p className="text-xs text-gray-400 mb-2">Last seen: {new Date(officer.lastLocationTimestamp).toLocaleTimeString()}</p>
                        )}
                        <button
                          onClick={() => handleTraceOfficer(officer)}
                          className={`w-full py-1.5 rounded text-xs font-semibold transition-colors ${
                            tracingOfficer?.email === officer.email
                              ? 'bg-blue-600 text-white cursor-default'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                        >
                          {tracingOfficer?.email === officer.email ? '👮 Tracing…' : '👮 Trace Officer'}
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Map */}
          <div className="flex-1 relative bg-gray-100">
            <div ref={mapRef} className="absolute inset-0" style={{ height: '100%', width: '100%', zIndex: 1 }} />
            {mapInitializing && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-0">
                <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
              </div>
            )}

            <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-3 space-y-2 z-[500]">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Map Legend</h3>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-500 rounded-full border-2 border-white" />
                <span className="text-xs text-gray-600">SOS alert</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-blue-500 rounded-full border-2 border-white" />
                <span className="text-xs text-gray-600">Police officer</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Clock className="w-3 h-3" />
                <span>New alerts shown for 1 minute</span>
              </div>
            </div>

            {newAlertIds.size > 0 && (
              <div className="absolute top-4 left-4 bg-red-600 text-white rounded-lg shadow-lg px-3 py-2 z-[500] animate-pulse">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  <span className="text-sm font-bold">{newAlertIds.size} New Alert{newAlertIds.size > 1 ? "s" : ""}</span>
                </div>
              </div>
            )}

            {isScanningToNewAlert && (
              <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-blue-600 text-white rounded-lg shadow-lg px-4 py-3 z-[500]">
                <span className="text-sm font-bold">Scanning to alert location...</span>
              </div>
            )}

            {mapError && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-200/80 text-gray-700 z-[500]">
                {mapError}
              </div>
            )}

            {activeCount === 0 && !mapError && !tracingAlert && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-white/90 rounded-lg shadow text-sm text-gray-600 z-[500]">
                {alerts.length === 0 ? "No SOS alerts yet." : "No active SOS alerts. Resolved alerts are removed from the map."}
              </div>
            )}


            {/* Trace mode overlay card */}
            {tracingAlert && (
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-full max-w-sm px-4 z-[1000]">
                <div className="bg-white rounded-xl shadow-2xl border border-red-200 overflow-hidden">
                  {/* Header */}
                  <div className="flex items-center justify-between px-4 py-2.5 bg-red-600">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                      <span className="text-sm font-bold text-white">Tracing Alert</span>
                    </div>
                    <button onClick={handleCancelTrace} className="text-white/80 hover:text-white text-lg leading-none">
                      ✕
                    </button>
                  </div>
                  {/* Details */}
                  <div className="px-4 py-3 space-y-0.5">
                    <p className="font-semibold text-gray-900">{tracingAlert.userName}</p>
                    {tracingAlert.userEmail && (
                      <p className="text-xs text-gray-500">{tracingAlert.userEmail}</p>
                    )}
                    {tracingAlert.address && (
                      <p className="text-xs text-gray-500 mt-1">{tracingAlert.address}</p>
                    )}
                    <p className="text-xs text-gray-400">
                      {tracingAlert.latitude.toFixed(6)}, {tracingAlert.longitude.toFixed(6)}
                    </p>
                  </div>
                  {/* Actions */}
                  <div className="flex gap-2 px-4 pb-4">
                    <button
                      onClick={handleMarkDone}
                      disabled={isMarkingDone}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white rounded-lg text-sm font-semibold transition-colors"
                    >
                      {isMarkingDone
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <CheckCircle2 className="w-3.5 h-3.5" />}
                      {isMarkingDone ? 'Marking…' : 'Mark as Done'}
                    </button>
                    <button
                      onClick={handleCancelTrace}
                      className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors"
                    >
                      Back to Map
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Officer trace overlay */}
            {tracingOfficer && (
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-full max-w-sm px-4 z-[1000]">
                <div className="bg-white rounded-xl shadow-2xl border border-blue-200 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-blue-600">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                      <span className="text-sm font-bold text-white">👮 Tracking Officer</span>
                    </div>
                    <button onClick={handleCancelTraceOfficer} className="text-white/80 hover:text-white text-lg leading-none">✕</button>
                  </div>
                  <div className="px-4 py-3 space-y-0.5">
                    <p className="font-semibold text-gray-900">{tracingOfficer.displayName || tracingOfficer.email}</p>
                    {tracingOfficer.lastLocationTimestamp && (
                      <p className="text-xs text-gray-500">Last seen: {new Date(tracingOfficer.lastLocationTimestamp).toLocaleString()}</p>
                    )}
                    <p className="text-xs text-gray-400">
                      {tracingOfficer.lastLocation.latitude.toFixed(6)}, {tracingOfficer.lastLocation.longitude.toFixed(6)}
                    </p>
                  </div>
                  <div className="px-4 pb-4">
                    <button
                      onClick={handleCancelTraceOfficer}
                      className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors"
                    >
                      Back to Map
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              SOS Emergency Alert Details
            </DialogTitle>
          </DialogHeader>

          {selectedAlert && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-sm text-gray-600">User Name</p>
                  <p className="font-semibold">{selectedAlert.userName}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gray-500" />
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-semibold text-sm">{selectedAlert.userEmail}</p>
                  </div>
                </div>
              </div>

              {selectedAlert.userPhone && (
                <div className="p-3 bg-slate-50 rounded-lg flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gray-500" />
                  <div>
                    <p className="text-sm text-gray-600">Phone</p>
                    <p className="font-semibold">{selectedAlert.userPhone}</p>
                  </div>
                </div>
              )}

              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                  <div className="grow">
                    <p className="text-sm font-medium text-blue-900">Location</p>
                    <p className="text-sm text-blue-700 mt-1">{selectedAlert.address || "Coordinates detected"}</p>
                    <p className="text-xs text-blue-600 mt-1">
                      Lat: {selectedAlert.latitude.toFixed(6)}, Lon: {selectedAlert.longitude.toFixed(6)}
                    </p>
                    <Button size="sm" variant="outline" className="mt-2" onClick={() => openMapLocation(selectedAlert.latitude, selectedAlert.longitude)}>
                      Open in OpenStreetMap
                    </Button>
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t pt-4">
                <label className="text-sm font-medium">Update Status</label>
                <Select value={newStatus || "active"} onValueChange={(value: "active" | "resolved" | "cancelled") => setNewStatus(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsStatusDialogOpen(false)} disabled={isUpdating}>
              Close
            </Button>
            <Button type="button" onClick={handleStatusUpdate} disabled={isUpdating}>
              {isUpdating ? "Updating..." : "Update Status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
