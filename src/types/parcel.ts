import { z } from 'zod';

export type CarrierId = 'inpost' | 'dpd' | 'dhl' | 'gls' | 'poczta' | 'orlen';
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
  imageUrl?: string;        // URL do rzeczywistego zdjęcia punktu
}

export const ParcelPointSchema = z.object({
  id: z.string(),
  code: z.string(),
  carrier: z.enum(['inpost', 'dpd', 'dhl', 'gls', 'poczta', 'orlen']),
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
  imageUrl: z.string().optional(),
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
    brandColor: '#FFD100',
    textColor: '#111827',
    badgeBg: 'bg-[#FFD100] text-neutral-950 font-black',
    badgeBorder: 'border-[#E5BC00]',
    dotColor: '#F59E0B',
  },
  dpd: {
    id: 'dpd',
    name: 'DPD Pickup (Automat / Punkt)',
    shortName: 'DPD',
    brandColor: '#DC0032',
    textColor: '#FFFFFF',
    badgeBg: 'bg-[#DC0032] text-white font-bold',
    badgeBorder: 'border-[#B80028]',
    dotColor: '#DC0032',
  },
  dhl: {
    id: 'dhl',
    name: 'DHL (POP / BOX 24/7)',
    shortName: 'DHL',
    brandColor: '#FFCC00',
    textColor: '#D40511',
    badgeBg: 'bg-[#FFCC00] text-[#D40511] font-black',
    badgeBorder: 'border-[#E6B800]',
    dotColor: '#D40511',
  },
  gls: {
    id: 'gls',
    name: 'GLS (ParcelShop / Automat)',
    shortName: 'GLS',
    brandColor: '#001A9C',
    textColor: '#FFFFFF',
    badgeBg: 'bg-[#001A9C] text-white font-bold',
    badgeBorder: 'border-[#001478]',
    dotColor: '#001A9C',
  },
  poczta: {
    id: 'poczta',
    name: 'Poczta Polska / Pocztex',
    shortName: 'Pocztex / Poczta',
    brandColor: '#C7081B',
    textColor: '#FFFFFF',
    badgeBg: 'bg-[#C7081B] text-white font-bold',
    badgeBorder: 'border-[#A30616]',
    dotColor: '#C7081B',
  },
  orlen: {
    id: 'orlen',
    name: 'ORLEN Paczka (Automat / Stacja / Punkt)',
    shortName: 'ORLEN Paczka',
    brandColor: '#E2001A',
    textColor: '#FFFFFF',
    badgeBg: 'bg-[#E2001A] text-white font-bold',
    badgeBorder: 'border-[#B80015]',
    dotColor: '#E2001A',
  },
};

export interface MetaManifest {
  updatedAt: string;
  totalPoints: number;
  carrierCounts: Record<CarrierId, number>;
  sources: Record<CarrierId, 'official_api' | 'osm' | 'hybrid'>;
  bounds: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
  tileCount: number;
  tiles?: string[];
}
