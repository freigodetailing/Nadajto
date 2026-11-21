import React, { useState } from 'react';
import { MapPin, ChevronRight, Footprints, CheckCircle2, Copy, Check } from 'lucide-react';
import { ParcelPoint } from '../types/parcel';
import { formatPointAddress, copyToClipboard } from '../services/clipboard';
import { formatDistance } from '../services/geolocation';
import { CarrierBadge } from './CarrierBadge';

interface PointListItemProps {
  point: ParcelPoint;
  isSelected: boolean;
  distanceKm?: number;
  onSelect: (point: ParcelPoint) => void;
  onNotify: (msg: string) => void;
  showRouteButton?: boolean;
}

export const PointListItem: React.FC<PointListItemProps> = ({
  point,
  isSelected,
  distanceKm,
  onSelect,
  onNotify,
  showRouteButton = true,
}) => {
  const [copied, setCopied] = useState(false);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(point)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onSelect(point);
        }
      }}
      className={`group w-full p-3.5 rounded-2xl border transition-all text-left cursor-pointer flex flex-col gap-2.5 ${
        isSelected
          ? 'bg-blue-50/40 border-blue-600 ring-2 ring-blue-600/30 shadow-md'
          : 'bg-white hover:bg-zinc-50 border-zinc-200/90 hover:border-zinc-300 shadow-2xs'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        {/* Lewa strona: Duży kafelek przewoźnika (zgodny z makietą) */}
        <CarrierBadge carrier={point.carrier} size="lg" className="shrink-0 w-12 h-12 rounded-2xl" />

        {/* Środek: Nazwa punktu, ulica i status godzin otwarcia */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-extrabold text-zinc-950 text-sm truncate leading-snug">
              {point.name}
            </h4>

            {/* Prawa góra: Dystans pieszy i chevron */}
            <div className="flex items-center gap-1.5 shrink-0">
              {distanceKm !== undefined && (
                <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-blue-50 text-blue-600 text-xs font-bold tabular-nums">
                  <Footprints className="w-3 h-3" />
                  <span>{formatDistance(distanceKm)}</span>
                </div>
              )}
              <ChevronRight
                className={`w-4 h-4 transition-colors ${
                  isSelected ? 'text-blue-600' : 'text-zinc-400 group-hover:text-zinc-600'
                }`}
              />
            </div>
          </div>

          <p className="text-xs text-zinc-600 flex items-center gap-1 mt-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span className="truncate">{formatPointAddress(point)}</span>
          </p>

          <div className="flex items-center gap-1.5 mt-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="text-xs font-bold text-emerald-700">
              {point.is247 ? 'Czynny 24/7' : `Czynny ${point.openingHours || 'standardowo'}`}
            </span>
          </div>
        </div>
      </div>

      {/* Dolny przycisk akcji: Kopiuj kod punktu */}
      {showRouteButton && (
        <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
          <span className="text-[11px] font-mono font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-md">
            {point.code || 'Punkt paczkowy'}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const codeToCopy = point.code || formatPointAddress(point);
              if (copyToClipboard(codeToCopy)) {
                setCopied(true);
                onNotify(`Skopiowano kod ${point.code || point.name}`);
                setTimeout(() => setCopied(false), 2000);
              }
            }}
            aria-label={`Skopiuj kod punktu ${point.code || point.name}`}
            className={`flex items-center gap-1.5 py-1.5 px-3 rounded-xl font-bold text-xs transition-all cursor-pointer ${
              copied
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-xs shadow-blue-600/20'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Skopiowano!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Skopiuj kod</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
