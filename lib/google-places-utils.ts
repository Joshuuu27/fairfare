/**
 * Google Places API utilities for fetching places in City of Mati
 */

const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

// City of Mati coordinates (approximate center)
const CITY_OF_MATI_CENTER = {
  lat: 6.9551,
  lng: 126.2166
};

// Search radius in meters (covers entire City of Mati)
const SEARCH_RADIUS_METERS = 15000;

/**
 * Fetch places from Google Places API within City of Mati
 */
export async function fetchPlacesInCityOfMati(): Promise<string[]> {
  if (!GOOGLE_MAPS_API_KEY) {
    console.error('Google Maps API key not found');
    return [];
  }

  try {
    // Use Google Places Text Search API to find places in City of Mati
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/textsearch/json?query=places+in+City+of+Mati+Davao+Oriental+Philippines&location=${CITY_OF_MATI_CENTER.lat},${CITY_OF_MATI_CENTER.lng}&radius=${SEARCH_RADIUS_METERS}&key=${GOOGLE_MAPS_API_KEY}`
    );

    const data = await response.json();

    if (data.status === 'OK' && data.results) {
      // Extract place names
      const places = data.results
        .map((place: any) => place.name)
        .filter((name: unknown): name is string => typeof name === 'string' && name.trim().length > 0);
      
      return Array.from(new Set(places)); // Remove duplicates
    } else if (data.status === 'ZERO_RESULTS') {
      console.log('No places found in City of Mati');
      return [];
    } else {
      console.error('Google Places API error:', data.status, data.error_message);
      return [];
    }
  } catch (error) {
    console.error('Error fetching places from Google Maps:', error);
    return [];
  }
}

/**
 * Search places using Google Places Autocomplete API
 */
export async function searchPlacesAutocomplete(query: string): Promise<string[]> {
  if (!GOOGLE_MAPS_API_KEY || !query.trim()) {
    return [];
  }

  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&location=${CITY_OF_MATI_CENTER.lat},${CITY_OF_MATI_CENTER.lng}&radius=${SEARCH_RADIUS_METERS}&key=${GOOGLE_MAPS_API_KEY}`
    );

    const data = await response.json();

    if (data.status === 'OK' && data.predictions) {
      return data.predictions
        .map((prediction: any) => prediction.description)
        .filter((desc: string) => desc && desc.trim().length > 0);
    } else {
      return [];
    }
  } catch (error) {
    console.error('Error searching places:', error);
    return [];
  }
}

/**
 * Get place details including coordinates
 */
export async function getPlaceDetails(placeId: string): Promise<{ lat: number; lng: number } | null> {
  if (!GOOGLE_MAPS_API_KEY || !placeId) {
    return null;
  }

  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=geometry&key=${GOOGLE_MAPS_API_KEY}`
    );

    const data = await response.json();

    if (data.status === 'OK' && data.result && data.result.geometry) {
      return {
        lat: data.result.geometry.location.lat,
        lng: data.result.geometry.location.lng
      };
    }
    return null;
  } catch (error) {
    console.error('Error getting place details:', error);
    return null;
  }
}
