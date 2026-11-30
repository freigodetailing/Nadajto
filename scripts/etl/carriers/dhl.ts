import { ParcelPoint } from '../../../src/types/parcel';
import { isInPoland, normalizePostalCode, roundCoord } from '../normalize';

interface DHLRawPoint {
  ID: string;
  SZ_GEOGRAFICZNA: string;
  DL_GEOGRAFICZNA: string;
  P_TYPE?: string;
  P_ICON?: string;
}

const DHL_PARTNER_LABELS: Record<string, string> = {
  zabka: 'Żabka',
  abc: 'ABC',
  lewiatan: 'Lewiatan',
  groszek: 'Groszek',
  eurosklep: 'Eurosklep',
  kolporter: 'Kolporter',
  apimarket: 'Api Market',
  moya: 'Stacja MOYA',
  point: 'POP',
};

export async function fetchDHLPoints(apiKey?: string): Promise<ParcelPoint[]> {
  const points: ParcelPoint[] = [];
  const now = new Date().toISOString();
  console.log('  [DHL] Rozpoczynam pobieranie bazy DHL Parcel Polska...');

  // 1. Oficjalne ogólnopolskie API Parcelshop Manager DHL (cała Polska ~24 tys. punktów)
  try {
    const url = 'https://parcelshop.dhl.pl/mapa/points';
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        'Referer': 'https://parcelshop.dhl.pl/mapa',
        'X-Requested-With': 'XMLHttpRequest',
        'Accept': 'application/json, text/javascript, */*; q=0.01'
      }
    });

    if (res.ok) {
      const items = await res.json() as DHLRawPoint[];
      console.log(`  [DHL] Odebrano ${items.length} punktów z DHL Parcelshop Manager, normalizuję...`);

      for (const item of items) {
        if (!item.ID || !item.SZ_GEOGRAFICZNA || !item.DL_GEOGRAFICZNA) continue;
        const code = String(item.ID).trim();

        const lat = roundCoord(parseFloat(item.SZ_GEOGRAFICZNA));
        const lng = roundCoord(parseFloat(item.DL_GEOGRAFICZNA));
        if (!isInPoland(lat, lng)) continue;

        const pType = String(item.P_TYPE || '').toLowerCase();
        const isAutomat = pType === 'box' || pType.includes('box') || pType.includes('parcelstation');

        let readableName = '';
        if (isAutomat) {
          readableName = `DHL BOX 24/7 ${code}`;
        } else if (pType) {
          const partnerName =
            DHL_PARTNER_LABELS[pType] || (pType.charAt(0).toUpperCase() + pType.slice(1));
          readableName =
            partnerName === 'POP'
              ? `Punkt DHL POP ${code}`
              : `Punkt DHL POP ${partnerName} ${code}`;
        } else {
          readableName = `Punkt DHL POP ${code}`;
        }

        points.push({
          id: `dhl:${code}`,
          code,
          carrier: 'dhl',
          kind: isAutomat ? 'automat' : 'punkt_partnerski',
          name: readableName,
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

      console.log(`  [DHL] Zakończono: ${points.length} działających punktów DHL.`);
      if (points.length > 0) return points;
    }
  } catch (err) {
    console.warn('  [DHL Parcelshop Manager] Ostrzeżenie przy pobieraniu API:', err);
  }

  // 2. Fallback z kluczem DHL Unified API (tylko jeśli Parcelshop Manager nie odpowie)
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
        if (points.length > 0) {
          console.log(`  [DHL] Pobrano ${points.length} punktów z oficjalnego DHL Unified API.`);
          return points;
        }
      }
    } catch (err) {
      console.warn('  [DHL API] Błąd pobierania Unified API:', err);
    }
  }

  return points;
}
