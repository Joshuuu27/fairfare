"use client";

import { Circle, MoreVertical, Loader2, X, ChevronDown } from "lucide-react";
import { getAllLocations, getFromLocations, getToLocationsByFrom } from "@/lib/tariff-utils";
import { geocodeLocation, LOCATION_COORDINATES } from "@/lib/free-map-utils";
import { useState, useEffect, useRef } from "react";

interface ComboboxProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
}

function LocationCombobox({ value, onChange, options, placeholder, disabled, loading }: ComboboxProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync display text with external value
  useEffect(() => {
    if (!open) setQuery(value);
  }, [value, open]);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery(value); // restore if user typed but didn't pick
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [value]);

  const filtered = query.trim()
    ? options.filter(o => o.toLowerCase().includes(query.toLowerCase()))
    : options;

  const handleSelect = (loc: string) => {
    onChange(loc);
    setQuery(loc);
    setOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className={`flex items-center border-2 rounded-lg bg-background transition ${open ? "border-primary" : "border-border"} ${disabled ? "opacity-50 pointer-events-none" : ""}`}>
        <input
          ref={inputRef}
          type="text"
          className="flex-1 px-3 py-2.5 text-sm bg-transparent outline-none min-w-0 placeholder:text-muted-foreground"
          placeholder={loading ? "Loading places..." : placeholder}
          value={query}
          disabled={disabled || loading}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => { setOpen(true); if (!query) setQuery(""); }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && query.trim()) {
              // Accept typed custom value or first filtered result
              handleSelect(filtered[0] ?? query.trim());
            }
            if (e.key === "Escape") { setOpen(false); setQuery(value); }
          }}
        />
        {value && !disabled && (
          <button type="button" onClick={handleClear} className="p-1 mr-1 text-muted-foreground hover:text-foreground">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button type="button" onClick={() => { if (!disabled) { setOpen(o => !o); inputRef.current?.focus(); } }} className="p-2 text-muted-foreground">
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      {open && filtered.length > 0 && (
        <ul className="absolute z-[9999] w-full mt-1 bg-background border border-border rounded-lg shadow-lg max-h-56 overflow-y-auto">
          {filtered.slice(0, 80).map((loc) => (
            <li
              key={loc}
              onMouseDown={(e) => { e.preventDefault(); handleSelect(loc); }}
              className={`px-3 py-2 text-sm cursor-pointer hover:bg-accent ${loc === value ? "bg-accent font-semibold" : ""}`}
            >
              {loc}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface NavigationPanelProps {
  destination: string;
  setDestination: (value: string) => void;
  startingPoint: string;
  setStartingPoint: (value: string) => void;
  fare?: number | null;
  isCalculatingFare?: boolean;
  onRequestCurrentLocation?: () => void;
  isTracking?: boolean;
  onToggleTracking?: () => void;
  mapClickMode?: "from" | "to";
  onMapClickModeChange?: (mode: "from" | "to") => void;
  onStartingPointCoordsChange?: (coords: { lat: number; lng: number } | null) => void;
  onDestinationCoordsChange?: (coords: { lat: number; lng: number } | null) => void;
  currentLocationSelected?: boolean;
  currentLocationCoords?: { lat: number; lng: number } | null;
  isUsingCurrentLocation?: boolean;
}

export default function NavigationPanel({
  destination,
  setDestination,
  startingPoint,
  setStartingPoint,
  fare,
  isCalculatingFare,
  onRequestCurrentLocation,
  isTracking,
  onToggleTracking,
  mapClickMode,
  onMapClickModeChange,
  onStartingPointCoordsChange,
  onDestinationCoordsChange,
  currentLocationSelected = false,
  currentLocationCoords,
  isUsingCurrentLocation = true,
}: NavigationPanelProps) {
  const [locating, setLocating] = useState(false);
  const [locationHighlight, setLocationHighlight] = useState(false);
  const [fromLocations, setFromLocations] = useState<string[]>([]);
  const [toLocations, setToLocations] = useState<string[]>([]);
  const [allLocations, setAllLocations] = useState<string[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);

  // Load FROM locations from tariff data on mount
  useEffect(() => {
    const loadTariffLocations = async () => {
      setLoadingLocations(true);
      try {
        const [locations, destinations] = await Promise.all([
          getFromLocations(),
          getAllLocations(),
        ]);
        setFromLocations(locations);
        setAllLocations(destinations);
        console.log('[NavigationPanel] Loaded locations - FROM:', locations.length, 'ALL:', destinations.length);
        console.log('[NavigationPanel] All locations:', destinations);
      } catch (error) {
        console.error("Failed to load tariff locations:", error);
      } finally {
        setLoadingLocations(false);
      }
    };

    loadTariffLocations();
  }, []);

  // Load TO locations when FROM location changes
  useEffect(() => {
    const loadToLocations = async () => {
      if (!startingPoint) {
        setToLocations([]);
        return;
      }

      try {
        // When current location is used, show all destinations
        if (currentLocationSelected || isUsingCurrentLocation) {
          console.log('[NavigationPanel] Using current location, showing all destinations:', allLocations.length);
          setToLocations(allLocations);
          return;
        }

        // For manual FROM selections, filter by tariff FROM node
        const useAllDestinations = !fromLocations.includes(startingPoint);
        if (useAllDestinations) {
          console.log('[NavigationPanel] FROM not in tariff, showing all destinations:', allLocations.length);
          setToLocations(allLocations);
          return;
        }

        const destinations = await getToLocationsByFrom(startingPoint);
        console.log('[NavigationPanel] Filtered TO destinations for', startingPoint, ':', destinations.length);
        if (destinations.length > 0) {
          setToLocations(destinations);
        } else {
          console.log('[NavigationPanel] No destinations found, showing all:', allLocations.length);
          setToLocations(allLocations);
        }
      } catch (error) {
        console.error("Failed to load to locations:", error);
        setToLocations(allLocations);
      }
    };

    loadToLocations();
  }, [startingPoint, fromLocations, allLocations, currentLocationSelected, isUsingCurrentLocation]);

  // Resolve FROM coords — use exact LOCATION_COORDINATES first (instant), fallback to Nominatim
  useEffect(() => {
    if (!startingPoint.trim() || !onStartingPointCoordsChange) return;

    // Instant: check hardcoded coordinate map first
    const direct = LOCATION_COORDINATES[startingPoint.trim()];
    if (direct) {
      onStartingPointCoordsChange(direct);
      return;
    }

    // Async fallback: Nominatim geocoding for unknown places
    geocodeLocation(startingPoint)
      .then((coords) => { if (coords) onStartingPointCoordsChange(coords); })
      .catch(() => null);
  }, [startingPoint, onStartingPointCoordsChange]);

  // Resolve TO coords — use exact LOCATION_COORDINATES first (instant), fallback to Nominatim
  useEffect(() => {
    if (!destination.trim() || !onDestinationCoordsChange) return;

    // Instant: check hardcoded coordinate map first
    const direct = LOCATION_COORDINATES[destination.trim()];
    if (direct) {
      onDestinationCoordsChange(direct);
      return;
    }

    // Async fallback: Nominatim geocoding for unknown places
    geocodeLocation(destination)
      .then((coords) => { if (coords) onDestinationCoordsChange(coords); })
      .catch(() => null);
  }, [destination, onDestinationCoordsChange]);


  return (
    <div className="w-full md:w-96 bg-background border-r border-border flex flex-col h-full md:h-auto">
      {/* Header with menu icon */}
      <div className="p-3 md:p-4 border-b border-border flex items-center justify-between">
        {/* <Circle className="w-6 h-6 text-muted-foreground" /> */}
        <div>
          <h3 className="text-sm md:text-base font-semibold">Trip Details</h3>
        </div>
        <MoreVertical className="w-5 h-5 text-muted-foreground cursor-pointer" />
      </div>

      {/* Input Fields */}
      <div className="p-3 md:p-4 space-y-3">
        {/* Starting Point (From) */}
        <div className="space-y-2">
          <LocationCombobox
            value={startingPoint}
            onChange={setStartingPoint}
            options={fromLocations}
            placeholder="From — type or select a place"
            disabled={isTracking}
            loading={loadingLocations}
          />

          {/* Quick Action Buttons */}
          <div className="flex gap-2">
            <button
              type="button"
              className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition ${mapClickMode === 'from' ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'}`}
              onClick={() => { if (onMapClickModeChange) onMapClickModeChange('from'); }}
              title="Click map to set From location"
              disabled={isTracking}
            >
              📍 Map
            </button>
            <div className="flex-1 relative">
              <button
                type="button"
                className="w-full px-3 py-2 rounded-lg text-xs font-semibold transition bg-blue-600 text-white hover:bg-blue-700"
                onClick={() => {
                  if (onRequestCurrentLocation && !locating) {
                    setLocating(true);
                    setLocationHighlight(true);
                    onRequestCurrentLocation();
                    // Reset states after location is found
                    setTimeout(() => {
                      setLocating(false);
                      setLocationHighlight(false);
                    }, 1500);
                  }
                }}
                disabled={locating}
                title="Use my location"
              >
                {locating ? "Locating..." : "📍 Current"}
              </button>
              <p className="text-[10px] text-muted-foreground text-center mt-1">
                Click to locate
              </p>
            </div>
          </div>
        </div>

        {/* Destination (To) */}
        <div className="space-y-2">
          <LocationCombobox
            value={destination}
            onChange={setDestination}
            options={toLocations}
            placeholder={!startingPoint ? "Select FROM first" : "To — type or select a place"}
            loading={loadingLocations}
          />

          {/* Quick Action Button */}
          <button
            type="button"
            className={`w-full px-3 py-2 rounded-lg text-xs font-semibold transition ${mapClickMode === 'to' ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'}`}
            onClick={() => { if (onMapClickModeChange) onMapClickModeChange('to'); }}
            title="Click map to set To location"
          >
            📍 Click Map for Destination
          </button>
        </div>
      </div>

      {/* Divider */}
      <div className="px-3 md:px-4">
        <div className="h-1 bg-border rounded-full"></div>
      </div>

      {/* Fare Section */}
      <div className="p-3 md:p-4 flex-1 flex flex-col">
        <div className="mb-3 md:mb-4">
          <h3 className="text-base md:text-lg font-semibold text-foreground mb-2">Fare</h3>
          {isCalculatingFare ? (
            <div className="flex items-center gap-2 text-primary">
              <Loader2 className="h-5 w-5 animate-spin" />
              <p className="text-sm md:text-base font-medium">Calculating fare...</p>
            </div>
          ) : fare !== null ? (
            <p className="text-xl md:text-2xl font-bold text-primary mb-2">₱{fare}</p>
          ) : (
            <p className="text-xs md:text-sm text-muted-foreground mb-4">Enter route to see fare.</p>
          )}
        </div>
        {/* Start/Stop Tracking Button */}
        <div className="mt-auto">
          {!isUsingCurrentLocation && (
            <p className="text-xs text-muted-foreground mb-2">
              ⚠️ Only rides starting from your current location can be tracked
            </p>
          )}
          <button
            type="button"
            className={`w-full px-4 py-3 md:py-2 rounded-lg text-white font-semibold text-base md:text-sm min-h-[48px] md:min-h-[44px] ${isTracking ? 'bg-red-600 hover:bg-red-700 active:bg-red-800' : isUsingCurrentLocation ? 'bg-green-600 hover:bg-green-700 active:bg-green-800' : 'bg-gray-400 cursor-not-allowed'}`}
            onClick={() => { if (onToggleTracking && isUsingCurrentLocation) onToggleTracking(); }}
            disabled={!isUsingCurrentLocation}
          >
            {isTracking ? 'Stop Tracking' : 'Start Your Ride'}
          </button>
        </div>
      </div>
    </div>
  );
}
