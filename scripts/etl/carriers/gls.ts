import { ParcelPoint } from '../../../src/types/parcel';
import { isInPoland, normalizePostalCode, roundCoord } from '../normalize';

interface GLSItemRaw {
  id?: string;
  goldId?: number;
  name?: string;
  contact?: {
    countryCode?: string;
    postalCode?: string;
    city?: string;
    address?: string;
  };
  location?: [number, number]; // [lat, lng]
  hours?: (number | string)[][];
  features?: string[];
  type?: string;
  hasWheelchairAccess?: boolean;
}

export async function fetchGLSPoints(): Promise<ParcelPoint[]> {
  const points: ParcelPoint[] = [];
  const now = new Date().toISOString();
  console.log('  [GLS] Rozpoczynam pobieranie bazy GLS Poland...');

  try {
    const url = 'https://map.gls-hungary.com/data/deliveryPoints/pl.json';
    const res = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'PaczkoMapa/1.0 (kontakt@paczkamapa.pl)'
      }
    });

    if (!res.ok) {
      console.warn(`  [GLS] Odpowiedź HTTP ${res.status}`);
      return [];
    }

    const data = await res.json() as { items?: GLSItemRaw[] };
    const items = data.items || [];
    console.log(`  [GLS] Odebrano ${items.length} surowych rekordów, przetwarzam...`);

    for (const item of items) {
      if (!item.id || !item.location || !Array.isArray(item.location)) continue;

      const rawId = String(item.id).trim();
      // Kod punktu to 10-cyfrowy identyfikator np. 6100025800
      const code = rawId.replace(/^GLS_PL-/, '').trim();

      const lat = roundCoord(item.location[0]);
      const lng = roundCoord(item.location[1]);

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
        street: item.contact?.address || '',
        buildingNumber: '',
        postalCode: normalizePostalCode(item.contact?.postalCode),
        city: item.contact?.city || '',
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
    console.warn('  [GLS ETL] Ostrzeżenie przy pobieraniu API:', err);
  }

  console.log(`  [GLS] Zakończono: ${points.length} działających punktów GLS.`);
  return points;
}
