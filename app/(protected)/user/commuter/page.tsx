"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import MapComponent from "@/components/commuter/map-component"
import NavigationPanel from "@/components/commuter/navigation-panel"
import { saveTrip, completeTrip } from "@/lib/firebase-trips"
import { useAuthContext } from "@/app/context/AuthContext"
import { reverseGeocodeLocation, geocodeLocation } from "@/lib/free-map-utils"
import { findNearestFromLocation } from "@/lib/tariff-utils"

export default function Home() {
  const router = useRouter()
  const { user } = useAuthContext()
  const [destination, setDestination] = useState("")
  const [startingPoint, setStartingPoint] = useState("")
  const [destCoords, setDestCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [startCoords, setStartCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [fare, setFare] = useState<number | null>(null)
  const [isCalculatingFare, setIsCalculatingFare] = useState(false)
  const [isTracking, setIsTracking] = useState(false)
  const [isUsingCurrentLocation, setIsUsingCurrentLocation] = useState(false)
  const [mapClickMode, setMapClickMode] = useState<"from" | "to">("from")
  const tripSavedRef = useRef(false)
  const currentTripIdRef = useRef<string | null>(null)
  const originalStartingPointRef = useRef<string>("")
  const originalStartCoordsRef = useRef<{ lat: number; lng: number } | null>(null)
  const mapClickModeRef = useRef<"from" | "to">("from")
  /**
   * Helper: get the user's current location plus a human‑readable label
   * (place name / cleaned address or raw coordinates).
   */
  const getCurrentLocationWithLabel = useCallback((): Promise<{
    lat: number
    lng: number
    label: string
  }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported by your browser."))
        return
      }

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude
          const lng = pos.coords.longitude

          // Use exact GPS coordinates as the label
          resolve({ lat, lng, label: `${lat.toFixed(6)},${lng.toFixed(6)}` })
        },
        (err) => {
          reject(err)
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      )
    })
  }, [])
  
  // Keep mapClickModeRef in sync with mapClickMode
  useEffect(() => {
    mapClickModeRef.current = mapClickMode
  }, [mapClickMode])

  // Automatically get user's current location on page load
  useEffect(() => {
    // Only get location if starting point is not already set and not tracking
    if (!startingPoint && !isTracking) {
      getCurrentLocationWithLabel()
        .then(({ lat, lng, label }) => {
          setStartCoords({ lat, lng })
          setStartingPoint(label)
          setIsUsingCurrentLocation(true)
        })
        .catch((error) => {
          console.warn("Could not get user location on page load:", error)
          // Don't show alert on page load, just log it
        })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Only run once on mount
  
  // Wrapper for setStartingPoint that prevents changes during tracking
  const setStartingPointSafe = useCallback(async (value: string) => {
    if (isTracking && originalStartingPointRef.current) {
      console.log("Prevented starting point change during tracking");
      setStartingPoint(originalStartingPointRef.current);
      return;
    }
    // When user manually picks a new FROM from the dropdown, clear current-location mode
    setIsUsingCurrentLocation(false)
    setStartingPoint(value);
    
    // Find the nearest tariff FROM location for fare calculation
    if (startCoords) {
      try {
        const nearest = await findNearestFromLocation(startCoords)
        if (nearest && nearest.distance <= 5000) {
          // Use the nearest tariff node name for fare calculation
          setStartingPoint(nearest.location)
        }
      } catch (error) {
        console.warn("Could not find nearest tariff location:", error)
      }
    }
  }, [isTracking, startCoords, findNearestFromLocation]);

  const setDestinationSafe = useCallback((value: string) => {
    if (value !== destination) {
      setDestCoords(null)
    }
    setDestination(value)
    setMapClickMode("to")
  }, [destination])

  // Callback to receive fare from MapComponent
  const handleFareChange = useCallback((fareValue: number | null) => {
    setFare(fareValue)
  }, [])

  // Callback to receive fare calculating state from MapComponent
  const handleFareCalculating = useCallback((calculating: boolean) => {
    setIsCalculatingFare(calculating)
  }, [])

  // Set starting point to user's current location
  const handleRequestCurrentLocation = useCallback(() => {
    if (isTracking) {
      alert("Cannot change starting point while tracking is active.");
      return;
    }
    getCurrentLocationWithLabel()
      .then(({ lat, lng, label }) => {
        // Use actual GPS position
        setStartCoords({ lat, lng })
        setIsUsingCurrentLocation(true)
        setStartingPoint(label)
      })
      .catch(() => {
        alert("Could not get your location.")
      })
  }, [isTracking, getCurrentLocationWithLabel])

  // Set starting point or destination by clicking on the map
  const handleMapClick = useCallback((data: { lat: number; lng: number; address?: string }) => {
    const coordsOrAddress = data.address ? data.address : `${data.lat},${data.lng}`;
    const currentMode = mapClickModeRef.current; // Use ref to get latest value
    console.log("handleMapClick called with mode:", currentMode, "data:", data);
    
    if (currentMode === "from") {
      // Don't update starting point if tracking is active
      if (isTracking) {
        console.log("Tracking is active, not updating starting point");
        return;
      }
      console.log("Setting starting point:", coordsOrAddress);
      setIsUsingCurrentLocation(false)
      setStartingPoint(coordsOrAddress)
      setStartCoords({ lat: data.lat, lng: data.lng })
    } else {
      console.log("Setting destination:", coordsOrAddress);
      setDestination(coordsOrAddress)
      setDestCoords({ lat: data.lat, lng: data.lng })
    }
  }, [isTracking]) // Remove mapClickMode from dependencies, use ref instead

  // When map resolves place name from current/from or destination coords (e.g. after tracking or raw coords), update labels
  const handleStartingPointResolved = useCallback((address: string) => {
    if (isTracking) return
    // If user is using current location, keep the coordinate label and do not overwrite with reverse‑geocoded name
    if (isUsingCurrentLocation) return
    // If the current startingPoint looks like coordinates, don't replace it
    const looksLikeCoords = /^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(startingPoint || "")
    if (looksLikeCoords) return
    setStartingPoint(address)
  }, [isTracking, isUsingCurrentLocation, startingPoint])

  const handleDestinationResolved = useCallback((address: string) => {
    setDestination(address)
  }, [])

  const handleToggleTracking = useCallback(async () => {
    // If we are currently tracking, stop and complete the trip
    if (isTracking) {
      setIsTracking(false)

      if (currentTripIdRef.current) {
        const tripId = currentTripIdRef.current
        currentTripIdRef.current = null
        tripSavedRef.current = false

        // Restore original starting point/coords if they were changed
        if (
          originalStartingPointRef.current &&
          startingPoint !== originalStartingPointRef.current
        ) {
          setStartingPoint(originalStartingPointRef.current)
        }
        if (
          originalStartCoordsRef.current &&
          startCoords !== originalStartCoordsRef.current
        ) {
          setStartCoords(originalStartCoordsRef.current)
        }
        originalStartingPointRef.current = ""
        originalStartCoordsRef.current = null

        completeTrip(tripId).catch((err) => {
          console.error("Failed to complete trip:", err)
        })
      }

      return
    }

    // Starting tracking:
    // 1) Get the user's live location
    // 2) Use that as point A (startingPoint + startCoords)
    // 3) Save the trip and flip tracking on so MapComponent can live‑track
    if (!destination) {
      alert("Please set a destination before starting the trip.")
      return
    }

    // If startingPoint is selected but coords not yet resolved, geocode it now
    let resolvedStartCoords = startCoords
    if (startingPoint && !resolvedStartCoords && !isUsingCurrentLocation) {
      try {
        const resolved = await geocodeLocation(startingPoint)
        if (resolved) {
          resolvedStartCoords = resolved
          setStartCoords(resolved)
        }
      } catch (_) { /* ignore */ }
    }

    // If the user already selected a FROM location manually, use it directly
    // without overriding it with the current GPS location
    const effectiveStartCoords = resolvedStartCoords
    if (effectiveStartCoords && startingPoint) {
      const fromLat = effectiveStartCoords.lat
      const fromLng = effectiveStartCoords.lng
      const fromLabel = startingPoint

      originalStartingPointRef.current = fromLabel
      originalStartCoordsRef.current = { lat: fromLat, lng: fromLng }


      const saveAndStart = async () => {
        if (user) {
          tripSavedRef.current = true
          try {
            const tripId = await saveTrip(
              fromLabel,
              { lat: fromLat, lng: fromLng },
              destination || "",
              destCoords,
              fare,
              user.uid
            )
            if (tripId) currentTripIdRef.current = tripId
          } catch (saveErr: any) {
            tripSavedRef.current = false
            const msg = saveErr?.message || String(saveErr)
            if (msg.includes("User not authenticated")) {
              alert("Tracking started. Trip could not be saved — please sign in to save trip history.")
            } else {
              alert("Tracking started. Trip could not be saved to history.")
            }
          }
        }
        setIsTracking(true)
      }

      saveAndStart()
      return
    }

    // No FROM selected — fall back to current GPS location
    let gotLocation = false
    getCurrentLocationWithLabel()
      .then(({ lat, lng, label }) => {
        gotLocation = true
        setStartCoords({ lat, lng })
        setStartingPoint(label)

        originalStartingPointRef.current = label
        originalStartCoordsRef.current = { lat, lng }

        if (user) {
          tripSavedRef.current = true
          return saveTrip(
            label || "",
            { lat, lng },
            destination || "",
            destCoords,
            fare,
            user.uid
          ).catch((saveErr) => {
            tripSavedRef.current = false
            throw saveErr
          })
        }
        return null
      })
      .then((tripId) => {
        if (tripId) {
          currentTripIdRef.current = tripId
        }
        setIsTracking(true)
      })
      .catch((err) => {
        console.error("Failed to start tracking / save trip:", err)
        tripSavedRef.current = false
        const msg = err?.message || String(err)
        if (gotLocation) {
          setIsTracking(true)
          if (msg.includes("User not authenticated")) {
            alert("Tracking started. Trip could not be saved — please sign in to save trip history.")
          } else if (msg.includes("permission") || msg.includes("PERMISSION_DENIED")) {
            alert("Tracking started. Trip could not be saved. Check Firebase Console → Firestore → Rules and add rules to allow writes to the 'trips' collection for authenticated users.")
          } else {
            alert("Tracking started. Trip could not be saved to history.")
          }
        } else {
          if (msg.includes("geolocation") || msg.includes("location") || err?.code === 1) {
            alert("Could not get your location. Please allow location access and try again.")
          } else if (msg.includes("not supported")) {
            alert("Location services are not supported by your browser.")
          } else {
            alert("Could not start tracking. Please try again.")
          }
        }
      })
  }, [
    isTracking,
    destination,
    destCoords,
    fare,
    startingPoint,
    startCoords,
    getCurrentLocationWithLabel,
    user,
  ])

  return (
    <div className="flex flex-col md:flex-row min-h-[100dvh] h-[100dvh] md:h-screen w-full max-w-[100vw] bg-background relative overflow-hidden">
      {/* Left Panel - Hidden on mobile, visible on desktop */}
      <div className="hidden md:block">
        {/* Back Button */}
        <div className="p-4 border-b border-border">
          <Button
            variant="outline"
            onClick={() => router.push('/user')}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Button>
        </div>
        
        <NavigationPanel
          destination={destination}
          setDestination={setDestinationSafe}
          startingPoint={startingPoint}
          setStartingPoint={setStartingPointSafe}
          fare={fare}
          isCalculatingFare={isCalculatingFare}
          onRequestCurrentLocation={handleRequestCurrentLocation}
          isTracking={isTracking}
          onToggleTracking={handleToggleTracking}
          mapClickMode={mapClickMode}
          onMapClickModeChange={setMapClickMode}
          onStartingPointCoordsChange={setStartCoords}
          onDestinationCoordsChange={setDestCoords}
          currentLocationSelected={isUsingCurrentLocation}
          currentLocationCoords={startCoords}
          isUsingCurrentLocation={isUsingCurrentLocation}
        />
      </div>

      {/* Right Panel - Map - on mobile add padding-bottom so map is visible above the bottom sheet */}
      <div className="flex-1 relative z-0 isolate w-full min-h-0 md:h-auto md:min-h-full pb-80 md:pb-0">
        {/* Back Button - Mobile only */}
        <div className="md:hidden absolute top-4 left-2 z-[99999]">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push('/user')}
            className="bg-background/95 backdrop-blur-md border-border shadow-lg hover:bg-background"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </div>
        
        <MapComponent
          startingPoint={startingPoint}
          destination={destination}
          startCoords={startCoords}
          destCoords={destCoords}
          onFareChange={handleFareChange}
          onFareCalculating={handleFareCalculating}
          onMapClick={handleMapClick}
          onStartingPointResolved={handleStartingPointResolved}
          onDestinationResolved={handleDestinationResolved}
          startTracking={isTracking}
          isUsingCurrentLocation={isUsingCurrentLocation}
        />
      </div>

      {/* Mobile Panel - Bottom sheet with safe-area so it fits above home indicator */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-[9999] bg-background border-t border-border shadow-lg max-h-[70vh] overflow-y-auto pwa-bottom-safe pwa-mobile-sheet">
        <NavigationPanel
          destination={destination}
          setDestination={setDestinationSafe}
          startingPoint={startingPoint}
          setStartingPoint={setStartingPointSafe}
          fare={fare}
          isCalculatingFare={isCalculatingFare}
          onRequestCurrentLocation={handleRequestCurrentLocation}
          isTracking={isTracking}
          onToggleTracking={handleToggleTracking}
          mapClickMode={mapClickMode}
          onMapClickModeChange={setMapClickMode}
          onStartingPointCoordsChange={setStartCoords}
          onDestinationCoordsChange={setDestCoords}
          currentLocationSelected={isUsingCurrentLocation}
          currentLocationCoords={startCoords}
          isUsingCurrentLocation={isUsingCurrentLocation}
        />
      </div>
    </div>
  )
}
