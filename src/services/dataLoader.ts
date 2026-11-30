import KDBush from 'kdbush';
import { around, distance } from 'geokdbush';
import { ParcelPoint, MetaManifest } from '../types/parcel';
import { CompactTileData, unpackTileData } from '../types/tiles';

export interface MultiCarrierGroup {
  groupId: string;
  points: ParcelPoint[];
  lat: number;
  lng: number;
  address: string;
}

const DEFAULT_TILES = ['35_21', '34_20', '35_20', '36_21', '34_21', '36_20'];

export class ParcelDataLoader {
  private points: ParcelPoint[] = [];
  private pointIndex: KDBush | null = null;
  private manifest: MetaManifest | null = null;
  private baseUrl: string = import.meta.env.BASE_URL || '/';

  private async fetchTile(tileId: string): Promise<ParcelPoint[]> {
    try {
      const res = await fetch(`${this.baseUrl}data/tiles/${tileId}.json`);
      if (res.ok) {
        const data = (await res.json()) as CompactTileData;
        return unpackTileData(data);
      }
    } catch {
      // Ignoruj brakujące kafelki
    }
    return [];
  }

  public async init(): Promise<ParcelPoint[]> {
    // Pobieramy meta.json oraz znane kafelki jednocześnie (oszczędność 1 RTT na starcie)
    const metaPromise = fetch(`${this.baseUrl}data/meta.json`)
      .then(async (res) => (res.ok ? ((await res.json()) as MetaManifest) : null))
      .catch((e) => {
        console.warn('Nie udało się pobrać meta.json:', e);
        return null;
      });

    const tilePromises = new Map<string, Promise<ParcelPoint[]>>();
    for (const tileId of DEFAULT_TILES) {
      tilePromises.set(tileId, this.fetchTile(tileId));
    }

    const manifest = await metaPromise;
    this.manifest = manifest;

    if (manifest?.tiles && manifest.tiles.length > 0) {
      for (const tileId of manifest.tiles) {
        if (!tilePromises.has(tileId)) {
          tilePromises.set(tileId, this.fetchTile(tileId));
        }
      }
    }

    const chunks = await Promise.all(tilePromises.values());
    let totalCount = 0;
    for (let i = 0; i < chunks.length; i++) {
      totalCount += chunks[i].length;
    }

    const loadedPoints = new Array<ParcelPoint>(totalCount);
    let offset = 0;
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      for (let j = 0; j < chunk.length; j++) {
        loadedPoints[offset++] = chunk[j];
      }
    }

    this.points = loadedPoints;
    this.rebuildIndex();
    return this.points;
  }

  private rebuildIndex() {
    if (this.points.length === 0) {
      this.pointIndex = null;
      return;
    }
    const index = new KDBush(this.points.length);
    for (const p of this.points) {
      index.add(p.lng, p.lat);
    }
    index.finish();
    this.pointIndex = index;
  }

  public getPoints(): ParcelPoint[] {
    return this.points;
  }

  public getManifest(): MetaManifest | null {
    return this.manifest;
  }

  /**
   * Zwraca N najbliższych punktów od zadanej lokalizacji GPS z użyciem geokdbush
   */
  public findNearest(lat: number, lng: number, maxResults: number = 50, maxDistanceKm?: number): { point: ParcelPoint; distanceKm: number }[] {
    if (!this.pointIndex || this.points.length === 0) return [];
    
    const rawIndices = around(this.pointIndex, lng, lat, maxResults, maxDistanceKm);
    return rawIndices.map((idx: number) => {
      const p = this.points[idx];
      const dist = distance(lng, lat, p.lng, p.lat);
      return {
        point: p,
        distanceKm: Math.round(dist * 100) / 100,
      };
    });
  }

  /**
   * Grupuje punkty współlokalizowane w promieniu <15 metrów
   */
  public getMultiCarrierGroups(pointsToGroup: ParcelPoint[] = this.points): MultiCarrierGroup[] {
    const groups: MultiCarrierGroup[] = [];
    const visited = new Set<string>();

    for (let i = 0; i < pointsToGroup.length; i++) {
      const p1 = pointsToGroup[i];
      if (visited.has(p1.id)) continue;

      const groupPoints: ParcelPoint[] = [p1];
      visited.add(p1.id);

      for (let j = i + 1; j < pointsToGroup.length; j++) {
        const p2 = pointsToGroup[j];
        if (visited.has(p2.id)) continue;

        const dLat = (p1.lat - p2.lat) * 111.32;
        const dLng = (p1.lng - p2.lng) * (111.32 * Math.cos((p1.lat * Math.PI) / 180));
        const distMeters = Math.sqrt(dLat * dLat + dLng * dLng) * 1000;

        if (distMeters <= 15) {
          groupPoints.push(p2);
          visited.add(p2.id);
        }
      }

      groups.push({
        groupId: `group_${p1.id}`,
        points: groupPoints,
        lat: p1.lat,
        lng: p1.lng,
        address: `${p1.street} ${p1.buildingNumber}, ${p1.city}`.trim(),
      });
    }

    return groups;
  }
}

export const parcelDataLoader = new ParcelDataLoader();
