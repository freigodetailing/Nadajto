import { describe, it, expect } from 'vitest';
import { getTileCoordinates, unpackTileData, CompactTileData } from '../../src/types/tiles';
import { ParcelPoint } from '../../src/types/parcel';

describe('Siatka kafelków przestrzennych (pack / unpack)', () => {
  it('oblicza poprawne indeksy kafelków zoom 6 dla Polski', () => {
    // Warszawa (~52.23, 21.01)
    const wwa = getTileCoordinates(52.23, 21.01, 6);
    expect(wwa.x).toBeGreaterThanOrEqual(34);
    expect(wwa.x).toBeLessThanOrEqual(36);
    expect(wwa.y).toBeGreaterThanOrEqual(20);
    expect(wwa.y).toBeLessThanOrEqual(22);

    // Katowice (~50.26, 19.02)
    const kato = getTileCoordinates(50.26, 19.02, 6);
    expect(kato.x).toBeGreaterThanOrEqual(34);
    expect(kato.y).toBeGreaterThanOrEqual(20);
  });

  it('bezbłędnie rozpakowuje kompaktowy kafelek tabelaryczny', () => {
    const compactTile: CompactTileData = {
      cols: ['id', 'code', 'carrier', 'kind', 'name', 'street', 'city', 'lat', 'lng', 'is247', 'canSend', 'cardPayment'],
      rows: [
        ['inpost:WAW22A', 'WAW22A', 'inpost', 'automat', 'Paczkomat® WAW22A', 'Marszałkowska', 'Warszawa', 52.23194, 21.00892, true, true, true],
        ['dpd:PL14509', 'PL14509', 'dpd', 'automat', 'DPD Station PL14509', 'Marszałkowska', 'Warszawa', 52.23180, 21.00880, true, true, true],
      ],
    };

    const unpacked: ParcelPoint[] = unpackTileData(compactTile);
    expect(unpacked).toHaveLength(2);
    expect(unpacked[0].id).toBe('inpost:WAW22A');
    expect(unpacked[0].code).toBe('WAW22A');
    expect(unpacked[0].city).toBe('Warszawa');
    expect(unpacked[0].is247).toBe(true);

    expect(unpacked[1].id).toBe('dpd:PL14509');
    expect(unpacked[1].carrier).toBe('dpd');
  });
});
