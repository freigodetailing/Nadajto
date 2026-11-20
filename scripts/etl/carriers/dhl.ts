import { ParcelPoint } from '../../../src/types/parcel';
import { isInPoland, normalizePostalCode, roundCoord } from '../normalize';

interface OSMElement {
  type: string;
  id: number;
  lat: number;
  lon: number;
  tags?: Record<string, string>;
}

export async function fetchDHLPoints(apiKey?: string): Promise<ParcelPoint[]> {
  const points: ParcelPoint[] = [];
  const now = new Date().toISOString();

  // Tryb z kluczem DHL API (jeśli przekazano)
  if (apiKey) {
    try {
      const url = `https://api.dhl.com/location-finder/v1/find-by-geo?countryCode=PL&providerType=parcel&limit=50&radius=25000&latitude=52.2297&longitude=21.0122`;
      const res = await fetch(url, {
        headers: { 'DHL-API-Key': apiKey, 'Accept': 'application/json' },
      });
      if (res.ok) {
        const data = await res.json() as { locations?: any[] };
        const locations = data.locations || [];
        for (const loc of locations) {
          const lat = roundCoord(loc.place?.geo?.latitude || 0);
          const lng = roundCoord(loc.place?.geo?.longitude || 0);
          if (!isInPoland(lat, lng)) continue;

          const isBox = loc.type === 'locker' || loc.name?.includes('BOX');
          const code = loc.sapNumber || loc.keywordId || loc.id;

          points.push({
            id: `dhl:${code}`,
            code: String(code),
            carrier: 'dhl',
            kind: isBox ? 'automat' : 'punkt_partnerski',
            name: loc.name || (isBox ? `DHL BOX 24/7 ${code}` : `Punkt DHL POP ${code}`),
            street: loc.place?.address?.streetAddress || '',
            buildingNumber: '',
            postalCode: normalizePostalCode(loc.place?.address?.postalCode),
            city: loc.place?.address?.addressLocality || '',
            lat,
            lng,
            openingHours: isBox ? 'Całodobowo (24/7)' : 'Pn–Pt 08:00–19:00',
            is247: isBox,
            canSend: true,
            canCollect: true,
            labelFree: loc.capabilities?.includes('parcel:drop-off-unlabeled') || false,
            cardPayment: true,
            source: 'official_api',
            updatedAt: now,
          });
        }
        if (points.length > 0) return points;
      }
    } catch (err) {
      console.warn('[DHL API] Fallback do OSM z powodu błędu:', err);
    }
  }

  // Tryb Zero-Config: Overpass API OSM dla DHL w Polsce
  try {
    const query = `
      [out:json][timeout:25];
      area["ISO3166-1"="PL"][admin_level=2]->.pl;
      (
        node["amenity"="parcel_locker"]["brand"~"DHL",i](area.pl);
        node["amenity"="parcel_locker"]["operator"~"DHL",i](area.pl);
        node["post_office"="post_partner"]["operator"~"DHL",i](area.pl);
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
        const code = tags['ref'] || tags['ref:sap'] || `DHL-${el.id}`;
        const isBox = tags['amenity'] === 'parcel_locker';

        points.push({
          id: `dhl:${code}`,
          code,
          carrier: 'dhl',
          kind: isBox ? 'automat' : 'punkt_partnerski',
          name: tags['name'] || (isBox ? `DHL BOX 24/7 ${code}` : `Punkt DHL POP ${code}`),
          street: tags['addr:street'] || '',
          buildingNumber: tags['addr:housenumber'] || '',
          postalCode: normalizePostalCode(tags['addr:postcode']),
          city: tags['addr:city'] || '',
          lat,
          lng,
          openingHours: isBox ? 'Całodobowo (24/7)' : (tags['opening_hours'] || 'Pn–Pt 08:00–18:00'),
          is247: isBox || tags['opening_hours'] === '24/7',
          canSend: true,
          canCollect: true,
          labelFree: false,
          cardPayment: true,
          source: 'osm',
          updatedAt: now,
        });
      }
    }
  } catch (err) {
    console.warn('[DHL OSM] Ostrzeżenie przy odpytywaniu Overpass:', err);
  }

  return points;
}
