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
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#FFD11A] border border-black/10 px-2 py-1 overflow-hidden ${className}`}
            title="InPost"
          >
            <img
              src={`${baseUrl}carriers/inpost.svg`}
              alt="InPost"
              className="w-auto h-5.5 sm:h-6 max-w-[84%] max-h-[70%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'dhl':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#FFD11A] border border-black/10 px-2 py-1 overflow-hidden ${className}`}
            title="DHL"
          >
            <img
              src={`${baseUrl}carriers/dhl-compact.svg`}
              alt="DHL"
              className="w-auto h-5 sm:h-5.5 max-w-[86%] max-h-[62%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'orlen':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#E3182D] border border-black/10 px-2 py-1 overflow-hidden ${className}`}
            title="ORLEN Paczka"
          >
            <img
              src={`${baseUrl}carriers/orlen-pill.svg`}
              alt="ORLEN Paczka"
              className="w-auto h-5.5 sm:h-6 max-w-[82%] max-h-[68%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'dpd':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-white border border-slate-200/85 px-2 py-1 overflow-hidden ${className}`}
            title="DPD"
          >
            <img
              src={`${baseUrl}carriers/dpd.svg`}
              alt="DPD"
              className="w-auto h-5.5 sm:h-6 max-w-[84%] max-h-[70%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'gls':
        return (
          <div
            className={`relative flex items-center justify-center select-none shrink-0 w-full h-full rounded-xl bg-[#0F3A8D] border border-black/10 px-2 py-1 overflow-hidden ${className}`}
            title="GLS"
          >
            <img
              src={`${baseUrl}carriers/gls-white.svg`}
              alt="GLS"
              className="w-auto h-5.5 sm:h-6 max-w-[84%] max-h-[66%] object-contain pointer-events-none"
            />
          </div>
        );

      case 'poczta':
        return (
          <div
            className={`relative flex items-center justify-center gap-1.5 select-none shrink-0 w-full h-full rounded-xl bg-[#D6192C] border border-black/10 px-2 py-1 overflow-hidden ${className}`}
            title="Poczta Polska"
          >
            <img
              src={`${baseUrl}carriers/poczta-horn.svg`}
              alt=""
              aria-hidden="true"
              className="w-auto h-3.5 sm:h-4 max-h-[54%] object-contain pointer-events-none shrink-0"
            />
            <span className="text-[11px] sm:text-xs font-extrabold tracking-tight text-white/95 leading-none">
              Poczta
            </span>
          </div>
        );
    }
  }

  // 2. Tryb ikony kwadratowej / zaokrąglonej (Square) — łagodne obramowania bez ostrych kontrastów
  const sizeClasses: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
    sm: 'w-6 h-6 rounded-lg p-0.5',
    md: 'w-8 h-8 rounded-xl p-0.5',
    lg: 'w-11 h-11 rounded-xl p-1',
    xl: 'w-12 h-12 rounded-2xl p-1',
  };

  const bgClasses: Record<CarrierId, string> = {
    inpost: 'bg-[#FFD11A] border border-black/8',
    dhl: 'bg-[#FFD11A] border border-black/8',
    orlen: 'bg-[#E3182D] border border-black/8',
    dpd: 'bg-white border border-slate-200/85',
    gls: 'bg-[#0F3A8D] border border-black/8',
    poczta: 'bg-[#D6192C] border border-black/8',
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
    inpost: 'w-[86%] h-auto max-h-[74%]',
    dhl: 'w-[88%] h-auto max-h-[56%]',
    orlen: 'w-[82%] h-auto max-h-[70%]',
    dpd: 'w-[86%] h-auto max-h-[72%]',
    gls: 'w-[84%] h-auto max-h-[68%]',
    poczta: 'w-[80%] h-auto max-h-[68%]',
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
