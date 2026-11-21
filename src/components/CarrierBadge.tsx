import React from 'react';
import { CarrierId } from '../types/parcel';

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
  // 1. Tryb podłużnej kapsułki (Pill) — dla przycisków filtrów i selektorów
  if (size === 'pill') {
    switch (carrier) {
      case 'inpost':
        return (
          <div className={`relative flex items-center justify-center select-none shrink-0 ${className}`} title="InPost">
            <svg viewBox="0 0 110 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
              <rect width="110" height="36" rx="10" fill="#FFCB00" />
              <rect x="0.5" y="0.5" width="109" height="35" rx="9.5" stroke="#E5B700" />
              <g transform="translate(10, 8)">
                <rect width="20" height="20" rx="5" fill="#111111" />
                <rect x="2" y="2" width="16" height="16" rx="3.5" fill="#FFCB00" />
                <path d="M10 5.5v9M6.5 9L10 5.5l3.5 3.5" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <text x="38" y="24" fill="#111111" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="18" letterSpacing="-0.5px">InPost</text>
            </svg>
          </div>
        );

      case 'dhl':
        return (
          <div className={`relative flex items-center justify-center select-none shrink-0 ${className}`} title="DHL">
            <svg viewBox="0 0 110 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
              <rect width="110" height="36" rx="10" fill="#FFCC00" />
              <rect x="0.5" y="0.5" width="109" height="35" rx="9.5" stroke="#E6B800" />
              <g transform="translate(18, 9) skewX(-13) scale(0.95)">
                <path d="M4 2h14c5.5 0 9 2.8 9 7.5s-3.5 8.5-9 8.5H4V2zm6 4.5v7h6.5c2.5 0 4-1.2 4-3.5s-1.5-3.5-4-3.5H10z" fill="#D40511" />
                <path d="M31 2h6.5v6h8V2H52v16h-6.5v-6h-8v6H31V2z" fill="#D40511" />
                <path d="M55 2h6.5v12h10v4H55V2z" fill="#D40511" />
                <line x1="-3" y1="6" x2="74" y2="6" stroke="#FFCC00" strokeWidth="2.5" />
                <line x1="-3" y1="11" x2="74" y2="11" stroke="#FFCC00" strokeWidth="2.5" />
                <line x1="-3" y1="16" x2="74" y2="16" stroke="#FFCC00" strokeWidth="2.5" />
              </g>
            </svg>
          </div>
        );

      case 'orlen':
        return (
          <div className={`relative flex items-center justify-center select-none shrink-0 ${className}`} title="ORLEN Paczka">
            <svg viewBox="0 0 110 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
              <rect width="110" height="36" rx="10" fill="#EB001B" />
              <rect x="0.5" y="0.5" width="109" height="35" rx="9.5" stroke="#C70017" />
              <g transform="translate(11, 8) scale(0.95)">
                <path d="M2 19L7.5 12L4 8L10 4L15 7.5L20.5 4.5L18 12L20.5 19H2Z" fill="#FFFFFF" />
                <path d="M9 11.5L12 8.5L15 10.5L12 13.5L9 11.5Z" fill="#EB001B" />
              </g>
              <text x="37" y="19" fill="#FFFFFF" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="13.5" letterSpacing="0.5px">ORLEN</text>
              <text x="37" y="28.5" fill="#FFFFFF" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="700" fontSize="8" opacity="0.95" letterSpacing="0.3px">paczka</text>
            </svg>
          </div>
        );

      case 'dpd':
        return (
          <div className={`relative flex items-center justify-center select-none shrink-0 ${className}`} title="DPD">
            <svg viewBox="0 0 110 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
              <rect width="110" height="36" rx="10" fill="#FFFFFF" />
              <rect x="0.5" y="0.5" width="109" height="35" rx="9.5" stroke="#E4E4E7" />
              <g transform="translate(14, 7) scale(1.05)">
                <path d="M10 2L19 6.8V16.2L10 21L1 16.2V6.8L10 2Z" fill="#DC0032" />
                <path d="M10 2L19 6.8L10 11.5L1 6.8L10 2Z" fill="#E82548" />
                <path d="M10 11.5V21L1 16.2V6.8L10 11.5Z" fill="#C50024" />
                <path d="M10 11.5V21L19 16.2V6.8L10 11.5Z" fill="#DC0032" />
                <path d="M10 4.5L13.5 6.4L10 8.2L6.5 6.4L10 4.5Z" fill="#FFFFFF" opacity="0.95" />
              </g>
              <text x="44" y="24.5" fill="#18181B" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="20" letterSpacing="-0.6px">dpd</text>
            </svg>
          </div>
        );

      case 'gls':
        return (
          <div className={`relative flex items-center justify-center select-none shrink-0 ${className}`} title="GLS">
            <svg viewBox="0 0 110 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
              <rect width="110" height="36" rx="10" fill="#002B7F" />
              <rect x="0.5" y="0.5" width="109" height="35" rx="9.5" stroke="#001F5C" />
              <g transform="translate(20, 0)">
                <text x="25" y="25" fill="#FFFFFF" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="900" fontStyle="italic" fontSize="22" text-anchor="middle" letterSpacing="0.4px">GLS</text>
                <circle cx="48" cy="23" r="3" fill="#FFCB00" />
                <path d="M43 10.5C50 13.5 51.5 18 49.5 23" stroke="#FFCB00" strokeWidth="2.8" fill="none" strokeLinecap="round" />
              </g>
            </svg>
          </div>
        );

      case 'poczta':
        return (
          <div className={`relative flex items-center justify-center select-none shrink-0 ${className}`} title="Poczta Polska">
            <svg viewBox="0 0 110 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
              <rect width="110" height="36" rx="10" fill="#D0021B" />
              <rect x="0.5" y="0.5" width="109" height="35" rx="9.5" stroke="#A80015" />
              <g transform="translate(11, 7) scale(1.05)">
                <path d="M10 3C6 3 3 6 3 10C3 13 5 15.5 8 16.2L8.6 14.5C6.5 14 5 12.2 5 10C5 7.2 7.2 5 10 5C12.8 5 15 7.2 15 10H17C17 6 14 3 10 3ZM9.2 8H10.8V12H9.2V8Z" fill="#FFD100" />
              </g>
              <text x="37" y="19.5" fill="#FFD100" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="11.5" letterSpacing="0.5px">POCZTA</text>
              <text x="37" y="29" fill="#FFFFFF" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="700" fontSize="8" letterSpacing="0.5px">POLSKA</text>
            </svg>
          </div>
        );
    }
  }

  // 2. Tryb kwadratowej ikony (sm, md, lg, xl) — 100% czyste wektorowe SVG z idealnym centrowaniem
  const sizeClasses = {
    sm: 'w-7 h-7 rounded-lg text-[10px]',
    md: 'w-10 h-10 rounded-xl text-xs',
    lg: 'w-12 h-12 rounded-2xl text-sm shadow-md',
    xl: 'w-14 h-14 rounded-2xl text-base shadow-lg',
  }[size as 'sm' | 'md' | 'lg' | 'xl'];

  switch (carrier) {
    case 'inpost':
      return (
        <div className={`relative flex items-center justify-center select-none shrink-0 ${sizeClasses} ${className}`} title="InPost">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <rect width="48" height="48" rx="12" fill="#FFCB00" />
            <rect x="0.5" y="0.5" width="47" height="47" rx="11.5" stroke="#E5B700" />
            <g transform="translate(15, 9)">
              <rect width="18" height="17" rx="4.5" fill="#111111" />
              <rect x="2" y="2" width="14" height="13" rx="3.5" fill="#FFCB00" />
              <path d="M9 5v8M5.5 8.5L9 5l3.5 3.5" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <text x="24" y="38" fill="#111111" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="10.5" textAnchor="middle" letterSpacing="-0.4px">InPost</text>
          </svg>
        </div>
      );

    case 'dhl':
      return (
        <div className={`relative flex items-center justify-center select-none shrink-0 ${sizeClasses} ${className}`} title="DHL">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <rect width="48" height="48" rx="12" fill="#FFCC00" />
            <rect x="0.5" y="0.5" width="47" height="47" rx="11.5" stroke="#E6B800" />
            <g transform="translate(6, 15) skewX(-13) scale(0.52)">
              <path d="M3 2h14c5.5 0 9 2.8 9 7.5s-3.5 8.5-9 8.5H3V2zm6 4.5v7h6.5c2.5 0 4-1.2 4-3.5s-1.5-3.5-4-3.5H9z" fill="#D40511" />
              <path d="M30 2h6.5v6h8V2H51v16h-6.5v-6h-8v6H30V2z" fill="#D40511" />
              <path d="M54 2h6.5v12h10v4H54V2z" fill="#D40511" />
              <line x1="-3" y1="6" x2="73" y2="6" stroke="#FFCC00" strokeWidth="2.5" />
              <line x1="-3" y1="11" x2="73" y2="11" stroke="#FFCC00" strokeWidth="2.5" />
              <line x1="-3" y1="16" x2="73" y2="16" stroke="#FFCC00" strokeWidth="2.5" />
            </g>
          </svg>
        </div>
      );

    case 'orlen':
      return (
        <div className={`relative flex items-center justify-center select-none shrink-0 ${sizeClasses} ${className}`} title="ORLEN Paczka">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <rect width="48" height="48" rx="12" fill="#EB001B" />
            <rect x="0.5" y="0.5" width="47" height="47" rx="11.5" stroke="#C70017" />
            <g transform="translate(13, 8) scale(0.95)">
              <path d="M2 19L7.5 12L4 8L10 4L15 7.5L20.5 4.5L18 12L20.5 19H2Z" fill="#FFFFFF" />
              <path d="M9 11.5L12 8.5L15 10.5L12 13.5L9 11.5Z" fill="#EB001B" />
            </g>
            <text x="24" y="34.5" fill="#FFFFFF" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="9" textAnchor="middle" letterSpacing="0.5px">ORLEN</text>
            <text x="24" y="42" fill="#FFFFFF" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="700" fontSize="6" textAnchor="middle" opacity="0.95" letterSpacing="0.2px">paczka</text>
          </svg>
        </div>
      );

    case 'dpd':
      return (
        <div className={`relative flex items-center justify-center select-none shrink-0 ${sizeClasses} ${className}`} title="DPD">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <rect width="48" height="48" rx="12" fill="#FFFFFF" />
            <rect x="0.5" y="0.5" width="47" height="47" rx="11.5" stroke="#E4E4E7" />
            <g transform="translate(14, 8) scale(1.05)">
              <path d="M10 2L19 6.8V16.2L10 21L1 16.2V6.8L10 2Z" fill="#DC0032" />
              <path d="M10 2L19 6.8L10 11.5L1 6.8L10 2Z" fill="#E82548" />
              <path d="M10 11.5V21L1 16.2V6.8L10 11.5Z" fill="#C50024" />
              <path d="M10 11.5V21L19 16.2V6.8L10 11.5Z" fill="#DC0032" />
              <path d="M10 4.5L13.5 6.4L10 8.2L6.5 6.4L10 4.5Z" fill="#FFFFFF" opacity="0.95" />
            </g>
            <text x="24" y="40" fill="#18181B" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="12" textAnchor="middle" letterSpacing="-0.4px">dpd</text>
          </svg>
        </div>
      );

    case 'gls':
      return (
        <div className={`relative flex items-center justify-center select-none shrink-0 ${sizeClasses} ${className}`} title="GLS">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <rect width="48" height="48" rx="12" fill="#002B7F" />
            <rect x="0.5" y="0.5" width="47" height="47" rx="11.5" stroke="#001F5C" />
            <text x="20" y="30" fill="#FFFFFF" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="900" fontStyle="italic" fontSize="18" textAnchor="middle" letterSpacing="0.3px">GLS</text>
            <circle cx="36" cy="28" r="2.4" fill="#FFCB00" />
            <path d="M32 17.5C38 20 39 24 37.5 28" stroke="#FFCB00" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'poczta':
      return (
        <div className={`relative flex items-center justify-center select-none shrink-0 ${sizeClasses} ${className}`} title="Poczta Polska">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <rect width="48" height="48" rx="12" fill="#D0021B" />
            <rect x="0.5" y="0.5" width="47" height="47" rx="11.5" stroke="#A80015" />
            <g transform="translate(14, 8) scale(1.05)">
              <path d="M10 3C6 3 3 6 3 10C3 13 5 15.5 8 16.2L8.6 14.5C6.5 14 5 12.2 5 10C5 7.2 7.2 5 10 5C12.8 5 15 7.2 15 10H17C17 6 14 3 10 3ZM9.2 8H10.8V12H9.2V8Z" fill="#FFD100" />
            </g>
            <text x="24" y="34.5" fill="#FFD100" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="7.5" textAnchor="middle" letterSpacing="0.5px">POCZTA</text>
            <text x="24" y="42" fill="#FFFFFF" fontFamily="'Inter', system-ui, -apple-system, sans-serif" fontWeight="700" fontSize="6" textAnchor="middle" letterSpacing="0.5px">POLSKA</text>
          </svg>
        </div>
      );

    default:
      return (
        <div className={`relative flex items-center justify-center select-none shrink-0 ${sizeClasses} ${className} bg-zinc-200 text-zinc-700 font-bold`}>
          ?
        </div>
      );
  }
};
