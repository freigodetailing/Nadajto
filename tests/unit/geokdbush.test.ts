import { describe, it, expect } from 'vitest';
import KDBush from 'kdbush';
import { around, distance } from 'geokdbush';
import samplePoints from '../../scripts/etl/fixtures/sample-pl.json';
import { ParcelPoint } from '../../src/types/parcel';

describe('Indeks przestrzenny KDBush i wyszukiwanie geokdbush', () => {
  const points = samplePoints as ParcelPoint[];

  it('tworzy indeks przestrzenny dla punktów testowych', () => {
    const index = new KDBush(points.length);
    for (const p of points) {
      index.add(p.lng, p.lat);
    }
    index.finish();

    expect(index.numItems).toBe(points.length);
  });

  it('odnajduje najbliższe punkty wokół dworca w Katowicach (50.2589, 19.0194)', () => {
    const index = new KDBush(points.length);
    for (const p of points) {
      index.add(p.lng, p.lat);
    }
    index.finish();

    // Katowice Dworzec PKP
    const katLat = 50.2589;
    const katLng = 19.0194;

    const nearestIds = around(index, katLng, katLat, 5);
    expect(nearestIds.length).toBeGreaterThanOrEqual(4);

    const firstPoint = points[nearestIds[0]];
    const dist = distance(katLng, katLat, firstPoint.lng, firstPoint.lat);

    // Najbliższy punkt (KAT01M) powinien być w promieniu kilkudziesięciu metrów (< 0.1 km)
    expect(dist).toBeLessThan(0.1);
    expect(firstPoint.city).toBe('Katowice');
  });

  it('odnajduje punkty w Warszawie dla współrzędnych centrum (52.23, 21.01)', () => {
    const index = new KDBush(points.length);
    for (const p of points) {
      index.add(p.lng, p.lat);
    }
    index.finish();

    const wwaLat = 52.2319;
    const wwaLng = 21.0089;

    const nearestIds = around(index, wwaLng, wwaLat, 3);
    const nearestPoint = points[nearestIds[0]];

    expect(nearestPoint.city).toBe('Warszawa');
    expect(nearestPoint.code).toBe('WAW22A');
  });
});
