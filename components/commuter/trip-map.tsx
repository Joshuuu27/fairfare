'use client';

import { useEffect, useRef, useState } from 'react';
import { loadLeaflet, getDrivingRoute } from '@/lib/free-map-utils';
import { Loader2, Play, Pause, RotateCcw, ZoomIn } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TripMapProps {
  fromCoords: { lat: number; lng: number };
  toCoords: { lat: number; lng: number };
  fromAddress: string;
  toAddress: string;
  enablePlayback?: boolean;
}

const SPEED_OPTIONS = [
  { label: '1×', ms: 60 },
  { label: '2×', ms: 25 },
  { label: '4×', ms: 8 },
];

export default function TripMap({ fromCoords, toCoords, fromAddress, toAddress, enablePlayback = false }: TripMapProps) {
  const mapInstanceRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);
  const mountedRef = useRef(true);
  const initializingRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [canPlay, setCanPlay] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(0);
  const speedIdxRef = useRef(0);
  const [mapElement, setMapElement] = useState<HTMLDivElement | null>(null);

  const routePathRef = useRef<any[]>([]);
  const animationRef = useRef<number | null>(null);
  const markerRef = useRef<any>(null);
  const trailLineRef = useRef<any>(null);
  const isPlayingRef = useRef(false);
  const currentIndexRef = useRef(0);
  // How many steps between camera pans (less = smoother follow, more = less lag)
  const panEveryRef = useRef(5);

  const stopAnimation = () => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  };

  const resetToOverview = () => {
    const map = mapInstanceRef.current;
    const L = leafletRef.current;
    const path = routePathRef.current;
    if (!map || !L || path.length === 0) return;
    const bounds = L.latLngBounds(path.map((p: any) => [p.lat, p.lng]));
    map.flyToBounds(bounds, { padding: [50, 50], maxZoom: 15, animate: true, duration: 1 });
  };

  const startAnimation = (fromIndex: number = 0) => {
    if (!mapInstanceRef.current || !leafletRef.current || routePathRef.current.length === 0) return;

    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    const path = routePathRef.current;

    if (animationRef.current) cancelAnimationFrame(animationRef.current);

    // Remove old marker and trail
    if (markerRef.current) { markerRef.current.remove(); markerRef.current = null; }
    if (trailLineRef.current) { trailLineRef.current.remove(); trailLineRef.current = null; }

    const startPt = path[fromIndex];

    // Orange trail (grows as marker moves)
    const trail = L.polyline([[startPt.lat, startPt.lng]], {
      color: '#f97316',
      weight: 5,
      opacity: 0.9,
    }).addTo(map);
    trailLineRef.current = trail;

    // Moving marker — vehicle dot
    const marker = L.circleMarker([startPt.lat, startPt.lng], {
      radius: 9,
      color: '#ffffff',
      weight: 3,
      fillColor: '#f97316',
      fillOpacity: 1,
      zIndexOffset: 1000,
    }).addTo(map).bindTooltip('🚗', {
      permanent: true,
      direction: 'top',
      className: 'bg-transparent border-none shadow-none text-base leading-none',
      offset: [0, -6],
    });

    markerRef.current = marker;
    currentIndexRef.current = fromIndex;
    isPlayingRef.current = true;
    setIsPlaying(true);

    // Fly into FROM first, then begin moving
    map.flyTo([startPt.lat, startPt.lng], 16, { animate: true, duration: 1.2 });

    let lastTime = performance.now();
    let stepsSincePan = 0;

    const animate = (currentTime: number) => {
      if (!isPlayingRef.current) return;

      const speed = SPEED_OPTIONS[speedIdxRef.current].ms;

      if (currentTime - lastTime >= speed) {
        const idx = currentIndexRef.current;
        if (idx < path.length) {
          const pt = path[idx];
          marker.setLatLng([pt.lat, pt.lng]);

          // Grow the orange trail
          const trailCoords = path.slice(0, idx + 1).map((p: any) => [p.lat, p.lng]);
          trail.setLatLngs(trailCoords);

          currentIndexRef.current = idx + 1;
          setProgress(Math.round((idx / (path.length - 1)) * 100));
          lastTime = currentTime;
          stepsSincePan++;

          // Pan camera to follow the marker every N steps
          if (stepsSincePan >= panEveryRef.current) {
            map.panTo([pt.lat, pt.lng], { animate: true, duration: 0.4, noMoveStart: true });
            stepsSincePan = 0;
          }
        } else {
          // Reached destination — zoom out to show full route
          setProgress(100);
          stopAnimation();
          currentIndexRef.current = path.length;
          setTimeout(resetToOverview, 600);
          return;
        }
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    // Small delay so flyTo can start before animation begins
    setTimeout(() => {
      if (isPlayingRef.current) {
        animationRef.current = requestAnimationFrame(animate);
      }
    }, 300);
  };

  const handlePlayPause = () => {
    if (isPlayingRef.current) {
      stopAnimation();
    } else {
      const finished = currentIndexRef.current >= routePathRef.current.length;
      if (finished || progress === 100) {
        currentIndexRef.current = 0;
        setProgress(0);
        if (trailLineRef.current) { trailLineRef.current.remove(); trailLineRef.current = null; }
      }
      startAnimation(currentIndexRef.current);
    }
  };

  const handleRestart = () => {
    stopAnimation();
    currentIndexRef.current = 0;
    setProgress(0);
    if (markerRef.current) { markerRef.current.remove(); markerRef.current = null; }
    if (trailLineRef.current) { trailLineRef.current.remove(); trailLineRef.current = null; }
    resetToOverview();
  };

  const handleSpeedToggle = () => {
    const next = (speedIdx + 1) % SPEED_OPTIONS.length;
    speedIdxRef.current = next;
    setSpeedIdx(next);
  };

  useEffect(() => {
    mountedRef.current = true;

    const initializeMap = async () => {
      // Prevent multiple initializations
      if (initializingRef.current) return;
      initializingRef.current = true;

      try {
        // Wait a bit to ensure DOM is stable
        await new Promise(resolve => setTimeout(resolve, 200));

        // Check if component is still mounted
        if (!mountedRef.current) {
          initializingRef.current = false;
          return;
        }

        // Check if ref is still valid and element is in DOM with parent
        if (!mapElement || !document.body.contains(mapElement) || !mapElement.parentNode) {
          initializingRef.current = false;
          return;
        }

        setLoading(true);
        const L = await loadLeaflet();
        leafletRef.current = L;

        // Check again after async load
        if (!mountedRef.current || !mapElement || !document.body.contains(mapElement) || !mapElement.parentNode) {
          initializingRef.current = false;
          return;
        }

        if (mapInstanceRef.current) {
          try {
            mapInstanceRef.current.remove();
          } catch (e) {
            // Ignore cleanup errors
          }
          mapInstanceRef.current = null;
        }

        // Final check before creating map
        if (!mountedRef.current || !mapElement || !document.body.contains(mapElement) || !mapElement.parentNode) {
          initializingRef.current = false;
          return;
        }

        let map;
        try {
          map = L.map(mapElement, {
            center: [fromCoords.lat, fromCoords.lng],
            zoom: 13,
            zoomControl: true,
            attributionControl: false,
          });
        } catch (mapError) {
          console.error('Failed to create map:', mapError);
          if (mountedRef.current) setLoading(false);
          initializingRef.current = false;
          return;
        }
        mapInstanceRef.current = map;

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);

        // FROM marker (blue)
        L.circleMarker([fromCoords.lat, fromCoords.lng], {
          radius: 11, color: '#ffffff', weight: 2.5, fillColor: '#2563eb', fillOpacity: 1,
        }).addTo(map).bindTooltip(`📍 ${fromAddress}`, {
          permanent: false, direction: 'top', className: 'text-xs font-semibold',
        });

        // TO marker (red)
        L.circleMarker([toCoords.lat, toCoords.lng], {
          radius: 11, color: '#ffffff', weight: 2.5, fillColor: '#dc2626', fillOpacity: 1,
        }).addTo(map).bindTooltip(`🏁 ${toAddress}`, {
          permanent: false, direction: 'top', className: 'text-xs font-semibold',
        });

        // Fetch driving route
        let route = await getDrivingRoute(fromCoords, toCoords).catch(() => null);
        if (!route) {
          await new Promise(r => setTimeout(r, 1000));
          route = await getDrivingRoute(fromCoords, toCoords).catch(() => null);
        }

        let path: { lat: number; lng: number }[];
        if (route?.path?.length) {
          path = [fromCoords, ...route.path.slice(1, -1), toCoords];
        } else {
          path = [fromCoords, toCoords];
        }

        routePathRef.current = path;

        // Full route line (light blue, behind the orange trail)
        L.polyline(
          path.map(p => [p.lat, p.lng]),
          route?.path?.length
            ? { color: '#93c5fd', weight: 5, opacity: 0.7 }
            : { color: '#93c5fd', weight: 4, opacity: 0.6, dashArray: '10, 8' }
        ).addTo(map);

        // Fit to show full route overview
        const bounds = L.latLngBounds(path.map(p => [p.lat, p.lng]));
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });

        // Adjust pan sensitivity: more points = pan less often
        panEveryRef.current = Math.max(3, Math.floor(path.length / 30));

        setTimeout(() => { 
          if (mountedRef.current && mapInstanceRef.current) {
            try {
              mapInstanceRef.current.invalidateSize();
            } catch (e) {
              // Ignore invalidateSize errors
            }
          }
        }, 150);
        if (mountedRef.current) {
          setLoading(false);
          setCanPlay(true);
        }
      } catch (err) {
        console.error('TripMap init error:', err);
        if (mountedRef.current) setLoading(false);
      } finally {
        initializingRef.current = false;
      }
    };

    if (mapElement && mapElement.parentNode && !initializingRef.current) {
      initializeMap();
    }

    return () => {
      mountedRef.current = false;
      initializingRef.current = false;
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (mapInstanceRef.current) { 
        try {
          mapInstanceRef.current.remove();
        } catch (e) {
          // Ignore cleanup errors
        }
        mapInstanceRef.current = null; 
      }
    };
  }, [fromCoords, toCoords, fromAddress, toAddress, mapElement]);

  const isDone = progress === 100;

  return (
    <div className="relative w-full rounded-xl overflow-hidden border border-border bg-muted isolate" style={{ height: 420 }}>
      <div ref={setMapElement} style={{ width: '100%', height: '100%' }} />

      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="text-xs text-muted-foreground">Loading route…</span>
        </div>
      )}

      {enablePlayback && canPlay && !loading && (
        <div className="absolute bottom-0 left-0 right-0 z-[1000] bg-gradient-to-t from-black/80 via-black/50 to-transparent px-4 pt-8 pb-3 flex flex-col gap-2.5">

          {/* FROM → TO label */}
          <div className="flex items-center gap-1.5 text-white text-xs">
            <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
            <span className="truncate max-w-[40%] font-medium">{fromAddress}</span>
            <span className="mx-1 text-white/50">→</span>
            <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
            <span className="truncate max-w-[40%] font-medium">{toAddress}</span>
          </div>

          {/* Progress bar (clickable scrub) */}
          <div className="w-full bg-white/20 rounded-full h-2 cursor-pointer" onClick={(e) => {
            const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
            const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const idx = Math.floor(pct * (routePathRef.current.length - 1));
            stopAnimation();
            currentIndexRef.current = idx;
            setProgress(Math.round(pct * 100));
            if (trailLineRef.current && leafletRef.current) {
              const trail = routePathRef.current.slice(0, idx + 1).map((p: any) => [p.lat, p.lng]);
              trailLineRef.current.setLatLngs(trail);
            }
            if (markerRef.current && routePathRef.current[idx]) {
              const pt = routePathRef.current[idx];
              markerRef.current.setLatLng([pt.lat, pt.lng]);
              mapInstanceRef.current?.panTo([pt.lat, pt.lng], { animate: true, duration: 0.3 });
            }
          }}>
            <div
              className="bg-orange-400 h-2 rounded-full transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between gap-2">
            {/* Restart */}
            <Button
              size="sm" variant="ghost"
              onClick={handleRestart}
              className="h-8 w-8 p-0 text-white hover:bg-white/20"
              title="Restart"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>

            {/* Play / Pause */}
            <Button
              size="sm"
              onClick={handlePlayPause}
              className="gap-1.5 bg-orange-500 hover:bg-orange-600 text-white h-8 px-4 font-semibold"
            >
              {isPlaying ? (
                <><Pause className="h-3.5 w-3.5" /> Pause</>
              ) : isDone ? (
                <><RotateCcw className="h-3.5 w-3.5" /> Replay</>
              ) : (
                <><Play className="h-3.5 w-3.5" /> Play Trip</>
              )}
            </Button>

            {/* Speed toggle */}
            <Button
              size="sm" variant="ghost"
              onClick={handleSpeedToggle}
              className="h-8 px-2 text-white hover:bg-white/20 font-bold text-xs"
              title="Change speed"
            >
              {SPEED_OPTIONS[speedIdx].label}
            </Button>

            {/* Overview button */}
            <Button
              size="sm" variant="ghost"
              onClick={resetToOverview}
              className="h-8 w-8 p-0 text-white hover:bg-white/20"
              title="Show full route"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
