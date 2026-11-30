import { ParcelPoint } from '../../../src/types/parcel';
import { isInPoland, normalizePostalCode, roundCoord } from '../normalize';

interface DPDPudoItem {
  id: string;
  name: string;
  lat: number;
  lng: number;
  enabled?: boolean;
  pudoType?: string;
  isSwipBox?: boolean;
  isSwipBoxInfinity?: boolean;
  isForeignParcelLocker?: boolean;
  isWithoutPinPad?: boolean;
  partner?: string | null;
  isZabkaPoint?: boolean;
}

export async function fetchDPDPoints(apiKey?: string): Promise<ParcelPoint[]> {
  const points: ParcelPoint[] = [];
  const now = new Date().toISOString();
  console.log('  [DPD] Rozpoczynam pobieranie bazy DPD Polska...');

  // 1. Oficjalne ogólnopolskie API PudoFinder DPD (pełna sieć punktów w Polsce ~34.7 tys.)
  try {
    const url = 'https://pudofinder.dpd.com.pl/ajax/search/ab2379af98b02ed96c53cdd80a90814b?lang=pl';
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': 'https://pudofinder.dpd.com.pl/widget?key=ab2379af98b02ed96c53cdd80a90814b',
        'Accept': 'application/json, text/javascript, */*; q=0.01'
      }
    });

    if (res.ok) {
      const data = await res.json() as Record<string, DPDPudoItem>;
      const items = Object.values(data);
      console.log(`  [DPD] Odebrano ${items.length} punktów z PudoFinder DPD, normalizuję...`);

      for (const item of items) {
        if (!item.id || item.enabled === false) continue;
        const code = String(item.id).trim();

        const lat = roundCoord(item.lat);
        const lng = roundCoord(item.lng);
        if (!isInPoland(lat, lng)) continue;

        const nameLower = (item.name || '').toLowerCase();
        const isAutomat = Boolean(
          item.isSwipBox ||
          item.isSwipBoxInfinity ||
          item.isForeignParcelLocker ||
          item.pudoType === '400402' ||
          item.pudoType === '200' ||
          nameLower.includes('automat') ||
          nameLower.includes('station')
        );

        points.push({
          id: `dpd:${code}`,
          code,
          carrier: 'dpd',
          kind: isAutomat ? 'automat' : 'punkt_partnerski',
          name: item.name || (isAutomat ? `Automat DPD Pickup Station ${code}` : `Punkt DPD Pickup ${code}`),
          street: '',
          buildingNumber: '',
          postalCode: '',
          city: '',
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

      console.log(`  [DPD] Zakończono: ${points.length} działających punktów DPD.`);
      if (points.length > 0) return points;
    }
  } catch (err) {
    console.warn('  [DPD PudoFinder] Ostrzeżenie przy pobieraniu API:', err);
  }

  // 2. Fallback z kluczem partnerskim DPD API (jeśli PudoFinder jest niedostępny)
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
        if (points.length > 0) {
          console.log(`  [DPD] Pobrano ${points.length} punktów z oficjalnego MyPudo API.`);
          return points;
        }
      }
    } catch (err) {
      console.warn('  [DPD API] Błąd pobierania MyPudo API:', err);
    }
  }

  return points;
}
