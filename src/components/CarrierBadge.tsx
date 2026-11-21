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
  // Tryb podłużnej pigułki (pill) z wektorowym logo o wysokiej rozdzielczości
  if (size === 'pill') {
    switch (carrier) {
      case 'inpost':
        return (
          <div
            className={`h-9 px-3 rounded-xl bg-[#FFCB00] text-zinc-950 flex items-center justify-center gap-1.5 select-none shrink-0 shadow-xs border border-[#E5B700] ${className}`}
            title="InPost"
          >
            <svg viewBox="0 0 88 26" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-auto">
              <rect x="0.5" y="1.5" width="21" height="23" rx="4.5" fill="#111111" />
              <rect x="2.5" y="3.5" width="17" height="19" rx="3" fill="#FFCB00" />
              <path d="M11 7v12M7.5 10.5l3.5-3.5 3.5 3.5" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <text x="27" y="19" fill="#111111" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="16" letterSpacing="-0.6px">InPost</text>
            </svg>
          </div>
        );

      case 'dhl':
        return (
          <div
            className={`h-9 px-3 rounded-xl bg-[#FFCC00] text-[#D40511] flex items-center justify-center select-none shrink-0 shadow-xs border border-[#E6B800] ${className}`}
            title="DHL"
          >
            <svg viewBox="0 0 80 26" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-auto">
              <g transform="skewX(-14) translate(6, 0)">
                <path d="M6 3h13c5.5 0 9 2.8 9 7.5s-3.5 8.5-9 8.5H6V3zm6 4.5v7h6.5c2.5 0 4-1.2 4-3.5s-1.5-3.5-4-3.5H12z" fill="#D40511" />
                <path d="M31 3h6v6h8V3h6v16h-6v-6h-8v6h-6V3z" fill="#D40511" />
                <path d="M54 3h6v12h10v4H54V3z" fill="#D40511" />
                <line x1="0" y1="6.5" x2="78" y2="6.5" stroke="#FFCC00" strokeWidth="1.6" />
                <line x1="0" y1="11.5" x2="78" y2="11.5" stroke="#FFCC00" strokeWidth="1.6" />
                <line x1="0" y1="16.5" x2="78" y2="16.5" stroke="#FFCC00" strokeWidth="1.6" />
              </g>
            </svg>
          </div>
        );

      case 'orlen':
        return (
          <div
            className={`h-9 px-3 rounded-xl bg-[#EB001B] text-white flex items-center justify-center select-none shrink-0 shadow-xs border border-[#C70017] ${className}`}
            title="ORLEN Paczka"
          >
            <svg viewBox="0 0 102 26" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-auto">
              {/* Orzeł ORLEN */}
              <path d="M3 21L7.5 13.5L4.5 9L10 4.5L14.5 8L20 5L17.5 13.5L20 21H3Z" fill="#FFFFFF" />
              <path d="M9.5 12L12 9.5L14.5 11L12 13.5L9.5 12Z" fill="#EB001B" />
              {/* Typografia ORLEN Paczka */}
              <text x="25" y="14" fill="#FFFFFF" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="11.5" letterSpacing="0.4px">ORLEN</text>
              <text x="25" y="22" fill="#FFFFFF" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="700" fontSize="7.5" opacity="0.95" letterSpacing="0.2px">paczka</text>
            </svg>
          </div>
        );

      case 'dpd':
        return (
          <div
            className={`h-9 px-3 rounded-xl bg-white text-zinc-900 flex items-center justify-center select-none shrink-0 shadow-xs border border-zinc-200/90 ${className}`}
            title="DPD"
          >
            <svg viewBox="0 0 78 26" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-auto">
              {/* Czerwony sześcian DPD */}
              <path d="M10 3L19 7.8V17.2L10 22L1 17.2V7.8L10 3Z" fill="#DC0032" />
              <path d="M10 3L19 7.8L10 12.5L1 7.8L10 3Z" fill="#E82548" />
              <path d="M10 12.5V22L1 17.2V7.8L10 12.5Z" fill="#C50024" />
              <path d="M10 12.5V22L19 17.2V7.8L10 12.5Z" fill="#DC0032" />
              <path d="M10 5.5L13.5 7.4L10 9.2L6.5 7.4L10 5.5Z" fill="#FFFFFF" opacity="0.9" />
              {/* Napis dpd */}
              <text x="24" y="18" fill="#18181B" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="15" letterSpacing="-0.5px">dpd</text>
            </svg>
          </div>
        );

      case 'gls':
        return (
          <div
            className={`h-9 px-3 rounded-xl bg-[#002B7F] text-white flex items-center justify-center select-none shrink-0 shadow-xs border border-[#001F5C] ${className}`}
            title="GLS"
          >
            <svg viewBox="0 0 74 26" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-auto">
              <text x="5" y="18" fill="#FFFFFF" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontStyle="italic" fontSize="16" letterSpacing="0.4px">GLS</text>
              <circle cx="51" cy="16" r="2.5" fill="#FFCB00" />
              <path d="M57 9.5C59 11.5 60 14 58.5 17" stroke="#FFCB00" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        );

      case 'poczta':
        return (
          <div
            className={`h-9 px-3 rounded-xl bg-[#D0021B] text-white flex items-center justify-center select-none shrink-0 shadow-xs border border-[#A80015] ${className}`}
            title="Poczta Polska"
          >
            <svg viewBox="0 0 100 26" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-auto">
              {/* Trąbka pocztowa */}
              <path d="M12 4C7.5 4 4 7.5 4 12C4 15.3 6.2 18 9.3 19L10 17C7.6 16.3 6 14.3 6 12C6 8.7 8.7 6 12 6C15.3 6 18 8.7 18 12H20C20 7.5 16.5 4 12 4ZM11.2 9.5H12.8V14H11.2V9.5Z" fill="#FFD100" />
              {/* Napisy */}
              <text x="23" y="13.5" fill="#FFD100" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="800" fontSize="9.5" letterSpacing="0.3px">POCZTA</text>
              <text x="23" y="21" fill="#FFFFFF" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="700" fontSize="7" letterSpacing="0.4px">POLSKA</text>
            </svg>
          </div>
        );
    }
  }

  // Standardowe rozmiary kwadratowe / zaokrąglone dla kart listy i szczegółów
  const sizeClasses = {
    sm: 'w-7 h-7 rounded-lg text-[10px]',
    md: 'w-10 h-10 rounded-xl text-xs',
    lg: 'w-12 h-12 rounded-2xl text-sm shadow-md',
    xl: 'w-14 h-14 rounded-2xl text-base shadow-lg',
  }[size as 'sm' | 'md' | 'lg' | 'xl'];

  switch (carrier) {
    case 'inpost':
      return (
        <div
          className={`${sizeClasses} bg-[#FFCB00] text-zinc-950 flex flex-col items-center justify-center shrink-0 border border-[#E5B700] shadow-xs select-none p-1 ${className}`}
          title="InPost"
        >
          <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <rect x="3" y="3" width="26" height="26" rx="6" fill="#111111" />
            <rect x="5.5" y="5.5" width="21" height="21" rx="4.5" fill="#FFCB00" />
            <path d="M16 10v12M11.5 14.5l4.5-4.5 4.5 4.5" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      );

    case 'dhl':
      return (
        <div
          className={`${sizeClasses} bg-[#FFCC00] text-[#D40511] flex items-center justify-center shrink-0 border border-[#E6B800] shadow-xs select-none p-1.5 ${className}`}
          title="DHL"
        >
          <svg viewBox="0 0 50 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
            <g transform="skewX(-14) translate(4, 0)">
              <path d="M2 2h9c4 0 6.5 2 6.5 5.5s-2.5 6-6.5 6H2V2zm4.5 3v5.5h4c1.8 0 2.8-.8 2.8-2.5s-1-3-2.8-3h-4z" fill="#D40511" />
              <path d="M20 2h4.5v4.5h6V2H35v12h-4.5v-4.5h-6V14H20V2z" fill="#D40511" />
              <path d="M38 2h4.5v9h7v3H38V2z" fill="#D40511" />
              <line x1="0" y1="4.5" x2="52" y2="4.5" stroke="#FFCC00" strokeWidth="1.2" />
              <line x1="0" y1="8" x2="52" y2="8" stroke="#FFCC00" strokeWidth="1.2" />
              <line x1="0" y1="11.5" x2="52" y2="11.5" stroke="#FFCC00" strokeWidth="1.2" />
            </g>
          </svg>
        </div>
      );

    case 'orlen':
      return (
        <div
          className={`${sizeClasses} bg-[#EB001B] text-white flex flex-col items-center justify-center shrink-0 border border-[#C70017] shadow-xs select-none p-1 ${className}`}
          title="ORLEN Paczka"
        >
          <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-6 h-6">
            <path d="M5 25L11 16L7 11L14 6L20 10L27 6.5L23.5 16L27 25H5Z" fill="#FFFFFF" />
            <path d="M13.5 14.5L16.5 11.5L19.5 13.5L16.5 16.5L13.5 14.5Z" fill="#EB001B" />
          </svg>
          <span className="text-[6.5px] font-black uppercase tracking-tight text-white leading-none mt-0.5">
            ORLEN
          </span>
        </div>
      );

    case 'dpd':
      return (
        <div
          className={`${sizeClasses} bg-white text-zinc-900 flex flex-col items-center justify-center shrink-0 border border-zinc-200/90 shadow-xs select-none p-1 ${className}`}
          title="DPD"
        >
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-6 h-6">
            <path d="M12 2L22 7.5V16.5L12 22L2 16.5V7.5L12 2Z" fill="#DC0032" />
            <path d="M12 2L22 7.5L12 13L2 7.5L12 2Z" fill="#E82548" />
            <path d="M12 13V22L2 16.5V7.5L12 13Z" fill="#C50024" />
            <path d="M12 13V22L22 16.5V7.5L12 13Z" fill="#DC0032" />
            <path d="M12 5.5L16 7.7L12 9.9L8 7.7L12 5.5Z" fill="#FFFFFF" opacity="0.95" />
          </svg>
          <span className="text-[7.5px] font-black tracking-tight text-zinc-950 leading-none mt-0.5">
            dpd
          </span>
        </div>
      );

    case 'gls':
      return (
        <div
          className={`${sizeClasses} bg-[#002B7F] text-white flex flex-col items-center justify-center shrink-0 border border-[#001F5C] shadow-xs select-none p-1 ${className}`}
          title="GLS"
        >
          <span className="font-black italic tracking-tight text-[125%] leading-none text-white">
            GLS<span className="text-[#FFCB00] not-italic">.</span>
          </span>
        </div>
      );

    case 'poczta':
      return (
        <div
          className={`${sizeClasses} bg-[#D0021B] text-white flex flex-col items-center justify-center shrink-0 border border-[#A80015] shadow-xs select-none p-1 ${className}`}
          title="Poczta Polska"
        >
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-5 h-5">
            <path d="M12 3C6.5 3 2 7.5 2 13C2 17 5 20.3 8.8 21.4L9.8 19C7 18.2 5 15.8 5 13C5 9.1 8.1 6 12 6C15.9 6 19 9.1 19 13H21.5C21.5 7.5 17.5 3 12 3ZM11 10.5H13V15.5H11V10.5Z" fill="#FFD100" />
          </svg>
          <span className="text-[6.5px] font-bold tracking-tight text-[#FFD100] leading-none mt-0.5">
            Poczta
          </span>
        </div>
      );

    default:
      return (
        <div className={`${sizeClasses} bg-zinc-200 text-zinc-700 font-bold flex items-center justify-center`}>
          ?
        </div>
      );
  }
};
