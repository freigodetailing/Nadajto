import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ParcelPoint } from '../../src/types/parcel';
import { fetchInPostPoints } from './carriers/inpost';
import { fetchGLSPoints } from './carriers/gls';
import { fetchDHLPoints } from './carriers/dhl';
import { fetchDPDPoints } from './carriers/dpd';
import { fetchPocztaPoints } from './carriers/poczta';
import { packSpatialTiles } from './pack';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runETL() {
  console.log('🚀 Rozpoczynam potok ETL (PaczkoMapa PL)...');
  const outputDir = path.resolve(__dirname, '../../public/data');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Wczytaj dane testowe jako solidną bazę startową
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

  // Pobierz dane z 5 adapterów
  console.log('📡 Odpytywanie adapterów 5 sieci kurierskich...');
  const [inpostPoints, glsPoints, dhlPoints, dpdPoints, pocztaPoints] = await Promise.all([
    fetchInPostPoints(2).catch(() => []),
    fetchGLSPoints().catch(() => []),
    fetchDHLPoints(process.env.DHL_API_KEY).catch(() => []),
    fetchDPDPoints(process.env.DPD_API_KEY).catch(() => []),
    fetchPocztaPoints(process.env.POCZTA_FEED_URL).catch(() => []),
  ]);

  console.log(`  - InPost: ${inpostPoints.length} pobranych`);
  console.log(`  - GLS: ${glsPoints.length} pobranych`);
  console.log(`  - DHL: ${dhlPoints.length} pobranych`);
  console.log(`  - DPD: ${dpdPoints.length} pobranych`);
  console.log(`  - Poczta: ${pocztaPoints.length} pobranych`);

  // Połącz wszystkie punkty
  const allPointsMap = new Map<string, ParcelPoint>();

  // Najpierw punkty startowe (gwarantują obecność w Katowicach, Warszawie itd.)
  for (const p of initialPoints) {
    allPointsMap.set(p.id, p);
  }

  // Nadpisz / dołącz punkty z live API
  for (const p of [...inpostPoints, ...glsPoints, ...dhlPoints, ...dpdPoints, ...pocztaPoints]) {
    allPointsMap.set(p.id, p);
  }

  const finalPoints = Array.from(allPointsMap.values());
  console.log(`📊 Łączna liczba punktów do spakowania: ${finalPoints.length}`);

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
