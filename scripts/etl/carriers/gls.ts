import { ParcelPoint } from '../../../src/types/parcel';
import { isInPoland, normalizePostalCode, roundCoord } from '../normalize';

interface GLSItemRaw {
  id?: string | number;
  name?: string;
  ctry?: string;
  zip?: string;
  city?: string;
  address?: string;
  lat?: number | string;
  lng?: number | string;
  type?: string;
  features?: string[];
  contact?: {
    email?: string;
    phone?: string;
  };
  openings?: Record<string, string>;
}

export async function fetchGLSPoints(): Promise<ParcelPoint[]> {
  const points: ParcelPoint[] = [];
  const now = new Date().toISOString();

  try {
    const url = 'https://map.gls-hungary.com/data/deliveryPoints/pl.json';
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if (!res.ok) return [];

    const data = await res.json() as { items?: GLSItemRaw[] };
    const items = data.items || [];

    for (const item of items) {
      if (!item.id) continue;
      const code = String(item.id).trim();

      const latNum = typeof item.lat === 'number' ? item.lat : parseFloat(item.lat || '0');
      const lngNum = typeof item.lng === 'number' ? item.lng : parseFloat(item.lng || '0');
      const lat = roundCoord(latNum);
      const lng = roundCoord(lngNum);

      if (!isInPoland(lat, lng)) continue;

      const features = Array.isArray(item.features) ? item.features : [];
      const typeStr = (item.type || '').toLowerCase();
      const nameStr = (item.name || '').toLowerCase();
      const isAutomat = Boolean(
        typeStr.includes('box') || 
        typeStr.includes('locker') ||
        nameStr.includes('automat') ||
        nameStr.includes('orlen paczka')
      );

      const is247 = Boolean(features.includes('open247') || isAutomat);

      points.push({
        id: `gls:${code}`,
        code,
        carrier: 'gls',
        kind: isAutomat ? 'automat' : 'punkt_partnerski',
        name: item.name || (isAutomat ? `Automat GLS ${code}` : `Punkt GLS ParcelShop ${code}`),
        street: item.address || '',
        buildingNumber: '',
        postalCode: normalizePostalCode(item.zip),
        city: item.city || '',
        lat,
        lng,
        locationHint: undefined,
        openingHours: is247 ? 'Całodobowo (24/7)' : 'Pn–Pt 09:00–18:00',
        is247,
        canSend: true,
        canCollect: true,
        labelFree: false,
        cardPayment: Boolean(features.includes('acceptsCard')),
        source: 'official_api',
        updatedAt: now,
      });
    }
  } catch (err) {
    console.warn('[GLS ETL] Ostrzeżenie przy pobieraniu API:', err);
  }

  return points;
}
