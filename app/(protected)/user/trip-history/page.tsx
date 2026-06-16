'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Calendar, ChevronRight, PhilippinePeso, Clock, Navigation2, Loader2 } from 'lucide-react';
import { SearchBar } from "@/components/common/SearchBar";
import TripHistoryCard from '@/components/commuter/trip-history-card';
import Header from '@/components/commuter/trip-history-header';
import TripDetailsModal from '@/components/commuter/trip-details-modal';
import { getUserTrips } from '@/lib/firebase-trips';
import { LOCATION_ALIASES, reverseGeocodeLocation } from '@/lib/free-map-utils';

interface Trip {
  id: string;
  from: string;
  to: string;
  date: string;
  duration?: string;
  distance?: string;
  status: 'completed' | 'ongoing' | 'upcoming';
  fare?: number | null;
  startedAt?: number;
  fromCoords?: { lat: number; lng: number } | null;
  toCoords?: { lat: number; lng: number } | null;
}

const SAMPLE_TRIPS: Trip[] = [
  {
    id: '1',
    from: 'Barangay Central (City Hall)',
    to: 'Dahican Beach',
    date: 'Nov 12, 2024',
    duration: '12 minutes',
    distance: '5.2 km',
    status: 'completed',
    fromCoords: { lat: 6.9551, lng: 126.2166 },
    toCoords: { lat: 6.9333, lng: 126.2333 },
  },
  {
    id: '2',
    from: 'Matiao (Prk. Riverside)',
    to: 'Barangay Central (Public Market)',
    date: 'Nov 08, 2024',
    duration: '8 minutes',
    distance: '3.1 km',
    status: 'completed',
    fromCoords: { lat: 6.9450, lng: 126.2250 },
    toCoords: { lat: 6.9551, lng: 126.2166 },
  },
  {
    id: '3',
    from: 'Badas Terminal',
    to: 'Dahican (Botona Beach)',
    date: 'Nov 01, 2024',
    duration: '15 minutes',
    distance: '6.8 km',
    status: 'completed',
    fromCoords: { lat: 6.9650, lng: 126.2100 },
    toCoords: { lat: 6.9333, lng: 126.2333 },
  },
  {
    id: '4',
    from: 'Macambol',
    to: 'Barangay Central (City Hall)',
    date: 'Oct 28, 2024',
    duration: '35 minutes',
    distance: '18 km',
    status: 'completed',
    fromCoords: { lat: 6.9800, lng: 126.2500 },
    toCoords: { lat: 6.9551, lng: 126.2166 },
  },
  {
    id: '5',
    from: 'Tamisan Elementary School',
    to: 'Matiao',
    date: 'Oct 20, 2024',
    duration: '20 minutes',
    distance: '10 km',
    status: 'completed',
    fromCoords: { lat: 6.8360, lng: 126.2943 },
    toCoords: { lat: 6.9450, lng: 126.2250 },
  },
  {
    id: '6',
    from: 'Dahican (Amihan sa Dahican)',
    to: 'Sainz',
    date: 'Oct 15, 2024',
    duration: '10 minutes',
    distance: '4.4 km',
    status: 'completed',
    fromCoords: { lat: 6.9333, lng: 126.2333 },
    toCoords: { lat: 6.9700, lng: 126.2000 },
  },
];

export default function HistoryPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const fetchTrips = async () => {
      try {
        setLoading(true);
        const fbTrips = await getUserTrips();

        if (!fbTrips || fbTrips.length === 0) {
          setTrips([]);
          setLoading(false);
          return;
        }

        // First pass: map trips with raw addresses so the list shows immediately
        const rawTrips = fbTrips.map((fbTrip: any) => {
          const createdAt = fbTrip.createdAt?.toDate?.() || new Date(fbTrip.createdAt);
          return {
            id: fbTrip.id,
            from: fbTrip.fromAddress || '',
            to: fbTrip.toAddress || '',
            date: createdAt.toLocaleString(),
            duration: fbTrip.duration,
            distance: fbTrip.distance,
            status: fbTrip.status || 'completed',
            fare: fbTrip.fare,
            startedAt: fbTrip.startedAt,
            fromCoords: fbTrip.fromCoords || null,
            toCoords: fbTrip.toCoords || null,
          };
        });
        setTrips(rawTrips);
        setLoading(false);

        // Second pass: geocode ONE AT A TIME with a delay to avoid rate limiting
        const resolvedTrips = [...rawTrips];
        for (let i = 0; i < fbTrips.length; i++) {
          const fbTrip = fbTrips[i];

          // Add 1.1s delay between requests to respect Nominatim rate limit
          if (i > 0) await new Promise(resolve => setTimeout(resolve, 1100));

          const fromName = await convertLocationIdToName(fbTrip.fromAddress, fbTrip.fromCoords);
          
          // Another delay before the second geocode call
          await new Promise(resolve => setTimeout(resolve, 1100));
          
          const toName = await convertLocationIdToName(fbTrip.toAddress, fbTrip.toCoords);

          resolvedTrips[i] = { ...resolvedTrips[i], from: fromName, to: toName };
          // Update state after each trip is resolved so UI updates progressively
          setTrips([...resolvedTrips]);
        }
      } catch (error) {
        console.error('Failed to fetch trips:', error);
        setTrips([]);
        setLoading(false);
      }
    };

    fetchTrips();
  }, []);

  const filteredTrips = trips.filter((trip) =>
    trip.from.toLowerCase().includes(searchQuery.toLowerCase()) ||
    trip.to.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleViewDetails = (trip: Trip) => {
    setSelectedTrip(trip);
    setIsModalOpen(true);
  };

  // localStorage cache helpers — once resolved, a name is stored permanently
  const getGeoCache = (lat: number, lng: number): string | null => {
    try {
      return localStorage.getItem(`geo_${lat.toFixed(6)}_${lng.toFixed(6)}`);
    } catch { return null; }
  };

  const setGeoCache = (lat: number, lng: number, name: string): void => {
    try {
      localStorage.setItem(`geo_${lat.toFixed(6)}_${lng.toFixed(6)}`, name);
    } catch { /* ignore */ }
  };

  // Helper function to convert location ID or coordinates to place name
  const convertLocationIdToName = async (address: string | undefined, coords: { lat: number; lng: number } | null | undefined): Promise<string> => {
    if (!address) return 'Unknown location';
    
    const normalizedAddress = address.toLowerCase().trim();
    
    // Check if this is a location ID in the aliases
    if (LOCATION_ALIASES[normalizedAddress]) {
      return LOCATION_ALIASES[normalizedAddress][0];
    }
    
    // Check if address looks like coordinates (contains numbers, decimals, commas)
    const coordinateRegex = /^-?\d+\.?\d*,\s*-?\d+\.?\d*$/;
    if (coordinateRegex.test(address)) {
      const parts = address.split(',').map(p => parseFloat(p.trim()));
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        const lat = parts[0];
        const lng = parts[1];

        // Check localStorage cache first — instant, permanent, no network
        const cached = getGeoCache(lat, lng);
        if (cached) return cached;
        
        try {
          const placeName = await reverseGeocodeLocation({ lat, lng }, 3);
          if (placeName) {
            setGeoCache(lat, lng, placeName); // save permanently
            return placeName;
          }
        } catch (error) {
          console.error('Error reverse geocoding:', error);
        }
        
        return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      }
    }
    
    // If coords are available but address isn't a coordinate string
    if (coords && coords.lat && coords.lng) {
      const cached = getGeoCache(coords.lat, coords.lng);
      if (cached) return cached;

      try {
        const placeName = await reverseGeocodeLocation(coords, 3);
        if (placeName) {
          setGeoCache(coords.lat, coords.lng, placeName); // save permanently
          return placeName;
        }
      } catch (error) {
        console.error('Error reverse geocoding:', error);
      }
      
      return `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
    }
    
    // Return original address if no conversion needed
    return address;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="flex-1">
        {/* Search Section */}
        <section className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6 lg:px-8">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search trips by location..."
              className="w-full max-w-sm"
            />
          </div>
        </section>

        {/* Content Section */}
        <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Header with count */}
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-foreground">Trip History</h2>
            <p className="text-sm text-muted-foreground">
              {filteredTrips.length} trip{filteredTrips.length !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Trips Grid */}
          {filteredTrips.length > 0 ? (
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-1">
              {filteredTrips.map((trip) => (
                <TripHistoryCard key={trip.id} trip={trip} onViewDetails={handleViewDetails} />
              ))}
            </div>
          ) : loading ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/50 py-12">
              <div className="animate-spin h-8 w-8 border-4 border-muted-foreground border-t-primary rounded-full" />
              <p className="text-foreground font-medium mt-4">Loading trips...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/50 py-12">
              <MapPin className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-foreground font-medium">No trips found</p>
              <p className="text-sm text-muted-foreground">Try adjusting your search</p>
            </div>
          )}
        </section>
      </main>

      {/* Trip Details Modal */}
      <TripDetailsModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        trip={selectedTrip}
      />
    </div>
  );
}
