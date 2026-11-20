import { describe, it, expect } from 'vitest';
import { formatPointAddress, formatFullPointInfo } from '../../src/services/clipboard';
import { ParcelPoint } from '../../src/types/parcel';

describe('Formatowanie danych i schowka', () => {
  const samplePoint: ParcelPoint = {
    id: 'inpost:KAT01M',
    code: 'KAT01M',
    carrier: 'inpost',
    kind: 'automat',
    name: 'Paczkomat® KAT01M',
    street: 'ul. Młyńska',
    buildingNumber: '6',
    postalCode: '40-098',
    city: 'Katowice',
    lat: 50.25892,
    lng: 19.01944,
    locationHint: 'Przy wejściu do Galerii Katowickiej',
    openingHours: 'Całodobowo (24/7)',
    is247: true,
    canSend: true,
    canCollect: true,
    labelFree: true,
    cardPayment: true,
    source: 'official_api',
    updatedAt: '2026-11-20T12:00:00.000Z',
  };

  it('poprawnie formatuje jednoliniowy polski adres punktu', () => {
    const address = formatPointAddress(samplePoint);
    expect(address).toBe('ul. Młyńska 6, 40-098 Katowice');
  });

  it('poprawnie formatuje pełne dane punktu dla wiadomości / schowka', () => {
    const full = formatFullPointInfo(samplePoint);
    expect(full).toContain('InPost (Paczkomat® / PaczkoPunkt)');
    expect(full).toContain('KAT01M');
    expect(full).toContain('ul. Młyńska 6, 40-098 Katowice');
    expect(full).toContain('Godziny: Całodobowo (24/7)');
    expect(full).toContain('Wskazówka: Przy wejściu do Galerii Katowickiej');
  });

  it('poprawnie formatuje punkt sieci ORLEN Paczka', () => {
    const orlenPoint: ParcelPoint = {
      id: 'orlen:483894',
      code: '483894',
      carrier: 'orlen',
      kind: 'automat',
      name: 'Automat ORLEN Paczka 483894',
      street: 'Bielańska 12',
      buildingNumber: '',
      postalCode: '00-085',
      city: 'Warszawa',
      lat: 52.24552,
      lng: 21.00558,
      locationHint: 'Przy budynku Senator',
      openingHours: 'Całodobowo (24/7)',
      is247: true,
      canSend: true,
      canCollect: true,
      labelFree: true,
      cardPayment: true,
      source: 'official_api',
      updatedAt: '2026-11-20T12:00:00.000Z',
    };

    const full = formatFullPointInfo(orlenPoint);
    expect(full).toContain('ORLEN Paczka');
    expect(full).toContain('483894');
    expect(full).toContain('Bielańska 12, 00-085 Warszawa');
  });
});
