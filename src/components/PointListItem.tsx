import React, { useState } from 'react';
import { Copy, Check, Heart } from 'lucide-react';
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

export const PointListItem: React.FC<PointListItemProps> = React.memo(({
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
      className={`press-card group w-full px-3 py-2.5 rounded-xl border text-left cursor-pointer flex items-center gap-3 ${
        isSelected
          ? 'bg-blue-50/70 border-blue-300'
          : 'bg-white hover:bg-slate-50/80 border-slate-200/85 hover:border-slate-300/80'
      }`}
    >
      <CarrierBadge
        carrier={point.carrier}
        size="lg"
        className="shrink-0 w-11 h-11 rounded-xl"
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-semibold text-slate-900 text-sm truncate leading-tight flex items-center gap-1.5">
            <span className="truncate">{point.name}</span>
            {isFavorite && (
              <Heart className="w-3 h-3 fill-rose-500 text-rose-500 shrink-0" aria-label="Ulubiony punkt" />
            )}
          </h4>

          {distanceKm !== undefined && (
            <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold tabular-nums shrink-0">
              {formatDistance(distanceKm)}
            </span>
          )}
        </div>

        <p className="text-xs text-slate-500 truncate mt-0.5 leading-snug">
          {formatPointAddress(point)}
        </p>

        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          {point.code && (
            <span className="text-[11px] font-mono font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded-md leading-none">
              {point.code}
            </span>
          )}

          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="truncate">
              {point.is247 ? '24/7' : point.openingHours || 'Godziny standardowe'}
            </span>
          </span>
        </div>
      </div>

      {showCopyButton && (
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Skopiuj kod punktu ${point.code || point.name}`}
          title={`Skopiuj kod ${point.code || point.name}`}
          className={`press-control shrink-0 touch-target w-11 h-11 rounded-xl flex items-center justify-center border cursor-pointer ${
            copied
              ? 'bg-emerald-600 border-emerald-600 text-white'
              : 'bg-slate-50/80 hover:bg-blue-50 border-slate-200/80 hover:border-blue-300 text-slate-600 hover:text-blue-700'
          }`}
        >
          {copied ? (
            <span key="copied" className="copy-check-pop flex items-center justify-center">
              <Check className="w-4 h-4 stroke-[2.25]" aria-hidden="true" />
            </span>
          ) : (
            <Copy className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
});

PointListItem.displayName = 'PointListItem';
