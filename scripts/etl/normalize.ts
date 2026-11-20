export const POLAND_BBOX = {
  minLat: 49.00,
  maxLat: 54.84,
  minLng: 14.12,
  maxLng: 24.15,
};

/**
 * Sprawdza czy współrzędne leżą w granicach terytorium Polski
 */
export function isInPoland(lat: number, lng: number): boolean {
  return (
    lat >= POLAND_BBOX.minLat &&
    lat <= POLAND_BBOX.maxLat &&
    lng >= POLAND_BBOX.minLng &&
    lng <= POLAND_BBOX.maxLng
  );
}

/**
 * Normalizuje polski kod pocztowy do ścisłego formatu XX-XXX
 */
export function normalizePostalCode(code: string | null | undefined): string {
  if (!code) return '00-000';
  const clean = code.replace(/\D/g, '');
  if (clean.length === 5) {
    return `${clean.slice(0, 2)}-${clean.slice(2)}`;
  }
  return code.trim();
}

/**
 * Zaokrągla współrzędne do 5 miejsc po przecinku (~1.1 metra dokładności)
 */
export function roundCoord(val: number): number {
  return Math.round(val * 100000) / 100000;
}

/**
 * Normalizuje godziny otwarcia rozdzielane znakami nowej linii lub #
 */
export function normalizeOpeningHours(raw: string | null | undefined, is247: boolean): string {
  if (is247) return 'Całodobowo (24/7)';
  if (!raw || !raw.trim()) return 'Brak informacji o godzinach';
  
  // Jeśli zawiera separatory # (jak w Poczcie Polskiej), zamień na czytelną listę
  return raw
    .split('#')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n');
}
