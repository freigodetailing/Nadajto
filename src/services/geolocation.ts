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
