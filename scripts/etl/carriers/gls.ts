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

const DAY_SHORT: Record<number, string> = {
  1: 'Pn',
  2: 'Wt',
  3: 'Śr',
  4: 'Cz',
  5: 'Pt',
  6: 'Sb',
  7: 'Nd',
};

function formatGlsOpeningHours(
  hours: (number | string)[][] | undefined,
  is247Fallback: boolean
): { text: string; isFull247: boolean } {
  if (!Array.isArray(hours) || hours.length === 0) {
    return {
      text: is247Fallback ? 'Całodobowo (24/7)' : 'Pn–Pt 09:00–18:00',
      isFull247: is247Fallback,
    };
  }

  const parsed: { day: number; range: string }[] = [];
  let all24h = hours.length >= 7;

  for (const entry of hours) {
    const day = Number(entry[0]);
    const open = String(entry[1] || '').trim();
    const close = String(entry[2] || '').trim();
    if (!day || !open || !close) continue;
    const isDay247 = open === '00:00' && (close === '23:59' || close === '24:00');
    if (!isDay247) all24h = false;
    parsed.push({ day, range: `${open}–${close}` });
  }

  if (parsed.length === 0) {
    return {
      text: is247Fallback ? 'Całodobowo (24/7)' : 'Pn–Pt 09:00–18:00',
      isFull247: is247Fallback,
    };
  }

  if (all24h || is247Fallback) {
    return { text: 'Całodobowo (24/7)', isFull247: true };
  }

  parsed.sort((a, b) => a.day - b.day);
  const groups: { startDay: number; endDay: number; range: string }[] = [];
  for (const item of parsed) {
    const prev = groups[groups.length - 1];
    if (prev && prev.range === item.range && prev.endDay === item.day - 1) {
      prev.endDay = item.day;
    } else {
      groups.push({ startDay: item.day, endDay: item.day, range: item.range });
    }
  }

  const formatted = groups
    .map((g) => {
      const startLabel = DAY_SHORT[g.startDay] || String(g.startDay);
      const endLabel = DAY_SHORT[g.endDay] || String(g.endDay);
      const daySpan = g.startDay === g.endDay ? startLabel : `${startLabel}–${endLabel}`;
      return `${daySpan} ${g.range}`;
    })
    .join(', ');

  return { text: formatted, isFull247: false };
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

      const { text: openingHours, isFull247 } = formatGlsOpeningHours(
        item.hours,
        Boolean(features.includes('open247') || isAutomat)
      );
      const canSend = features.includes('pickup');
      const canCollect = features.includes('delivery') || features.length === 0;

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
        openingHours,
        is247: isFull247,
        canSend,
        canCollect,
        labelFree: false,
        cardPayment: Boolean(features.includes('acceptsCard') || !isAutomat),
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
