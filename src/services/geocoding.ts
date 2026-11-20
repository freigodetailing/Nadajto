export interface GeocodingResult {
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  city?: string;
  street?: string;
  housenumber?: string;
  postcode?: string;
}

const cache = new Map<string, GeocodingResult[]>();

/**
 * Bezpieczne wyszukiwanie adresów przez Photon API z limitem terytorium Polski
 * Zgodnie z AGENTS.md:
 * - bbox Polski [14.12, 49.00, 24.15, 54.84]
 * - lang=default (NIGDY lang=pl!)
 * - countrycode === 'PL'
 * - cache w pamięci
 */
export async function searchAddressPhoton(
  query: string,
  signal?: AbortSignal
): Promise<GeocodingResult[]> {
  const cleanQuery = query.trim();
  if (cleanQuery.length < 3) return [];

  const cacheKey = cleanQuery.toLowerCase();
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey)!;
  }

  try {
    const url = `https://photon.komoot.io/api?q=${encodeURIComponent(
      cleanQuery
    )}&lang=default&bbox=14.12,49.00,24.15,54.84&limit=6`;

    // Timeout 3 sekundy, aby nie blokować interfejsu przy braku sieci
    const timeoutSignal = AbortSignal.timeout ? AbortSignal.timeout(3000) : undefined;
    const combinedSignal = signal || timeoutSignal;

    const res = await fetch(url, { signal: combinedSignal });
    if (!res.ok) return [];

    const data = await res.json() as {
      features?: Array<{
        geometry: { coordinates: [number, number] };
        properties: {
          name?: string;
          street?: string;
          housenumber?: string;
          city?: string;
          state?: string;
          postcode?: string;
          countrycode?: string;
        };
      }>;
    };

    const results: GeocodingResult[] = [];
    const features = data.features || [];

    for (const f of features) {
      const p = f.properties;
      // Twardy filtr wyłącznie dla terytorium Polski
      if (p.countrycode && p.countrycode.toUpperCase() !== 'PL') continue;

      const [lng, lat] = f.geometry.coordinates;
      if (lat < 49.0 || lat > 54.84 || lng < 14.12 || lng > 24.15) continue;

      const street = p.street || p.name || '';
      const housenumber = p.housenumber ? ` ${p.housenumber}` : '';
      const city = p.city || p.state || '';
      const postcode = p.postcode ? `${p.postcode} ` : '';

      const title = `${street}${housenumber}`.trim() || city;
      const subtitle = [postcode + city, p.state].filter(Boolean).join(', ');

      results.push({
        title,
        subtitle,
        lat,
        lng,
        city: p.city,
        street: p.street,
        housenumber: p.housenumber,
        postcode: p.postcode,
      });
    }

    cache.set(cacheKey, results);
    return results;
  } catch (err: any) {
    if (err.name === 'AbortError') return [];
    console.warn('Ostrzeżenie przy wyszukiwaniu geocodingu Photon:', err);
    return [];
  }
}
