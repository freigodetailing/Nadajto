import React from 'react';
import { CarrierId } from '../types/parcel';

const baseUrl = import.meta.env.BASE_URL || '/';

interface CarrierBadgeProps {
  carrier: CarrierId;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'pill';
  className?: string;
}

export const CarrierBadge: React.FC<CarrierBadgeProps> = React.memo(({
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
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#FFCB00] border border-[#E5B700] px-1.5 py-0.5 shadow-2xs overflow-hidden ${className}`}
            title="InPost"
          >
            <img
              src={`${baseUrl}carriers/inpost.svg`}
              alt="InPost"
              className="w-auto h-6 sm:h-7 max-w-[90%] max-h-[78%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'dhl':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#FFCC00] border border-[#E6B800] px-1.5 py-0.5 shadow-2xs overflow-hidden ${className}`}
            title="DHL"
          >
            <img
              src={`${baseUrl}carriers/dhl-compact.svg`}
              alt="DHL"
              className="w-auto h-5 sm:h-6 max-w-[90%] max-h-[68%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'orlen':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#EB001B] border border-[#C70017] px-1.5 py-0.5 shadow-2xs overflow-hidden ${className}`}
            title="ORLEN Paczka"
          >
            <img
              src={`${baseUrl}carriers/orlen-pill.svg`}
              alt="ORLEN Paczka"
              className="w-auto h-6 sm:h-6.5 max-w-[86%] max-h-[74%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'dpd':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-white border border-zinc-200/90 px-1.5 py-0.5 shadow-2xs overflow-hidden ${className}`}
            title="DPD"
          >
            <img
              src={`${baseUrl}carriers/dpd.svg`}
              alt="DPD"
              className="w-auto h-6 sm:h-6.5 max-w-[88%] max-h-[74%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'gls':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#002B7F] border border-[#001F5C] px-1.5 py-0.5 shadow-2xs overflow-hidden ${className}`}
            title="GLS"
          >
            <img
              src={`${baseUrl}carriers/gls-white.svg`}
              alt="GLS"
              className="w-auto h-6 sm:h-6.5 max-w-[88%] max-h-[72%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'poczta':
        return (
          <div
            className={`relative flex items-center justify-center gap-1 select-none shrink-0 w-full h-full rounded-xl bg-[#D0021B] border border-[#A80015] px-1.5 py-0.5 shadow-2xs overflow-hidden ${className}`}
            title="Poczta Polska"
          >
            <img
              src={`${baseUrl}carriers/poczta-horn.svg`}
              alt=""
              aria-hidden="true"
              className="w-auto h-4 sm:h-4 max-h-[58%] object-contain pointer-events-none shrink-0"
            />
            <span className="text-[11px] sm:text-xs font-extrabold tracking-tight text-white leading-none">
              Poczta
            </span>
          </div>
        );
    }
  }

  // 2. Tryb ikony kwadratowej / zaokrąglonej (Square) — dla kart punktów i listy
  const sizeClasses: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
    sm: 'w-6 h-6 rounded-lg p-0.5',
    md: 'w-8 h-8 rounded-xl p-0.5',
    lg: 'w-11 h-11 rounded-xl p-0.5',
    xl: 'w-12 h-12 rounded-2xl p-1',
  };

  const bgClasses: Record<CarrierId, string> = {
    inpost: 'bg-[#FFCB00] border border-[#E5B700] shadow-2xs',
    dhl: 'bg-[#FFCC00] border border-[#E6B800] shadow-2xs',
    orlen: 'bg-[#EB001B] border border-[#C70017] shadow-2xs',
    dpd: 'bg-white border border-zinc-200/90 shadow-2xs',
    gls: 'bg-[#002B7F] border border-[#001F5C] shadow-2xs',
    poczta: 'bg-[#D0021B] border border-[#A80015] shadow-2xs',
  };

  const logoSrc: Record<CarrierId, string> = {
    inpost: `${baseUrl}carriers/inpost.svg`,
    dhl: `${baseUrl}carriers/dhl-compact.svg`,
    orlen: `${baseUrl}carriers/orlen-pill.svg`,
    dpd: `${baseUrl}carriers/dpd.svg`,
    gls: `${baseUrl}carriers/gls-white.svg`,
    poczta: `${baseUrl}carriers/poczta-horn.svg`,
  };

  const innerImgClass: Record<CarrierId, string> = {
    inpost: 'w-[92%] h-auto max-h-[80%]',
    dhl: 'w-[94%] h-auto max-h-[62%]',
    orlen: 'w-[86%] h-auto max-h-[76%]',
    dpd: 'w-[90%] h-auto max-h-[76%]',
    gls: 'w-[88%] h-auto max-h-[74%]',
    poczta: 'w-[84%] h-auto max-h-[74%]',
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
});

CarrierBadge.displayName = 'CarrierBadge';
