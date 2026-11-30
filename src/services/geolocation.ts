export interface GeolocationState {
  lat: number;
  lng: number;
  accuracy: number;
}

const POLAND_BOUNDS = {
  minLat: 49.0,
  maxLat: 54.84,
  minLng: 14.12,
  maxLng: 24.15,
};

function isInPoland(lat: number, lng: number): boolean {
  return (
    lat >= POLAND_BOUNDS.minLat &&
    lat <= POLAND_BOUNDS.maxLat &&
    lng >= POLAND_BOUNDS.minLng &&
    lng <= POLAND_BOUNDS.maxLng
  );
}

/**
 * Pobiera najdokładniejszą próbkę GPS przez watchPosition w krótkim oknie (do ~2,2 s),
 * natychmiast kończąc przy precyzji <= 18 m. Unika zwrócenia pierwszego grubego fixa z Wi-Fi/BTS.
 */
function sampleAccuratePosition(maxWaitMs = 6000, refineWindowMs = 2200): Promise<GeolocationState> {
  return new Promise<GeolocationState>((resolve, reject) => {
    let best: GeolocationState | null = null;
    let settled = false;
    let refineTimer: ReturnType<typeof setTimeout> | null = null;
    let hardTimer: ReturnType<typeof setTimeout> | null = null;
    let watchId = -1;

    const cleanup = () => {
      if (refineTimer !== null) clearTimeout(refineTimer);
      if (hardTimer !== null) clearTimeout(hardTimer);
      if (watchId !== -1) navigator.geolocation.clearWatch(watchId);
    };

    const finishWithBest = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (best) resolve(best);
      else reject(new Error('Przekroczono czas oczekiwania na sygnał GPS.'));
    };

    hardTimer = setTimeout(finishWithBest, maxWaitMs);

    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (settled) return;
        const candidate: GeolocationState = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.max(1, Math.round(pos.coords.accuracy || 15)),
        };

        if (!best || candidate.accuracy < best.accuracy) {
          best = candidate;
        }

        // Mamy precyzyjny sygnał satelitarny (<= 18 m) — kończymy natychmiast
        if (candidate.accuracy <= 18) {
          finishWithBest();
          return;
        }

        // Pierwsza próbka jest słabsza (np. Wi-Fi/sieć) — dajemy chipowi GPS chwilę na doprecyzowanie
        if (refineTimer === null) {
          refineTimer = setTimeout(finishWithBest, refineWindowMs);
        }
      },
      (err) => {
        if (settled) return;
        // Jeśli mamy już jakąkolwiek próbkę (np. przed timeoutem), użyj jej zamiast błędu
        if (best && err.code !== 1) {
          finishWithBest();
          return;
        }
        settled = true;
        cleanup();
        reject(err);
      },
      {
        enableHighAccuracy: true,
        timeout: maxWaitMs,
        maximumAge: 0,
      }
    );
  });
}

/**
 * Bezpieczne pobieranie geolokalizacji w przeglądarce o najwyższej dostępnej precyzji:
 * ZGODNIE Z AGENTS.md (Reguła 6):
 * - NIGDY timeout: Infinity (wywołuje błąd w Safari)
 * - Dwustopniowa próba: enableHighAccuracy: true -> false
 * - Dla forceFresh: wielopróbkowe doprecyzowanie GPS z maximumAge: 0
 */
export async function getSafeGeolocation(options?: { forceFresh?: boolean }): Promise<GeolocationState> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Twoja przeglądarka nie obsługuje geolokalizacji.');
  }

  // Etap 1: odczyt GPS o wysokiej dokładności
  try {
    const state = options?.forceFresh
      ? await sampleAccuratePosition(6000, 2200)
      : await new Promise<GeolocationState>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              resolve({
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                accuracy: Math.max(1, Math.round(pos.coords.accuracy || 15)),
              });
            },
            (err) => reject(err),
            {
              enableHighAccuracy: true,
              timeout: 5000,
              maximumAge: 10000,
            }
          );
        });

    if (!isInPoland(state.lat, state.lng)) {
      throw new Error('Twoja lokalizacja znajduje się poza terytorium Polski. Wpisz polskie miasto w wyszukiwarce.');
    }
    return state;
  } catch (err: any) {
    // Jeśli odmówiono zgody (kod 1 = PERMISSION_DENIED) lub lokalizacja poza PL, nie ponawiaj
    if (err && err.code === 1) {
      throw new Error('Brak uprawnienia do geolokalizacji. Zezwól na dostęp do lokalizacji w przeglądarce.');
    }
    if (err && err.message && err.message.includes('poza terytorium Polski')) {
      throw err;
    }

    // Etap 2: fallback do lokalizacji sieciowej z krótkim timeoutem
    const fallbackState = await new Promise<GeolocationState>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: Math.max(1, Math.round(pos.coords.accuracy || 45)),
          });
        },
        () => {
          reject(new Error('Nie udało się ustalić dokładnej lokalizacji GPS. Wpisz adres w wyszukiwarce.'));
        },
        {
          enableHighAccuracy: false,
          timeout: 5000,
          maximumAge: 30000,
        }
      );
    });

    if (!isInPoland(fallbackState.lat, fallbackState.lng)) {
      throw new Error('Twoja lokalizacja znajduje się poza terytorium Polski. Wpisz polskie miasto w wyszukiwarce.');
    }
    return fallbackState;
  }
}

/**
 * Ciągłe śledzenie pozycji w czasie rzeczywistym podczas poruszania się
 */
export function watchUserLocation(
  onUpdate: (loc: GeolocationState) => void,
  onError?: (err: Error) => void
): () => void {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return () => {};
  }
  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      if (isInPoland(lat, lng)) {
        onUpdate({
          lat,
          lng,
          accuracy: Math.round(pos.coords.accuracy || 10),
        });
      }
    },
    (err) => {
      if (onError) onError(new Error(err.message));
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    }
  );
  return () => navigator.geolocation.clearWatch(watchId);
}

/**
 * Formatowanie odległości po polsku
 */
/**
 * Oblicza odległość w linii prostej (haversine) w kilometrach między dwoma punktami GPS
 */
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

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
const USER_LOC_MAX_AGE_MS = 2 * 60 * 60 * 1000; // 2 godziny

/**
 * Pobiera zapisaną wcześniej lokalizację użytkownika (błyskawiczny start bez opóźnień)
 */
export function getCachedUserLocation(): GeolocationState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_LOC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.savedAt === 'number' &&
      Date.now() - parsed.savedAt > USER_LOC_MAX_AGE_MS
    ) {
      return null;
    }
    if (
      typeof parsed?.lat === 'number' &&
      typeof parsed?.lng === 'number' &&
      parsed.lat >= 49.0 &&
      parsed.lat <= 54.84 &&
      parsed.lng >= 14.12 &&
      parsed.lng <= 24.15
    ) {
      return {
        lat: parsed.lat,
        lng: parsed.lng,
        accuracy: typeof parsed.accuracy === 'number' ? parsed.accuracy : 25,
      };
    }
  } catch {}
  return null;
}

/**
 * Zapisuje aktualną lokalizację użytkownika w pamięci podręcznej przeglądarki
 */
export function saveCachedUserLocation(lat: number, lng: number, accuracy?: number): void {
  if (typeof window === 'undefined') return;
  try {
    if (lat >= 49.0 && lat <= 54.84 && lng >= 14.12 && lng <= 24.15) {
      localStorage.setItem(
        USER_LOC_CACHE_KEY,
        JSON.stringify({ lat, lng, accuracy: accuracy || 15, savedAt: Date.now() })
      );
    }
  } catch {}
}
