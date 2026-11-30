import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ParcelPoint } from '../../src/types/parcel';
import { fetchInPostPoints } from './carriers/inpost';
import { fetchGLSPoints } from './carriers/gls';
import { fetchDHLPoints } from './carriers/dhl';
import { fetchDPDPoints } from './carriers/dpd';
import { fetchPocztaPoints } from './carriers/poczta';
import { fetchOrlenPoints } from './carriers/orlen';
import { enrichPointsWithOsmPhotos } from './enrichPhotos';
import { packSpatialTiles } from './pack';

// Wyłącz weryfikację certyfikatu TLS dla rządowego certyfikatu Poczty Polskiej
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runETL() {
  console.log('🚀 Rozpoczynam potok ETL (PaczkoMapa PL)...');
  const outputDir = path.resolve(__dirname, '../../public/data');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Wczytaj dane testowe jako solidną bazę startową (dane adresowe)
  const samplePath = path.resolve(__dirname, 'fixtures/sample-pl.json');
  let initialPoints: ParcelPoint[] = [];
  if (fs.existsSync(samplePath)) {
    try {
      initialPoints = JSON.parse(fs.readFileSync(samplePath, 'utf-8')) as ParcelPoint[];
      console.log(`📦 Wczytano ${initialPoints.length} punktów z zestawu startowego.`);
    } catch (e) {
      console.warn('Nie udało się wczytać zestawu startowego:', e);
    }
  }

  // Pobierz dane z 6 adapterów na żywo
  console.log('📡 Odpytywanie oficjalnych API 6 sieci kurierskich na terenie całej Polski...');
  const [inpostPoints, glsPoints, dhlPoints, dpdPoints, pocztaPoints, orlenPoints] = await Promise.all([
    fetchInPostPoints().catch((err) => {
      console.error('Błąd InPost:', err);
      return [];
    }),
    fetchGLSPoints().catch((err) => {
      console.error('Błąd GLS:', err);
      return [];
    }),
    fetchDHLPoints(process.env.DHL_API_KEY).catch((err) => {
      console.error('Błąd DHL:', err);
      return [];
    }),
    fetchDPDPoints(process.env.DPD_API_KEY).catch((err) => {
      console.error('Błąd DPD:', err);
      return [];
    }),
    fetchPocztaPoints(process.env.POCZTA_FEED_URL).catch((err) => {
      console.error('Błąd Poczta:', err);
      return [];
    }),
    fetchOrlenPoints().catch((err) => {
      console.error('Błąd ORLEN:', err);
      return [];
    }),
  ]);

  console.log('📊 Podsumowanie pobranych punktów:');
  console.log(`  - InPost: ${inpostPoints.length} punktów`);
  console.log(`  - GLS: ${glsPoints.length} punktów`);
  console.log(`  - DHL: ${dhlPoints.length} punktów`);
  console.log(`  - DPD: ${dpdPoints.length} punktów`);
  console.log(`  - Poczta Polska / Pocztex: ${pocztaPoints.length} punktów`);
  console.log(`  - ORLEN Paczka: ${orlenPoints.length} punktów`);

  // Połącz wszystkie punkty
  const allPointsMap = new Map<string, ParcelPoint>();

  // Punkty startowe (bogate w szczegóły adresowe)
  for (const p of initialPoints) {
    allPointsMap.set(p.id, p);
  }

  // Nadpisz / dołącz punkty z live API
  for (const p of [
    ...inpostPoints,
    ...glsPoints,
    ...dhlPoints,
    ...dpdPoints,
    ...pocztaPoints,
    ...orlenPoints,
  ]) {
    allPointsMap.set(p.id, p);
  }

  const finalPoints = Array.from(allPointsMap.values());
  console.log(`📊 Łączna ogólnopolska liczba punktów do spakowania: ${finalPoints.length}`);

  // Wzbogać punkty pozostałych przewoźników (DHL, DPD, ORLEN, Pocztex, GLS) o prawdziwe zdjęcia z OpenStreetMap/Wikimedia
  await enrichPointsWithOsmPhotos(finalPoints);

  // Generuj siatkę kafelków JSON oraz meta.json
  const manifest = packSpatialTiles(finalPoints, outputDir);
  console.log(`✅ Zapisano manifest: ${manifest.totalPoints} punktów w ${manifest.tileCount} kafelkach.`);

  // Zapisz również GeoJSON (przydatny dla Tippecanoe oraz podglądu Spatial Explorer w IDE)
  const geojson = {
    type: 'FeatureCollection',
    features: finalPoints.map(p => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [p.lng, p.lat],
      },
      properties: {
        id: p.id,
        code: p.code,
        carrier: p.carrier,
        kind: p.kind,
        name: p.name,
        street: p.street,
        buildingNumber: p.buildingNumber,
        postalCode: p.postalCode,
        city: p.city,
        is247: p.is247,
        canSend: p.canSend,
        canCollect: p.canCollect,
        cardPayment: p.cardPayment,
        labelFree: p.labelFree,
        openingHours: p.openingHours,
      },
    })),
  };
  fs.writeFileSync(path.join(outputDir, 'points.geojson'), JSON.stringify(geojson), 'utf-8');
  console.log(`🗺️  Wygenerowano public/data/points.geojson.`);
}

runETL().catch(err => {
  console.error('❌ Błąd w potoku ETL:', err);
  process.exit(1);
});
