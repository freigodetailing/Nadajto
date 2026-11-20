export interface GeolocationState {
  lat: number;
  lng: number;
  accuracy: number;
}

/**
 * Bezpieczne pobieranie geolokalizacji w przeglądarce:
 * ZGODNIE Z AGENTS.md (Reguła 6):
 * - NIGDY timeout: Infinity (wywołuje błąd w Safari)
 * - Dwustopniowa próba: enableHighAccuracy: true -> false
 */
export async function getSafeGeolocation(): Promise<GeolocationState> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Twoja przeglądarka nie obsługuje geolokalizacji.');
  }

  // Etap 1: wysoka dokładność GPS
  try {
    return await new Promise<GeolocationState>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          });
        },
        (err) => reject(err),
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        }
      );
    });
  } catch (err: any) {
    // Jeśli odmówiono zgody (kod 1), nie ponawiaj
    if (err && err.code === 1) {
      throw new Error('Brak zgody na geolokalizację. Wpisz swoją ulicę lub miasto w wyszukiwarce powyżej.');
    }

    // Etap 2: fallback do szybszej lokalizacji sieciowej
    return await new Promise<GeolocationState>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          });
        },
        () => {
          reject(new Error('Nie udało się ustalić Twojej lokalizacji. Wpisz adres w wyszukiwarce.'));
        },
        {
          enableHighAccuracy: false,
          timeout: 12000,
          maximumAge: 300000,
        }
      );
    });
  }
}

/**
 * Formatowanie odległości po polsku
 */
export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

/**
 * Szacowanie orientacyjnego czasu dojścia pieszego (średnio 4.8 km/h = ~80 m/min)
 */
export function formatWalkingTime(distanceKm: number): string {
  const meters = distanceKm * 1000;
  const minutes = Math.max(1, Math.round(meters / 80));
  if (minutes > 60) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return `~${hours} godz. ${rest} min pieszo`;
  }
  return `~${minutes} min pieszo`;
}

const USER_LOC_CACHE_KEY = 'paczkomapa_last_location';

/**
 * Pobiera zapisaną wcześniej lokalizację użytkownika (błyskawiczny start bez opóźnień)
 */
export function getCachedUserLocation(): { lat: number; lng: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_LOC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.lat === 'number' &&
      typeof parsed?.lng === 'number' &&
      parsed.lat >= 49.0 &&
      parsed.lat <= 54.84 &&
      parsed.lng >= 14.12 &&
      parsed.lng <= 24.15
    ) {
      return { lat: parsed.lat, lng: parsed.lng };
    }
  } catch {}
  return null;
}

/**
 * Zapisuje aktualną lokalizację użytkownika w pamięci podręcznej przeglądarki
 */
export function saveCachedUserLocation(lat: number, lng: number): void {
  if (typeof window === 'undefined') return;
  try {
    if (lat >= 49.0 && lat <= 54.84 && lng >= 14.12 && lng <= 24.15) {
      localStorage.setItem(
        USER_LOC_CACHE_KEY,
        JSON.stringify({ lat, lng, savedAt: Date.now() })
      );
    }
  } catch {}
}
