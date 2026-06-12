"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { lookupTariffFare, getDefaultFare } from "@/lib/tariff-utils";
import {
  Coordinates,
  formatCoordinates,
  geocodeLocation,
  getDrivingRoute,
  haversineDistanceKm,
  loadLeaflet,
  parseCoordinates,
  reverseGeocodeLocation,
} from "@/lib/free-map-utils";

const DEFAULT_CENTER: Coordinates = { lat: 6.9551, lng: 126.2166 };

interface MapComponentProps {
  startingPoint: string;
  destination: string;
  startCoords?: Coordinates | null;
  destCoords?: Coordinates | null;
  onFareChange?: (fare: number | null) => void;
  onFareCalculating?: (isCalculating: boolean) => void;
  onMapClick?: (data: { lat: number; lng: number; address?: string }) => void;
  onStartingPointResolved?: (address: string) => void;
  onDestinationResolved?: (address: string) => void;
  startTracking?: boolean;
  isUsingCurrentLocation?: boolean;
}

export default function MapComponent({
  startingPoint,
  destination,
  startCoords,
  destCoords,
  onFareChange,
  onFareCalculating,
  onMapClick,
  onStartingPointResolved,
  onDestinationResolved,
  startTracking,
  isUsingCurrentLocation = true,
}: MapComponentProps) {
  const [mapError, setMapError] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const leafletRef = useRef<any>(null);
  const originMarker = useRef<any>(null);
  const destinationMarker = useRef<any>(null);
  const currentLocationMarker = useRef<any>(null);
  const routeLine = useRef<any>(null);
  const trackingLine = useRef<any>(null);
  const trackingMarker = useRef<any>(null);
  const destinationBoundary = useRef<any>(null);
  const watchId = useRef<number | null>(null);
  const onMapClickRef = useRef(onMapClick);
  const originalStartCoordsRef = useRef<Coordinates | null>(null);
  const lastResolvedStartKeyRef = useRef("");
  const lastResolvedDestKeyRef = useRef("");

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    let mounted = true;

    loadLeaflet()
      .then((L) => {
        if (!mounted || !mapRef.current || mapInstance.current) return;

        leafletRef.current = L;
        mapInstance.current = L.map(mapRef.current, {
          center: [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng],
          zoom: 14,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        }).addTo(mapInstance.current);

        mapInstance.current.on("click", async (event: any) => {
          const coords = { lat: event.latlng.lat, lng: event.latlng.lng };
          const address = await reverseGeocodeLocation(coords).catch(() => null);
          onMapClickRef.current?.({ ...coords, address: address || undefined });
        });

        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              const coords = {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
              };
              mapInstance.current.setView([coords.lat, coords.lng], 16);
              currentLocationMarker.current = L.circleMarker([coords.lat, coords.lng], {
                radius: 9,
                color: "#ffffff",
                weight: 2,
                fillColor: "#ef4444",
                fillOpacity: 1,
              })
                .addTo(mapInstance.current)
                .bindPopup("You are here");
            },
            () => undefined,
            { enableHighAccuracy: true, timeout: 5000 }
          );
        }
      })
      .catch((error) => setMapError(error instanceof Error ? error.message : "Map failed to load"));

    return () => {
      mounted = false;
      if (watchId.current != null) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  const resolveCoordinates = useCallback(
    async (label: string, coords?: Coordinates | null) => {
      if (coords?.lat && coords?.lng) return coords;
      const parsed = parseCoordinates(label);
      if (parsed) return parsed;
      return geocodeLocation(label);
    },
    []
  );

  const upsertCircleMarker = useCallback(
    (markerRef: MutableRefObject<any>, coords: Coordinates | null | undefined, color: string, popup: string) => {
      const L = leafletRef.current;
      const map = mapInstance.current;
      if (!L || !map) return;

      if (!coords?.lat || !coords?.lng) {
        markerRef.current?.remove();
        markerRef.current = null;
        return;
      }

      if (!markerRef.current) {
        markerRef.current = L.circleMarker([coords.lat, coords.lng], {
          radius: 9,
          color: "#ffffff",
          weight: 2,
          fillColor: color,
          fillOpacity: 1,
        }).addTo(map);
      } else {
        markerRef.current.setLatLng([coords.lat, coords.lng]);
      }

      // Remove existing tooltip if any
      if (markerRef.current.getTooltip()) {
        markerRef.current.unbindTooltip();
      }

      // Extract plain text from popup HTML for the tooltip
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = popup;
      const plainText = tempDiv.textContent || tempDiv.innerText || '';

      // Add permanent tooltip with the place name
      markerRef.current.bindTooltip(plainText, {
        permanent: true,
        direction: 'top',
        className: 'custom-map-label',
        offset: [0, -10]
      });

      // Also keep popup for additional info on click
      markerRef.current.bindPopup(popup);
    },
    []
  );

  useEffect(() => {
    upsertCircleMarker(originMarker, startCoords, "#2563eb", `<strong>From:</strong><br/>${startingPoint || "Starting Point"}`);
  }, [startCoords, startingPoint, upsertCircleMarker]);

  // Pan map to startCoords when they change
  useEffect(() => {
    const map = mapInstance.current;
    if (!map || !startCoords || !startCoords.lat || !startCoords.lng) return;

    map.flyTo([startCoords.lat, startCoords.lng], 16, {
      animate: true,
      duration: 1.5
    });
  }, [startCoords]);

  useEffect(() => {
    upsertCircleMarker(destinationMarker, destCoords, "#dc2626", `<strong>To:</strong><br/>${destination || "Destination"}`);

    const L = leafletRef.current;
    const map = mapInstance.current;
    if (!L || !map) return;
    destinationBoundary.current?.remove();
    destinationBoundary.current = null;
    if (destCoords?.lat && destCoords?.lng) {
      destinationBoundary.current = L.circle([destCoords.lat, destCoords.lng], {
        radius: 180,
        color: "#dc2626",
        weight: 2,
        fillColor: "#dc2626",
        fillOpacity: 0.12,
      }).addTo(map);
    }
  }, [destCoords, destination, upsertCircleMarker]);

  useEffect(() => {
    if (!startCoords || !onStartingPointResolved || !parseCoordinates(startingPoint)) return;
    const key = formatCoordinates(startCoords);
    if (lastResolvedStartKeyRef.current === key) return;

    reverseGeocodeLocation(startCoords)
      .then((address) => {
        if (address) {
          lastResolvedStartKeyRef.current = key;
          onStartingPointResolved(address);
        }
      })
      .catch(() => undefined);
  }, [startCoords, startingPoint, onStartingPointResolved]);

  useEffect(() => {
    if (!destCoords || !onDestinationResolved || !parseCoordinates(destination)) return;
    const key = formatCoordinates(destCoords);
    if (lastResolvedDestKeyRef.current === key) return;

    reverseGeocodeLocation(destCoords)
      .then((address) => {
        if (address) {
          lastResolvedDestKeyRef.current = key;
          onDestinationResolved(address);
        }
      })
      .catch(() => undefined);
  }, [destCoords, destination, onDestinationResolved]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapInstance.current;
    if (!L || !map) return;

    if (!startingPoint || !destination) {
      routeLine.current?.remove();
      routeLine.current = null;
      onFareChange?.(null);
      onFareCalculating?.(false);
      return;
    }

    let cancelled = false;
    onFareCalculating?.(true);

    // Prefer exact pin coords over geocoding — this ensures the route anchors to the markers
    const originCoordsPromise = startCoords
      ? Promise.resolve(startCoords)
      : resolveCoordinates(startingPoint, null);

    const targetCoordsPromise = destCoords
      ? Promise.resolve(destCoords)
      : resolveCoordinates(destination, null);

    Promise.all([originCoordsPromise, targetCoordsPromise])
      .then(async ([origin, target]) => {
        if (cancelled || !origin || !target) throw new Error("Route coordinates unavailable");

        // Try OSRM with one retry on failure
        let route = await getDrivingRoute(origin, target).catch(() => null);
        if (!route) {
          await new Promise(r => setTimeout(r, 1000));
          route = await getDrivingRoute(origin, target).catch(() => null);
        }

        let path: Coordinates[];
        if (route?.path?.length) {
          // Snap the route endpoints exactly to the FROM/TO pin positions
          path = [origin, ...route.path.slice(1, -1), target];
        } else {
          // Fallback: straight dashed line between pins
          path = [origin, target];
        }

        const distanceKm = route?.distanceKm || haversineDistanceKm(origin, target);

        routeLine.current?.remove();
        routeLine.current = L.polyline(
          path.map((point) => [point.lat, point.lng]),
          route?.path?.length
            ? { color: "#2563eb", weight: 5, opacity: 0.85 }
            : { color: "#2563eb", weight: 4, opacity: 0.7, dashArray: "10, 8" }
        ).addTo(map);

        const bounds = L.latLngBounds(path.map((point) => [point.lat, point.lng]));
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 16 });

        const tariffFare = await lookupTariffFare(
          startingPoint,
          destination,
          startCoords || origin,
          destCoords || target
        ).catch(() => null);

        onFareChange?.(Math.round(tariffFare ?? getDefaultFare(distanceKm)));
        onFareCalculating?.(false);
      })
      .catch((error) => {
        console.warn("Free map route failed:", error);
        routeLine.current?.remove();
        routeLine.current = null;
        onFareChange?.(null);
        onFareCalculating?.(false);
      });

    return () => {
      cancelled = true;
    };
  }, [startingPoint, destination, startCoords, destCoords, resolveCoordinates, onFareChange, onFareCalculating]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapInstance.current;
    if (!L || !map || typeof window === "undefined" || !navigator.geolocation) return;

    if (!startTracking) {
      if (watchId.current != null) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
      trackingMarker.current?.remove();
      trackingLine.current?.remove();
      trackingMarker.current = null;
      trackingLine.current = null;
      originalStartCoordsRef.current = null;
      return;
    }

    if (watchId.current != null) return;
    originalStartCoordsRef.current = startCoords || null;
    const trackingPath: [number, number][] = [];

    // Step 1: Immediately fly the camera to the FROM location at a close zoom
    const fromCoords = startCoords || DEFAULT_CENTER;
    map.flyTo([fromCoords.lat, fromCoords.lng], 17, { animate: true, duration: 1.2 });

    // Create tracking line (user's path)
    trackingLine.current = L.polyline(trackingPath, { color: "#f97316", weight: 5, opacity: 0.9 }).addTo(map);
    
    // Add tracking marker
    trackingMarker.current = L.circleMarker([fromCoords.lat, fromCoords.lng], {
      radius: 9,
      color: "#ffffff",
      weight: 2.5,
      fillColor: "#f97316",
      fillOpacity: 1,
    }).addTo(map).bindTooltip("You", {
      permanent: true,
      direction: "top",
      className: "bg-orange-500 text-white text-xs font-bold border-none px-1 rounded",
      offset: [0, -10],
    });

    // Step 2: If destination is set, draw a dashed line to destination
    if (destCoords) {
      const destPath = [[fromCoords.lat, fromCoords.lng], [destCoords.lat, destCoords.lng]] as [number, number][];
      trackingLine.current = L.polyline(destPath, { 
        color: "#2563eb", 
        weight: 4, 
        opacity: 0.5, 
        dashArray: "10, 10" 
      }).addTo(map);
    }

    // Step 3: Only use GPS tracking if using current location
    // Otherwise, do not start tracking for custom FROM locations
    if (isUsingCurrentLocation) {
      watchId.current = navigator.geolocation.watchPosition(
        (position) => {
          const coords: [number, number] = [position.coords.latitude, position.coords.longitude];
          trackingPath.push(coords);
          
          // Update tracking line (user's actual path)
          if (trackingLine.current) {
            trackingLine.current.setLatLngs(trackingPath);
          }
          
          trackingMarker.current.setLatLng(coords);
          
          // Smoothly pan to keep the tracking marker centered
          map.panTo(coords, { animate: true, duration: 0.5 });
        },
        (error) => console.warn("watchPosition error", error),
        { enableHighAccuracy: true, maximumAge: 1000 }
      );
    }
  }, [startTracking, startCoords, destCoords, isUsingCurrentLocation]);

  if (mapError) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-100 rounded-xl border border-slate-200 min-h-[400px]">
        <div className="text-center px-6 py-8 max-w-md">
          <p className="font-semibold text-slate-800 mb-2">Map failed to load</p>
          <p className="text-sm text-slate-600">{mapError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 relative overflow-hidden w-full h-full">
      <div ref={mapRef} className="absolute inset-0 w-full h-full" style={{ minHeight: 400 }} />
    </div>
  );
}
