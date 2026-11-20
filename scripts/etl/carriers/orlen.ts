import { ParcelPoint } from '../../../src/types/parcel';
import { isInPoland, normalizePostalCode, roundCoord } from '../normalize';

interface OrlenRawPoint {
  id: string;
  p?: string;     // kod pocztowy
  a?: string;     // adres
  n?: string;     // numer punktu
  pr?: string;    // województwo
  c?: string;     // miasto
  lng: number;
  lat: number;
  pt?: {
    name?: string; // APM, PKN, PPP, PPK
  };
  dc?: string;    // kod urządzenia
  cod?: boolean;
  l?: string;     // opis lokalizacji
  pn?: string;
  pl?: string;
  dp?: boolean;   // dostawa / odbiór
  pp?: boolean;   // nadanie
  o?: string;     // godziny otwarcia
}

export async function fetchOrlenPoints(): Promise<ParcelPoint[]> {
  const points: ParcelPoint[] = [];
  const now = new Date().toISOString();
  console.log('  [ORLEN] Rozpoczynam pobieranie bazy ORLEN Paczka...');

  try {
    const url = 'https://mapa.orlenpaczka.pl/api/map/points';
    const res = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'Referer': 'https://www.orlenpaczka.pl/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (!res.ok) {
      console.warn(`  [ORLEN] Odpowiedź HTTP ${res.status}`);
      return [];
    }

    const items = await res.json() as OrlenRawPoint[];
    console.log(`  [ORLEN] Odebrano ${items.length} rekordów z oficjalnego API ORLEN, przetwarzam...`);

    for (const item of items) {
      if (!item.lat || !item.lng) continue;

      const lat = roundCoord(item.lat);
      const lng = roundCoord(item.lng);
      if (!isInPoland(lat, lng)) continue;

      const code = String(item.n || item.id).trim();
      if (!code) continue;

      const typeName = item.pt?.name || '';
      const isAutomat = typeName === 'APM';
      const isStacja = typeName === 'PKN';

      let name = '';
      if (isAutomat) {
        name = `Automat ORLEN Paczka ${code}`;
      } else if (isStacja) {
        name = `Stacja ORLEN ${code}`;
      } else {
        name = `Punkt ORLEN Paczka ${code}`;
      }

      const rawHours = item.o || '';
      const is247 = isAutomat || rawHours.includes('00:00-23:59') || rawHours.includes('24h');

      let hoursFormatted = 'Pn–Sob 06:00–22:00';
      if (is247) {
        hoursFormatted = 'Całodobowo (24/7)';
      } else if (rawHours) {
        hoursFormatted = rawHours.replace(/\r?\n/g, ', ');
      }

      const hint = item.l || item.pl || undefined;

      points.push({
        id: `orlen:${code}`,
        code,
        carrier: 'orlen',
        kind: isAutomat ? 'automat' : 'punkt_partnerski',
        name,
        street: item.a || '',
        buildingNumber: '',
        postalCode: normalizePostalCode(item.p),
        city: item.c || '',
        voivodeship: item.pr || undefined,
        lat,
        lng,
        locationHint: hint,
        openingHours: hoursFormatted,
        is247,
        canSend: item.pp !== false,
        canCollect: item.dp !== false,
        labelFree: true,
        cardPayment: true,
        source: 'official_api',
        updatedAt: now,
      });
    }
  } catch (err) {
    console.warn('  [ORLEN ETL] Ostrzeżenie przy pobieraniu API:', err);
  }

  console.log(`  [ORLEN] Zakończono: ${points.length} działających punktów ORLEN Paczka.`);
  return points;
}
