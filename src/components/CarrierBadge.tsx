import React from 'react';
import { CarrierId } from '../types/parcel';

const baseUrl = import.meta.env.BASE_URL || '/';

interface CarrierBadgeProps {
  carrier: CarrierId;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'pill';
  className?: string;
}

export const CarrierBadge: React.FC<CarrierBadgeProps> = ({
  carrier,
  size = 'md',
  className = '',
}) => {
  // 1. Tryb podłużnej kapsułki (Pill) — dla przycisków filtrów
  if (size === 'pill') {
    switch (carrier) {
      case 'inpost':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#FFCB00] border border-[#E5B700] px-1.5 py-1 shadow-2xs overflow-hidden ${className}`}
            title="InPost"
          >
            <img
              src={`${baseUrl}carriers/inpost.svg`}
              alt="InPost"
              className="w-auto h-6 sm:h-7 max-w-[88%] max-h-[72%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'dhl':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#FFCC00] border border-[#E6B800] px-1.5 py-1 shadow-2xs overflow-hidden ${className}`}
            title="DHL"
          >
            <img
              src={`${baseUrl}carriers/dhl.svg`}
              alt="DHL"
              className="w-auto h-5 sm:h-5.5 max-w-[88%] max-h-[58%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'orlen':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#EB001B] border border-[#C70017] px-1.5 py-1 shadow-2xs overflow-hidden ${className}`}
            title="ORLEN Paczka"
          >
            <img
              src={`${baseUrl}carriers/orlen-pill.svg`}
              alt="ORLEN Paczka"
              className="w-auto h-6 sm:h-6.5 max-w-[85%] max-h-[70%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'dpd':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-white border border-zinc-200/90 px-1.5 py-1 shadow-2xs overflow-hidden ${className}`}
            title="DPD"
          >
            <img
              src={`${baseUrl}carriers/dpd.svg`}
              alt="DPD"
              className="w-auto h-6 sm:h-6.5 max-w-[86%] max-h-[72%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'gls':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#002B7F] border border-[#001F5C] px-1.5 py-1 shadow-2xs overflow-hidden ${className}`}
            title="GLS"
          >
            <img
              src={`${baseUrl}carriers/gls-white.svg`}
              alt="GLS"
              className="w-auto h-6 sm:h-6.5 max-w-[88%] max-h-[70%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'poczta':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#D0021B] border border-[#A80015] px-1.5 py-1 shadow-2xs overflow-hidden ${className}`}
            title="Poczta Polska"
          >
            <img
              src={`${baseUrl}carriers/poczta-white.svg`}
              alt="Poczta Polska"
              className="w-auto h-5 sm:h-5.5 max-w-[90%] max-h-[55%] object-contain pointer-events-none"
            />
          </div>
        );
    }
  }

  // 2. Tryb ikony kwadratowej / zaokrąglonej (Square) — dla kart punktów i listy
  const sizeClasses: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
    sm: 'w-6 h-6 rounded-lg p-0.5',
    md: 'w-8 h-8 rounded-xl p-0.5',
    lg: 'w-12 h-12 rounded-2xl p-1',
    xl: 'w-14 h-14 rounded-2xl p-1.5',
  };

  const bgClasses: Record<CarrierId, string> = {
    inpost: 'bg-[#FFCB00] border border-[#E5B700] shadow-2xs',
    dhl: 'bg-[#FFCC00] border border-[#E6B800] shadow-2xs',
    orlen: 'bg-[#EB001B] border border-[#C70017] shadow-2xs',
    dpd: 'bg-white border border-zinc-200/90 shadow-2xs',
    gls: 'bg-[#002B7F] border border-[#001F5C] shadow-2xs',
    poczta: 'bg-[#D0021B] border border-[#A80015] shadow-2xs',
  };

  // Dopasowanie logo w formacie kwadratowym:
  // Dla Poczty Polskiej używamy ikonicznej, czystej trąbki pocztowej w bieli (poczta-horn.svg),
  // dzięki czemu w kwadracie 48x48 symbol jest ogromny, wyrazisty i czytelny z daleka!
  const logoSrc: Record<CarrierId, string> = {
    inpost: `${baseUrl}carriers/inpost.svg`,
    dhl: `${baseUrl}carriers/dhl.svg`,
    orlen: `${baseUrl}carriers/orlen.svg`,
    dpd: `${baseUrl}carriers/dpd.svg`,
    gls: `${baseUrl}carriers/gls-white.svg`,
    poczta: `${baseUrl}carriers/poczta-horn.svg`,
  };

  // Specyficzne dopasowanie proporcji dla każdego przewoźnika w kwadracie
  const innerImgClass: Record<CarrierId, string> = {
    inpost: 'w-[88%] h-auto max-h-[75%]',
    dhl: 'w-[94%] h-auto max-h-[48%]',
    orlen: 'w-[84%] h-[84%]',
    dpd: 'w-[86%] h-auto max-h-[75%]',
    gls: 'w-[88%] h-auto max-h-[70%]',
    poczta: 'w-[78%] h-auto max-h-[70%]',
  };

  return (
    <div
      className={`relative flex items-center justify-center select-none overflow-hidden shrink-0 ${sizeClasses[size as 'sm' | 'md' | 'lg' | 'xl']} ${bgClasses[carrier]} ${className}`}
      title={carrier.toUpperCase()}
    >
      <img
        src={logoSrc[carrier]}
        alt={carrier}
        className={`${innerImgClass[carrier]} object-contain pointer-events-none`}
      />
    </div>
  );
};
