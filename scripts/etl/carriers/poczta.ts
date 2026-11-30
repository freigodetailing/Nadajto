import { ParcelPoint } from '../../../src/types/parcel';
import { isInPoland, normalizeOpeningHours, normalizePostalCode, roundCoord } from '../normalize';

interface PocztaSimplePoint {
  pointFunction?: string;
  p: string; // numer PNI
  y: number; // latitude
  x: number; // longitude
  t: string; // typ placówki (POCZTA, AUTOMAT_POCZTEX, ZABKA, etc.)
}

const PARTNER_TYPE_LABELS: Record<string, string> = {
  ZABKA: 'Żabka',
  DUZY_BEN: 'Duży Ben',
  DELIKATESY_CENTRUM: 'Delikatesy Centrum',
  LEWIATAN: 'Lewiatan',
  GROSZEK: 'Groszek',
  ARHELAN: 'Arhelan',
  ABC: 'ABC',
  EURO: 'Euro',
  RUCH: 'Ruch',
  KAUFLAND: 'Kaufland',
  BIEDRONKA: 'Biedronka',
  CARREFOUR: 'Carrefour',
};

export async function fetchPocztaPoints(feedUrl?: string): Promise<ParcelPoint[]> {
  const points: ParcelPoint[] = [];
  const now = new Date().toISOString();
  console.log('  [Poczta] Rozpoczynam pobieranie bazy Poczty Polskiej / Pocztex...');

  // 1. Tryb z opcjonalnym dedykowanym feedem e-Nadawcy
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
        if (points.length > 0) {
          console.log(`  [Poczta] Pobrano ${points.length} punktów z dedykowanego feedu.`);
          return points;
        }
      }
    } catch (err) {
      console.warn('  [Poczta Feed] Ostrzeżenie przy pobieraniu feedu:', err);
    }
  }

  // 2. Oficjalne ogólnopolskie API Pocztex / Poczta Polska (oldTypes: null zwraca wszystkie aktualne typy)
  try {
    const url = 'https://mapa.ecommerce.poczta-polska.pl/widget/pickuppoints/json/getAllSimpleType';

    const payload = {
      type: ['PUNKTY', 'AUTOMATY'],
      oldTypes: null,
      payOnPickup: false,
      payOnPickupMax: null,
      pointFunction: null,
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      const data = await res.json() as PocztaSimplePoint[];
      console.log(`  [Poczta] Odebrano ${data.length} punktów z oficjalnego API Pocztex, normalizuję...`);

      for (const item of data) {
        if (!item.p) continue;
        const pni = String(item.p).trim();

        const lat = roundCoord(item.y);
        const lng = roundCoord(item.x);
        if (!isInPoland(lat, lng)) continue;

        const typeStr = String(item.t || '').toUpperCase();
        const isAutomat = typeStr.includes('AUTOMAT');
        const isPlacowka = typeStr === 'POCZTA';

        let readableName = '';
        if (isAutomat) {
          readableName = `Pocztex AUTOMAT ${pni}`;
        } else if (isPlacowka) {
          readableName = `Placówka Pocztowa PNI ${pni}`;
        } else {
          const prettyType = PARTNER_TYPE_LABELS[typeStr] || item.t;
          readableName = `Punkt Pocztex (${prettyType}) ${pni}`;
        }

        const fn = String(item.pointFunction || '').toUpperCase();
        const canSend = fn ? fn.includes('NAD') : true;
        const canCollect = fn ? fn.includes('ODD') : true;

        points.push({
          id: `poczta:${pni}`,
          code: pni,
          carrier: 'poczta',
          kind: isAutomat ? 'automat' : isPlacowka ? 'placowka_pocztowa' : 'punkt_partnerski',
          name: readableName,
          street: '',
          buildingNumber: '',
          postalCode: '',
          city: '',
          lat,
          lng,
          openingHours: isAutomat ? 'Całodobowo (24/7)' : 'Pn–Pt 08:00–18:00',
          is247: isAutomat,
          canSend,
          canCollect,
          labelFree: isAutomat,
          cardPayment: true,
          source: 'official_api',
          updatedAt: now,
        });
      }

      console.log(`  [Poczta] Zakończono: ${points.length} działających punktów Poczty Polskiej / Pocztex.`);
      if (points.length > 0) return points;
    }
  } catch (err) {
    console.warn('  [Poczta API] Ostrzeżenie przy pobieraniu API:', err);
  }

  return points;
}
