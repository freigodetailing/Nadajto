import React, { useState } from 'react';
import { Footprints, Copy, Check, Heart } from 'lucide-react';
import { ParcelPoint, CARRIER_CONFIG } from '../types/parcel';
import { formatPointAddress, copyToClipboard } from '../services/clipboard';
import { formatDistance } from '../services/geolocation';
import { CarrierBadge } from './CarrierBadge';

interface PointListItemProps {
  point: ParcelPoint;
  isSelected: boolean;
  distanceKm?: number;
  onSelect: (point: ParcelPoint) => void;
  onNotify: (msg: string) => void;
  showCopyButton?: boolean;
  isFavorite?: boolean;
}

export const PointListItem: React.FC<PointListItemProps> = ({
  point,
  isSelected,
  distanceKm,
  onSelect,
  onNotify,
  showCopyButton = true,
  isFavorite = false,
}) => {
  const [copied, setCopied] = useState(false);
  const carrier = CARRIER_CONFIG[point.carrier];

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const codeToCopy = point.code || formatPointAddress(point);
    if (copyToClipboard(codeToCopy)) {
      setCopied(true);
      onNotify(`Skopiowano kod ${carrier.shortName}: ${codeToCopy}`);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(point)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(point);
        }
      }}
      className={`group w-full px-3 py-2.5 rounded-2xl border transition-all text-left cursor-pointer flex items-center gap-3 ${
        isSelected
          ? 'bg-blue-50/70 border-blue-500 shadow-sm'
          : 'bg-white hover:bg-slate-50/80 active:bg-slate-100/70 border-slate-200/90 hover:border-slate-300 shadow-2xs'
      }`}
    >
      {/* Ikona przewoźnika */}
      <CarrierBadge
        carrier={point.carrier}
        size="lg"
        className="shrink-0 w-11 h-11 rounded-xl"
      />

      {/* Treść główna: nazwa, adres, kod i status godzin */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-bold text-zinc-900 text-[13.5px] truncate leading-tight flex items-center gap-1.5">
            <span className="truncate">{point.name}</span>
            {isFavorite && (
              <Heart className="w-3 h-3 fill-rose-500 text-rose-500 shrink-0" aria-label="Ulubiony punkt" />
            )}
          </h4>

          {distanceKm !== undefined && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold tabular-nums shrink-0">
              <Footprints className="w-3 h-3" aria-hidden="true" />
              <span>{formatDistance(distanceKm)}</span>
            </span>
          )}
        </div>

        <p className="text-[12px] text-zinc-500 truncate mt-0.5 leading-snug">
          {formatPointAddress(point)}
        </p>

        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          {point.code && (
            <span className="text-[11px] font-mono font-bold text-zinc-800 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded-md leading-none">
              {point.code}
            </span>
          )}

          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="truncate">
              {point.is247 ? '24/7' : point.openingHours || 'Godziny standardowe'}
            </span>
          </span>
        </div>
      </div>

      {/* Szybki przycisk kopiowania kodu jednym kliknięciem */}
      {showCopyButton && (
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Skopiuj kod punktu ${point.code || point.name}`}
          title={`Skopiuj kod ${point.code || point.name}`}
          className={`shrink-0 touch-target w-11 h-11 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
            copied
              ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
              : 'bg-slate-50 hover:bg-blue-50 active:bg-blue-100 border-slate-200/90 hover:border-blue-300 text-zinc-700 hover:text-blue-700'
          }`}
        >
          {copied ? (
            <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          ) : (
            <Copy className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
};
