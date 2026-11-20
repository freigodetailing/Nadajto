import { ParcelPoint } from '../../../src/types/parcel';
import { isInPoland, normalizeOpeningHours, normalizePostalCode, roundCoord } from '../normalize';

interface OSMElement {
  type: string;
  id: number;
  lat: number;
  lon: number;
  tags?: Record<string, string>;
}

export async function fetchPocztaPoints(feedUrl?: string): Promise<ParcelPoint[]> {
  const points: ParcelPoint[] = [];
  const now = new Date().toISOString();

  // Tryb z opcjonalnym feedem XML/JSON
  if (feedUrl) {
    try {
      const res = await fetch(feedUrl);
      if (res.ok) {
        const data = await res.json() as any[];
        for (const item of data) {
          const lat = roundCoord(item.lat || 0);
          const lng = roundCoord(item.lng || 0);
          if (!isInPoland(lat, lng)) continue;

          const pni = item.pni || String(item.id);
          const type = (item.type || '').toUpperCase();
          const isAutomat = type === 'AUTOMAT_POCZTEX';
          const isPlacowka = type === 'POCZTA';

          points.push({
            id: `poczta:${pni}`,
            code: pni,
            carrier: 'poczta',
            kind: isAutomat ? 'automat' : isPlacowka ? 'placowka_pocztowa' : 'punkt_partnerski',
            name: item.name || (isAutomat ? `Pocztex AUTOMAT ${pni}` : `Poczta Polska PNI ${pni}`),
            street: item.street || '',
            buildingNumber: item.buildingNumber || '',
            postalCode: normalizePostalCode(item.postalCode),
            city: item.city || '',
            lat,
            lng,
            locationHint: item.locationHint,
            openingHours: normalizeOpeningHours(item.description, isAutomat),
            is247: isAutomat,
            canSend: true,
            canCollect: true,
            labelFree: isAutomat,
            cardPayment: true,
            source: 'official_api',
            updatedAt: now,
          });
        }
        if (points.length > 0) return points;
      }
    } catch (err) {
      console.warn('[Poczta Feed] Fallback do OSM z powodu błędu:', err);
    }
  }

  // Tryb Zero-Config: Overpass API OSM dla Poczty Polskiej i automatów Pocztex
  try {
    const query = `
      [out:json][timeout:25];
      area["ISO3166-1"="PL"][admin_level=2]->.pl;
      (
        node["amenity"="post_office"]["brand"~"Poczta Polska",i](area.pl);
        node["amenity"="post_office"]["operator"~"Poczta Polska",i](area.pl);
        node["amenity"="parcel_locker"]["brand"~"Pocztex",i](area.pl);
        node["amenity"="parcel_locker"]["operator"~"Poczta Polska",i](area.pl);
      );
      out center 1500;
    `;
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: `data=${encodeURIComponent(query)}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    if (res.ok) {
      const data = await res.json() as { elements?: OSMElement[] };
      for (const el of data.elements || []) {
        const lat = roundCoord(el.lat);
        const lng = roundCoord(el.lon);
        if (!isInPoland(lat, lng)) continue;

        const tags = el.tags || {};
        const pni = tags['ref:PNI'] || tags['ref'] || `PP-${el.id}`;
        const isAutomat = tags['amenity'] === 'parcel_locker';

        points.push({
          id: `poczta:${pni}`,
          code: pni,
          carrier: 'poczta',
          kind: isAutomat ? 'automat' : 'placowka_pocztowa',
          name: tags['name'] || (isAutomat ? `Pocztex AUTOMAT ${pni}` : `Placówka Pocztowa PNI ${pni}`),
          street: tags['addr:street'] || '',
          buildingNumber: tags['addr:housenumber'] || '',
          postalCode: normalizePostalCode(tags['addr:postcode']),
          city: tags['addr:city'] || '',
          lat,
          lng,
          openingHours: isAutomat ? 'Całodobowo (24/7)' : normalizeOpeningHours(tags['opening_hours'], false),
          is247: isAutomat || tags['opening_hours'] === '24/7',
          canSend: true,
          canCollect: true,
          labelFree: isAutomat,
          cardPayment: true,
          source: 'osm',
          updatedAt: now,
        });
      }
    }
  } catch (err) {
    console.warn('[Poczta OSM] Ostrzeżenie przy odpytywaniu Overpass:', err);
  }

  return points;
}
