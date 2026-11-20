import React from 'react';
import { CarrierId } from '../types/parcel';

interface CarrierBadgeProps {
  carrier: CarrierId;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const CarrierBadge: React.FC<CarrierBadgeProps> = ({
  carrier,
  size = 'md',
  className = '',
}) => {
  const sizeClasses = {
    sm: 'w-6 h-6 rounded-lg text-[10px]',
    md: 'w-10 h-10 rounded-xl text-xs',
    lg: 'w-12 h-12 rounded-2xl text-sm shadow-md',
    xl: 'w-14 h-14 rounded-2xl text-base shadow-lg',
  }[size];

  switch (carrier) {
    case 'inpost':
      return (
        <div
          className={`${sizeClasses} bg-[#FFCB00] text-zinc-950 font-black flex flex-col items-center justify-center shrink-0 border border-[#E5B700] shadow-xs select-none ${className}`}
          title="InPost"
        >
          <span className="font-extrabold tracking-tighter leading-none scale-90">
            InPost
          </span>
        </div>
      );

    case 'dhl':
      return (
        <div
          className={`${sizeClasses} bg-[#FFCC00] text-[#D40511] font-black flex items-center justify-center shrink-0 border border-[#E6B800] shadow-xs select-none ${className}`}
          title="DHL"
        >
          <span className="font-black italic tracking-tighter text-[130%] leading-none transform -skew-x-6">
            DHL
          </span>
        </div>
      );

    case 'orlen':
      return (
        <div
          className={`${sizeClasses} bg-[#EB001B] text-white flex flex-col items-center justify-center shrink-0 border border-[#C70017] shadow-xs select-none ${className}`}
          title="ORLEN Paczka"
        >
          <span className="font-black text-[9px] uppercase tracking-tight leading-none">
            ORLEN
          </span>
          <span className="text-[7px] font-semibold tracking-tighter leading-none opacity-90">
            Paczka
          </span>
        </div>
      );

    case 'dpd':
      return (
        <div
          className={`${sizeClasses} bg-white text-[#DC0032] font-black flex items-center justify-center shrink-0 border border-zinc-200/90 shadow-xs select-none ${className}`}
          title="DPD"
        >
          <div className="flex items-center gap-0.5">
            <svg
              className="w-3.5 h-3.5 fill-[#DC0032]"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M12 2L2 7.5v9L12 22l10-5.5v-9L12 2zm0 2.2l7.5 4.1-3.2 1.8-7.5-4.1 3.2-1.8zm-8 6l7 3.8v7.4l-7-3.8v-7.4zm16 7.4l-7 3.8v-7.4l7-3.8v7.4z" />
            </svg>
            <span className="text-[11px] font-black tracking-tighter text-zinc-900 leading-none">
              dpd
            </span>
          </div>
        </div>
      );

    case 'gls':
      return (
        <div
          className={`${sizeClasses} bg-[#002B7F] text-white font-black flex items-center justify-center shrink-0 border border-[#001F5C] shadow-xs select-none ${className}`}
          title="GLS"
        >
          <span className="font-black italic tracking-tight text-[115%] leading-none text-white">
            GLS<span className="text-[#FFCB00] not-italic">.</span>
          </span>
        </div>
      );

    case 'poczta':
      return (
        <div
          className={`${sizeClasses} bg-[#D0021B] text-white flex flex-col items-center justify-center shrink-0 border border-[#A80015] shadow-xs select-none ${className}`}
          title="Poczta Polska"
        >
          <svg
            className="w-4 h-4 fill-[#FFD100]"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M12 3a9 9 0 00-9 9c0 4.1 2.8 7.6 6.6 8.7l.8-2A7 7 0 1119 12h2a9 9 0 00-9-9zm-1 8h2v5h-2z" />
          </svg>
          <span className="text-[6.5px] font-bold tracking-tighter leading-none opacity-95 text-[#FFD100]">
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
