import fs from 'fs';
import path from 'path';
import { ParcelPoint, MetaManifest, CarrierId } from '../../src/types/parcel';
import { POLAND_BBOX } from './normalize';
import { TILE_COLS, CompactTileData, getTileCoordinates } from '../../src/types/tiles';

export { TILE_COLS, getTileCoordinates };
export type { CompactTileData };

/**
 * Pakuje punkty do siatki kafelków JSON w public/data/tiles/ i manifestu meta.json
 */
export function packSpatialTiles(points: ParcelPoint[], outputDir: string): MetaManifest {
  const tilesDir = path.join(outputDir, 'tiles');
  if (!fs.existsSync(tilesDir)) {
    fs.mkdirSync(tilesDir, { recursive: true });
  }

  const carrierCounts: Record<CarrierId, number> = {
    inpost: 0,
    dpd: 0,
    dhl: 0,
    gls: 0,
    poczta: 0,
    orlen: 0,
  };

  const tileBuckets: Map<string, (string | number | boolean | undefined)[][]> = new Map();

  for (const p of points) {
    carrierCounts[p.carrier] = (carrierCounts[p.carrier] || 0) + 1;

    const { x, y } = getTileCoordinates(p.lat, p.lng, 6);
    const key = `${x}_${y}`;

    if (!tileBuckets.has(key)) {
      tileBuckets.set(key, []);
    }

    const row = TILE_COLS.map((col) => p[col]);
    tileBuckets.get(key)!.push(row);
  }

  let tileCount = 0;
  for (const [key, rows] of tileBuckets.entries()) {
    const tileData: CompactTileData = {
      cols: TILE_COLS,
      rows,
    };
    const filePath = path.join(tilesDir, `${key}.json`);
    fs.writeFileSync(filePath, JSON.stringify(tileData), 'utf-8');
    tileCount++;
  }

  const manifest: MetaManifest = {
    updatedAt: new Date().toISOString(),
    totalPoints: points.length,
    carrierCounts,
    sources: {
      inpost: 'official_api',
      gls: 'official_api',
      dhl: 'official_api',
      dpd: 'official_api',
      poczta: 'official_api',
      orlen: 'official_api',
    },
    bounds: [POLAND_BBOX.minLng, POLAND_BBOX.minLat, POLAND_BBOX.maxLng, POLAND_BBOX.maxLat],
    tileCount,
    tiles: Array.from(tileBuckets.keys()),
  };

  fs.writeFileSync(path.join(outputDir, 'meta.json'), JSON.stringify(manifest, null, 2), 'utf-8');
  return manifest;
}
