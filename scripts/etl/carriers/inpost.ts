import { ParcelPoint } from '../../../src/types/parcel';
import { isInPoland, normalizePostalCode, roundCoord } from '../normalize';

interface InPostPointRaw {
  name: string;
  type: string[] | string;
  status: string;
  location: {
    latitude: number;
    longitude: number;
  };
  location_description?: string;
  address?: {
    line1?: string;
    line2?: string;
  };
  address_details?: {
    city?: string;
    province?: string;
    post_code?: string;
    street?: string;
    building_number?: string;
  };
  location_247?: boolean;
  payment_available?: boolean;
  functions?: string[];
  operating_hours?: string;
  image_url?: string;
}

export async function fetchInPostPoints(maxPages?: number): Promise<ParcelPoint[]> {
  const points: ParcelPoint[] = [];
  const now = new Date().toISOString();
  console.log('  [InPost] Rozpoczynam pobieranie bazy InPost...');

  try {
    let page = 1;
    let totalPages = maxPages || 100;

    while (page <= totalPages) {
      const url = `https://api-shipx-pl.easypack24.net/v1/points?per_page=5000&page=${page}`;
      const res = await fetch(url, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'PaczkoMapa/1.0 (kontakt@paczkamapa.pl)'
        }
      });

      if (!res.ok) {
        console.warn(`  [InPost] Odpowiedź HTTP ${res.status} na stronie ${page}`);
        break;
      }

      const data = await res.json() as { items?: InPostPointRaw[]; total_pages?: number; count?: number };
      const items = data.items || [];
      if (items.length === 0) break;

      if (!maxPages && data.total_pages) {
        totalPages = data.total_pages;
      }

      for (const item of items) {
        // Obowiązkowy filtr statusu (API potrafi ignorować query status=Operating)
        if (item.status !== 'Operating') continue;

        const lat = roundCoord(item.location.latitude);
        const lng = roundCoord(item.location.longitude);
        if (!isInPoland(lat, lng)) continue;

        const isAutomat = Array.isArray(item.type)
          ? item.type.includes('parcel_locker')
          : item.type === 'parcel_locker';
        const functions = item.functions || [];

        points.push({
          id: `inpost:${item.name}`,
          code: item.name,
          carrier: 'inpost',
          kind: isAutomat ? 'automat' : 'punkt_partnerski',
          name: isAutomat ? `Paczkomat® ${item.name}` : `PaczkoPunkt ${item.name}`,
          street: item.address_details?.street || item.address?.line1 || '',
          buildingNumber: item.address_details?.building_number || item.address?.line2 || '',
          postalCode: normalizePostalCode(item.address_details?.post_code),
          city: item.address_details?.city || '',
          voivodeship: item.address_details?.province,
          lat,
          lng,
          locationHint: item.location_description,
          openingHours: item.location_247 ? 'Całodobowo (24/7)' : (item.operating_hours || 'Pn–Pt 08:00–18:00'),
          is247: !!item.location_247,
          canSend: functions.includes('standard_send') || true,
          canCollect: functions.includes('standard_collect') || true,
          labelFree: isAutomat,
          cardPayment: !!item.payment_available,
          source: 'official_api',
          updatedAt: now,
          imageUrl: item.image_url || (isAutomat ? `https://static.easypack24.net/points/pl/images/${encodeURIComponent(item.name)}.jpg` : undefined),
        });
      }

      console.log(`  [InPost] Pobrana strona ${page}/${totalPages} (${points.length} punktów dotychczas)`);
      if (page >= totalPages) break;
      page++;

      // Krótka pauza 100ms pomiędzy stronicami
      await new Promise((r) => setTimeout(r, 100));
    }
  } catch (err) {
    console.warn('  [InPost ETL] Ostrzeżenie przy pobieraniu API:', err);
  }

  console.log(`  [InPost] Zakończono: ${points.length} działających punktów InPost.`);
  return points;
}
