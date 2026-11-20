import { z } from 'zod';

export type CarrierId = 'inpost' | 'dpd' | 'dhl' | 'gls' | 'poczta';
export type PointKind = 'automat' | 'punkt_partnerski' | 'placowka_pocztowa';

export interface ParcelPoint {
  id: string;               // unikalny klucz np. "inpost:WAW22A", "gls:6160162437"
  code: string;             // kod do skopiowania (WAW22A, PL14509, SAP, GLS ID, PNI)
  carrier: CarrierId;
  kind: PointKind;
  name: string;             // polska czytelna nazwa
  street: string;
  buildingNumber: string;
  postalCode: string;       // format XX-XXX
  city: string;
  voivodeship?: string;
  lat: number;              // zaokrąglone do 5 miejsc po przecinku
  lng: number;              // zaokrąglone do 5 miejsc po przecinku
  locationHint?: string;    // wskazówka, np. "Przy wejściu głównym"
  openingHours: string;     // format czytelny, np. "Całodobowo (24/7)" lub "Pn–Pt 08:00–20:00"
  is247: boolean;
  canSend: boolean;         // obsługa nadania paczki
  canCollect: boolean;      // obsługa odbioru paczki
  labelFree: boolean;       // nadanie bez etykiety (np. aplikacja / kod QR)
  cardPayment: boolean;     // płatność kartą / BLIK
  source: 'official_api' | 'osm';
  updatedAt: string;        // ISO 8601
}

export const ParcelPointSchema = z.object({
  id: z.string(),
  code: z.string(),
  carrier: z.enum(['inpost', 'dpd', 'dhl', 'gls', 'poczta']),
  kind: z.enum(['automat', 'punkt_partnerski', 'placowka_pocztowa']),
  name: z.string(),
  street: z.string(),
  buildingNumber: z.string(),
  postalCode: z.string(),
  city: z.string(),
  voivodeship: z.string().optional(),
  lat: z.number().min(49.00).max(54.84),
  lng: z.number().min(14.12).max(24.15),
  locationHint: z.string().optional(),
  openingHours: z.string(),
  is247: z.boolean(),
  canSend: z.boolean(),
  canCollect: z.boolean(),
  labelFree: z.boolean(),
  cardPayment: z.boolean(),
  source: z.enum(['official_api', 'osm']),
  updatedAt: z.string(),
});

export interface CarrierMeta {
  id: CarrierId;
  name: string;
  shortName: string;
  brandColor: string;
  textColor: string;
  badgeBg: string;
  badgeBorder: string;
  dotColor: string;
}

export const CARRIER_CONFIG: Record<CarrierId, CarrierMeta> = {
  inpost: {
    id: 'inpost',
    name: 'InPost (Paczkomat® / PaczkoPunkt)',
    shortName: 'InPost',
    brandColor: '#FFC107',
    textColor: '#1E293B',
    badgeBg: 'bg-amber-400 text-slate-900',
    badgeBorder: 'border-amber-500',
    dotColor: '#F59E0B',
  },
  dpd: {
    id: 'dpd',
    name: 'DPD Pickup (Automat / Punkt)',
    shortName: 'DPD',
    brandColor: '#DC2626',
    textColor: '#FFFFFF',
    badgeBg: 'bg-red-600 text-white',
    badgeBorder: 'border-red-700',
    dotColor: '#DC2626',
  },
  dhl: {
    id: 'dhl',
    name: 'DHL (POP / BOX 24/7)',
    shortName: 'DHL',
    brandColor: '#F59E0B',
    textColor: '#1E293B',
    badgeBg: 'bg-yellow-500 text-slate-950',
    badgeBorder: 'border-yellow-600',
    dotColor: '#D97706',
  },
  gls: {
    id: 'gls',
    name: 'GLS (ParcelShop / Automat)',
    shortName: 'GLS',
    brandColor: '#1E3A8A',
    textColor: '#FFFFFF',
    badgeBg: 'bg-blue-900 text-white',
    badgeBorder: 'border-blue-950',
    dotColor: '#1D4ED8',
  },
  poczta: {
    id: 'poczta',
    name: 'Poczta Polska / Pocztex',
    shortName: 'Pocztex / Poczta',
    brandColor: '#991B1B',
    textColor: '#FFFFFF',
    badgeBg: 'bg-rose-800 text-white',
    badgeBorder: 'border-rose-900',
    dotColor: '#9F1239',
  },
};

export interface MetaManifest {
  updatedAt: string;
  totalPoints: number;
  carrierCounts: Record<CarrierId, number>;
  sources: Record<CarrierId, 'official_api' | 'osm' | 'hybrid'>;
  bounds: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
  tileCount: number;
}
