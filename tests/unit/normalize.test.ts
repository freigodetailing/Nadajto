import { describe, it, expect } from 'vitest';
import { isInPoland, normalizePostalCode, roundCoord, normalizeOpeningHours } from '../../scripts/etl/normalize';

describe('Moduł normalizacji i walidacji granic Polski (ETL)', () => {
  it('poprawnie weryfikuje punkty w granicach Polski', () => {
    // Warszawa
    expect(isInPoland(52.2297, 21.0122)).toBe(true);
    // Katowice
    expect(isInPoland(50.2649, 19.0238)).toBe(true);
    // Gdańsk
    expect(isInPoland(54.3520, 18.6466)).toBe(true);
    // Zakopane
    expect(isInPoland(49.2992, 19.9496)).toBe(true);
  });

  it('odrzuca punkty spoza terytorium Polski', () => {
    // Berlin (Niemcy - zbyt na zachód, lng 13.40 < 14.12)
    expect(isInPoland(52.5200, 13.4050)).toBe(false);
    // Monachium (zbyt na południe, lat 48.13 < 49.00)
    expect(isInPoland(48.1351, 11.5820)).toBe(false);
    // Londyn
    expect(isInPoland(51.5074, -0.1278)).toBe(false);
    // Koordynaty zerowe (Zatoka Gwinejska)
    expect(isInPoland(0, 0)).toBe(false);
  });

  it('normalizuje kod pocztowy do ścisłego formatu XX-XXX', () => {
    expect(normalizePostalCode('00017')).toBe('00-017');
    expect(normalizePostalCode('40098')).toBe('40-098');
    expect(normalizePostalCode('00-017')).toBe('00-017');
    expect(normalizePostalCode(' 40-098 ')).toBe('40-098');
    expect(normalizePostalCode('')).toBe('00-000');
    expect(normalizePostalCode(null)).toBe('00-000');
  });

  it('zaokrągla współrzędne do 5 miejsc po przecinku', () => {
    expect(roundCoord(52.231941234)).toBe(52.23194);
    expect(roundCoord(19.019448888)).toBe(19.01945);
  });

  it('poprawnie przetwarza godziny otwarcia i separatory # z Poczty Polskiej', () => {
    expect(normalizeOpeningHours('Pn-Pt 08:00-18:00', true)).toBe('Całodobowo (24/7)');
    expect(normalizeOpeningHours('Pn-Pt 08:00-20:00#Sb 09:00-14:00#Nd nieczynne', false)).toBe(
      'Pn-Pt 08:00-20:00\nSb 09:00-14:00\nNd nieczynne'
    );
    expect(normalizeOpeningHours('', false)).toBe('Brak informacji o godzinach');
  });
});
