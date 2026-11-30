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
  'imageUrl',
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
 * Rozpakowuje zminifikowany kafelek JSON z powrotem do pełnych obiektów ParcelPoint.
 * Szybka ścieżka dla standardowego układu kolumn TILE_COLS unika 2,7 mln lookupów po nazwach pól.
 */
export function unpackTileData(tile: CompactTileData): ParcelPoint[] {
  const { cols, rows } = tile;
  const colCount = cols.length;
  const rowCount = rows.length;
  const result = new Array<ParcelPoint>(rowCount);

  const isStandardLayout =
    colCount === TILE_COLS.length &&
    cols.every((col, idx) => col === TILE_COLS[idx]);

  if (isStandardLayout) {
    for (let r = 0; r < rowCount; r++) {
      const row = rows[r];
      result[r] = {
        id: row[0] as string,
        code: row[1] as string,
        carrier: row[2] as ParcelPoint['carrier'],
        kind: row[3] as ParcelPoint['kind'],
        name: row[4] as string,
        street: row[5] as string,
        buildingNumber: row[6] as string,
        postalCode: row[7] as string,
        city: row[8] as string,
        lat: row[9] as number,
        lng: row[10] as number,
        openingHours: row[11] as string,
        is247: row[12] as boolean,
        canSend: row[13] as boolean,
        canCollect: row[14] as boolean,
        labelFree: row[15] as boolean,
        cardPayment: row[16] as boolean,
        source: row[17] as ParcelPoint['source'],
        imageUrl: row[18] as string | undefined,
      } as ParcelPoint;
    }
    return result;
  }

  for (let r = 0; r < rowCount; r++) {
    const row = rows[r];
    const obj: Record<string, unknown> = {};
    for (let c = 0; c < colCount; c++) {
      obj[cols[c]] = row[c];
    }
    result[r] = obj as unknown as ParcelPoint;
  }
  return result;
}
