import { CarrierId, ParcelPoint } from '../types/parcel';

/** Stała kolejność przewoźników używana do deterministycznego budowania kluczy ikon zbiorczych. */
export const CARRIER_DISPLAY_ORDER: CarrierId[] = [
  'inpost',
  'dhl',
  'orlen',
  'dpd',
  'gls',
  'poczta',
];

const CARRIER_ORDER_INDEX: Record<CarrierId, number> = {
  inpost: 0,
  dhl: 1,
  orlen: 2,
  dpd: 3,
  gls: 4,
  poczta: 5,
};

// Prekomputowana tabela 64 kombinacji przewoźników (bitmask 0..63) — zero alokacji w pętli 130k razy
const CARRIERS_BY_MASK: CarrierId[][] = new Array(64);
const CARRIER_KEY_BY_MASK: string[] = new Array(64);
for (let mask = 0; mask < 64; mask++) {
  const list: CarrierId[] = [];
  for (let k = 0; k < CARRIER_DISPLAY_ORDER.length; k++) {
    if ((mask & (1 << k)) !== 0) {
      list.push(CARRIER_DISPLAY_ORDER[k]);
    }
  }
  CARRIERS_BY_MASK[mask] = list;
  CARRIER_KEY_BY_MASK[mask] = list.join('_');
}

/** Promień (w metrach), poniżej którego punkty traktujemy jako jedno miejsce / punkt zbiorczy. */
export const MULTI_CARRIER_RADIUS_M = 28;

const METERS_PER_DEG_LAT = 111_195;
const METERS_PER_DEG_LNG_PL = 68_900; // ok. cos(51.7°) * 111_195 m
const CELL_SIZE_LAT = MULTI_CARRIER_RADIUS_M / METERS_PER_DEG_LAT; // ~0.000198°
const CELL_SIZE_LNG = MULTI_CARRIER_RADIUS_M / METERS_PER_DEG_LNG_PL; // ~0.000319°
const GRID_ROW_STRIDE = 131_072; // wystarczający zapas dla rozpiętości geograficznej Polski (~30k komórek)

export interface PointGroup {
  /** Stabilny identyfikator grupy (ID głównego punktu). */
  groupId: string;
  /** Reprezentatywny punkt wyświetlany domyślnie po kliknięciu grupy. */
  primaryPoint: ParcelPoint;
  /** Wszystkie punkty należące do grupy (posortowane wg przewoźnika). */
  points: ParcelPoint[];
  /** Unikalni przewoźnicy dostępni w tej lokalizacji (w stałej kolejności). */
  carriers: CarrierId[];
  /** Czy w grupie występuje co najmniej dwóch różnych przewoźników. */
  isMultiCarrier: boolean;
  /** Klucz zestawu przewoźników, np. "dhl_orlen" lub "dhl_inpost_orlen". */
  carrierKey: string;
  /** Uśrednione współrzędne grupy do osadzenia znacznika na mapie. */
  lat: number;
  lng: number;
}

export interface GroupedPointsIndex {
  groups: PointGroup[];
  /** Szybkie mapowanie ID pojedynczego punktu -> pełna lista punktów w jego lokalizacji. */
  byPointId: Map<string, ParcelPoint[]>;
  /** Szybkie mapowanie ID punktu -> obiekt grupy (w celu podświetlenia hubu na mapie). */
  groupByPointId: Map<string, PointGroup>;
  /** Szybkie mapowanie groupId -> obiekt grupy. */
  byGroupId: Map<string, PointGroup>;
}

/**
 * Grupuje przestrzennie punkty leżące w promieniu ~22 m w czasie O(n) za pomocą siatki hashującej.
 * Dzięki temu punkty różnych przewoźników pod tym samym sklepem/adresem (np. Żabka, automat obok automatu)
 * tworzą jeden czytelny znacznik zbiorczy na mapie zamiast nakładać się na siebie.
 */
export function buildSpatialPointGroups(
  points: ParcelPoint[],
  radiusMeters: number = MULTI_CARRIER_RADIUS_M
): GroupedPointsIndex {
  const radiusSq = radiusMeters * radiusMeters;
  const cellBuckets = new Map<number, number[]>();

  interface WorkingCluster {
    anchorLat: number;
    anchorLng: number;
    sumLat: number;
    sumLng: number;
    items: ParcelPoint[];
  }

  const clusters: WorkingCluster[] = [];

  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    const row = Math.floor(point.lat / CELL_SIZE_LAT);
    const col = Math.floor(point.lng / CELL_SIZE_LNG);

    let matchedClusterIdx = -1;
    let bestDistSq = radiusSq;

    // Sprawdzamy bieżącą komórkę oraz 8 sąsiadujących komórek
    for (let dr = -1; dr <= 1; dr++) {
      const rKey = (row + dr) * GRID_ROW_STRIDE;
      for (let dc = -1; dc <= 1; dc++) {
        const bucket = cellBuckets.get(rKey + col + dc);
        if (!bucket) continue;

        for (let b = 0; b < bucket.length; b++) {
          const cIdx = bucket[b];
          const cluster = clusters[cIdx];
          const dLatM = (point.lat - cluster.anchorLat) * METERS_PER_DEG_LAT;
          const dLngM = (point.lng - cluster.anchorLng) * METERS_PER_DEG_LNG_PL;
          const distSq = dLatM * dLatM + dLngM * dLngM;
          if (distSq <= bestDistSq) {
            bestDistSq = distSq;
            matchedClusterIdx = cIdx;
          }
        }
      }
    }

    if (matchedClusterIdx !== -1) {
      const cluster = clusters[matchedClusterIdx];
      cluster.items.push(point);
      cluster.sumLat += point.lat;
      cluster.sumLng += point.lng;
    } else {
      const newIdx = clusters.length;
      clusters.push({
        anchorLat: point.lat,
        anchorLng: point.lng,
        sumLat: point.lat,
        sumLng: point.lng,
        items: [point],
      });
      const key = row * GRID_ROW_STRIDE + col;
      const existingBucket = cellBuckets.get(key);
      if (existingBucket) {
        existingBucket.push(newIdx);
      } else {
        cellBuckets.set(key, [newIdx]);
      }
    }
  }

  const groups: PointGroup[] = new Array(clusters.length);
  const byPointId = new Map<string, ParcelPoint[]>();
  const groupByPointId = new Map<string, PointGroup>();
  const byGroupId = new Map<string, PointGroup>();

  for (let i = 0; i < clusters.length; i++) {
    const cluster = clusters[i];
    const items = cluster.items;

    const itemCount = items.length;
    let mask = 0;

    if (itemCount === 1) {
      mask = 1 << CARRIER_ORDER_INDEX[items[0].carrier];
    } else {
      items.sort((a, b) => {
        const carrierDiff = CARRIER_ORDER_INDEX[a.carrier] - CARRIER_ORDER_INDEX[b.carrier];
        if (carrierDiff !== 0) return carrierDiff;
        if (a.is247 !== b.is247) return a.is247 ? -1 : 1;
        return a.code < b.code ? -1 : a.code > b.code ? 1 : 0;
      });
      for (let j = 0; j < itemCount; j++) {
        mask |= 1 << CARRIER_ORDER_INDEX[items[j].carrier];
      }
    }

    const carriers = CARRIERS_BY_MASK[mask];
    const primaryPoint = items[0];
    const group: PointGroup = {
      groupId: primaryPoint.id,
      primaryPoint,
      points: items,
      carriers,
      isMultiCarrier: carriers.length > 1,
      carrierKey: CARRIER_KEY_BY_MASK[mask],
      lat: itemCount === 1 ? primaryPoint.lat : cluster.sumLat / itemCount,
      lng: itemCount === 1 ? primaryPoint.lng : cluster.sumLng / itemCount,
    };

    groups[i] = group;
    byGroupId.set(group.groupId, group);

    if (itemCount === 1) {
      byPointId.set(primaryPoint.id, items);
      groupByPointId.set(primaryPoint.id, group);
    } else {
      for (let j = 0; j < itemCount; j++) {
        const pt = items[j];
        byPointId.set(pt.id, items);
        groupByPointId.set(pt.id, group);
      }
    }
  }

  return {
    groups,
    byPointId,
    groupByPointId,
    byGroupId,
  };
}
