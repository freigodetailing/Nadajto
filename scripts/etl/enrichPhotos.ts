import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CarrierId, ParcelPoint } from '../../src/types/parcel';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface OverpassElement {
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
];

function detectCarrierFromTags(tags: Record<string, string>): CarrierId | null {
  const combined = `${tags.brand || ''} ${tags.operator || ''} ${tags.network || ''}`.toLowerCase();
  if (combined.includes('dhl')) return 'dhl';
  if (combined.includes('dpd')) return 'dpd';
  if (combined.includes('orlen')) return 'orlen';
  if (combined.includes('poczt')) return 'poczta';
  if (combined.includes('gls')) return 'gls';
  return null;
}

function resolveDirectImageUrl(tags: Record<string, string>): string | null {
  const rawImage = tags.image?.trim();
  if (rawImage && /^https?:\/\//i.test(rawImage)) {
    // Odrzucamy linki do albumów HTML (np. photos.app.goo.gl), akceptujemy bezpośrednie obrazy i zaufane CDN
    if (
      /\.(jpe?g|png|webp)(\?.*)?$/i.test(rawImage) ||
      rawImage.includes('punkty.dhl.com/foto/') ||
      rawImage.includes('blisko.dpd.com.pl/pickup/') ||
      rawImage.includes('upload.wikimedia.org/')
    ) {
      return rawImage;
    }
  }

  const commons = tags.wikimedia_commons?.trim();
  if (commons && /^File:/i.test(commons)) {
    const fileName = commons.replace(/^File:/i, '').trim();
    if (fileName) {
      return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName)}?width=800`;
    }
  }

  return null;
}

/**
 * Wzbogaca punkty DHL, DPD, ORLEN Paczka, Poczty Polskiej i GLS o prawdziwe zdjęcia
 * z OpenStreetMap (w tym bezpośrednie linki CDN DHL/DPD oraz Wikimedia Commons).
 */
export async function enrichPointsWithOsmPhotos(points: ParcelPoint[]): Promise<number> {
  let matchedCount = 0;

  // 1. Gwarantowana baza zweryfikowanych zdjęć z repozytorium (działa niezawodnie także w GitHub Actions)
  const fixturePath = path.resolve(__dirname, 'fixtures/osm-photos.json');
  const byPointId = new Map<string, ParcelPoint>();
  for (const p of points) {
    if (p.carrier !== 'inpost') {
      byPointId.set(p.id, p);
    }
  }

  if (fs.existsSync(fixturePath)) {
    try {
      const cachedMap = JSON.parse(fs.readFileSync(fixturePath, 'utf-8')) as Record<string, string>;
      for (const [id, url] of Object.entries(cachedMap)) {
        const pt = byPointId.get(id);
        if (pt && !pt.imageUrl && url) {
          pt.imageUrl = url;
          matchedCount++;
        }
      }
    } catch (err) {
      console.warn('  [OSM Photos] Nie udało się wczytać fixtures/osm-photos.json:', err);
    }
  }

  // 2. Próba dociągnięcia nowych zdjęć z Overpass API na żywo
  const query = `
[out:json][timeout:45];
(
  node["amenity"="parcel_locker"]["brand"~"DHL|DPD|Orlen|Pocztex|Poczta|GLS",i]["image"](49.0,14.12,54.84,24.15);
  node["amenity"="parcel_locker"]["brand"~"DHL|DPD|Orlen|Pocztex|Poczta|GLS",i]["wikimedia_commons"](49.0,14.12,54.84,24.15);
);
out body;
`;

  let elements: OverpassElement[] = [];

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45000);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Nadajto-ETL/1.0',
        },
        body: 'data=' + encodeURIComponent(query),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.ok) {
        const data = (await res.json()) as { elements?: OverpassElement[] };
        elements = data.elements || [];
        break;
      }
    } catch {
      // Spróbuj kolejnego mirrora Overpass
    }
  }

  if (elements.length === 0) {
    console.log(`  [OSM Photos] Overpass niedostępny — zachowano ${matchedCount} zdjęć z bazy lokalnej.`);
    return matchedCount;
  }

  // Indeks pomocniczy po carrier+code oraz lista punktów wg przewoźnika do dopasowania przestrzennego <= 35 m
  const byCarrierCode = new Map<string, ParcelPoint>();
  const byCarrier: Record<CarrierId, ParcelPoint[]> = {
    inpost: [],
    dhl: [],
    dpd: [],
    orlen: [],
    poczta: [],
    gls: [],
  };

  for (const p of points) {
    if (p.carrier === 'inpost') continue;
    byCarrier[p.carrier].push(p);
    if (p.code) {
      byCarrierCode.set(`${p.carrier}:${p.code.toUpperCase()}`, p);
    }
  }

  for (const el of elements) {
    const tags = el.tags;
    if (!tags) continue;

    const carrier = detectCarrierFromTags(tags);
    if (!carrier) continue;

    const imageUrl = resolveDirectImageUrl(tags);
    if (!imageUrl) continue;

    const ref = tags.ref?.trim().toUpperCase();
    let target: ParcelPoint | undefined = ref ? byCarrierCode.get(`${carrier}:${ref}`) : undefined;

    if (!target) {
      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (lat !== undefined && lng !== undefined) {
        const candidates = byCarrier[carrier];
        let bestDistSq = 35 * 35; // maksymalnie 35 metrów
        for (let i = 0; i < candidates.length; i++) {
          const p = candidates[i];
          if (Math.abs(p.lat - lat) > 0.0005 || Math.abs(p.lng - lng) > 0.0008) continue;
          const dLatM = (p.lat - lat) * 111195;
          const dLngM = (p.lng - lng) * 68900;
          const distSq = dLatM * dLatM + dLngM * dLngM;
          if (distSq <= bestDistSq) {
            bestDistSq = distSq;
            target = p;
          }
        }
      }
    }

    if (target && !target.imageUrl) {
      target.imageUrl = imageUrl;
      matchedCount++;
    }
  }

  console.log(`  [OSM Photos] Przypisano ${matchedCount} prawdziwych zdjęć dla DHL/DPD/ORLEN/Pocztex/GLS.`);
  return matchedCount;
}
