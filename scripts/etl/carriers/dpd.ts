import { ParcelPoint } from '../../../src/types/parcel';
import { isInPoland, normalizePostalCode, roundCoord } from '../normalize';

interface OSMElement {
  type: string;
  id: number;
  lat: number;
  lon: number;
  tags?: Record<string, string>;
}

export async function fetchDPDPoints(apiKey?: string): Promise<ParcelPoint[]> {
  const points: ParcelPoint[] = [];
  const now = new Date().toISOString();

  // Tryb z kluczem DPD API (jeśli przekazano)
  if (apiKey) {
    try {
      const url = 'https://mypudo.dpd.com.pl/api/pudo/find';
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${apiKey}`, 'Accept': 'application/json' },
      });
      if (res.ok) {
        const items = await res.json() as any[];
        for (const item of items) {
          const lat = roundCoord(item.latitude || 0);
          const lng = roundCoord(item.longitude || 0);
          if (!isInPoland(lat, lng)) continue;

          const code = item.pudoId || item.code || `DPD-${item.id}`;
          const isAutomat = item.type === 'LOCKER' || item.name?.includes('Station');

          points.push({
            id: `dpd:${code}`,
            code: String(code),
            carrier: 'dpd',
            kind: isAutomat ? 'automat' : 'punkt_partnerski',
            name: item.name || (isAutomat ? `Automat DPD Pickup ${code}` : `Punkt DPD Pickup ${code}`),
            street: item.street || '',
            buildingNumber: item.buildingNumber || '',
            postalCode: normalizePostalCode(item.postalCode),
            city: item.city || '',
            lat,
            lng,
            openingHours: isAutomat ? 'Całodobowo (24/7)' : 'Pn–Pt 08:00–19:00',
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
      console.warn('[DPD API] Fallback do OSM z powodu błędu:', err);
    }
  }

  // Tryb Zero-Config: Overpass API OSM dla DPD w Polsce
  try {
    const query = `
      [out:json][timeout:25];
      area["ISO3166-1"="PL"][admin_level=2]->.pl;
      (
        node["amenity"="parcel_locker"]["brand"~"DPD",i](area.pl);
        node["amenity"="parcel_locker"]["operator"~"DPD",i](area.pl);
        node["post_office"="post_partner"]["operator"~"DPD",i](area.pl);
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
        const code = tags['ref'] || tags['ref:pudo'] || `PL${el.id.toString().slice(-5)}`;
        const isAutomat = tags['amenity'] === 'parcel_locker';

        points.push({
          id: `dpd:${code}`,
          code,
          carrier: 'dpd',
          kind: isAutomat ? 'automat' : 'punkt_partnerski',
          name: tags['name'] || (isAutomat ? `Automat DPD Pickup Station ${code}` : `Punkt DPD Pickup ${code}`),
          street: tags['addr:street'] || '',
          buildingNumber: tags['addr:housenumber'] || '',
          postalCode: normalizePostalCode(tags['addr:postcode']),
          city: tags['addr:city'] || '',
          lat,
          lng,
          openingHours: isAutomat ? 'Całodobowo (24/7)' : (tags['opening_hours'] || 'Pn–Pt 08:00–18:00'),
          is247: isAutomat || tags['opening_hours'] === '24/7',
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
    console.warn('[DPD OSM] Ostrzeżenie przy odpytywaniu Overpass:', err);
  }

  return points;
}
