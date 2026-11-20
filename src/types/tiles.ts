import { ParcelPoint } from './parcel';

export const TILE_COLS: (keyof ParcelPoint)[] = [
  'id',
  'code',
  'carrier',
  'kind',
  'name',
  'street',
  'buildingNumber',
  'postalCode',
  'city',
  'lat',
  'lng',
  'openingHours',
  'is247',
  'canSend',
  'canCollect',
  'labelFree',
  'cardPayment',
  'source',
];

export interface CompactTileData {
  cols: (keyof ParcelPoint)[];
  rows: (string | number | boolean | undefined)[][];
}

/**
 * Konwertuje współrzędne WGS84 na indeks kafelka siatki zoom 6
 */
export function getTileCoordinates(lat: number, lng: number, zoom: number = 6): { x: number; y: number } {
  const n = Math.pow(2, zoom);
  const latRad = (lat * Math.PI) / 180;
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * n);
  return { x, y };
}

/**
 * Rozpakowuje zminifikowany kafelek JSON z powrotem do pełnych obiektów ParcelPoint
 */
export function unpackTileData(tile: CompactTileData): ParcelPoint[] {
  const { cols, rows } = tile;
  return rows.map((row) => {
    const obj: any = {};
    for (let i = 0; i < cols.length; i++) {
      obj[cols[i]] = row[i];
    }
    return obj as ParcelPoint;
  });
}
