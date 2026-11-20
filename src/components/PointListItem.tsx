import React from 'react';
import { MapPin, ChevronRight, Footprints } from 'lucide-react';
import { ParcelPoint } from '../types/parcel';
import { formatPointAddress } from '../services/clipboard';
import { formatDistance } from '../services/geolocation';
import { CarrierBadge } from './CarrierBadge';

interface PointListItemProps {
  point: ParcelPoint;
  isSelected: boolean;
  distanceKm?: number;
  onSelect: (point: ParcelPoint) => void;
  onNotify: (msg: string) => void;
}

export const PointListItem: React.FC<PointListItemProps> = ({
  point,
  isSelected,
  distanceKm,
  onSelect,
}) => {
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
      className={`group w-full p-3 rounded-2xl border transition-all text-left cursor-pointer flex items-center justify-between gap-3 ${
        isSelected
          ? 'bg-blue-50/30 border-blue-600 ring-2 ring-blue-600/30 shadow-sm'
          : 'bg-white hover:bg-zinc-50/80 border-zinc-200/90 hover:border-zinc-300 shadow-2xs'
      }`}
    >
      {/* Lewa strona: Oficjalny kafelek przewoźnika */}
      <CarrierBadge carrier={point.carrier} size="md" className="shrink-0" />

      {/* Środek: Nazwa punktu, ulica i status dostępności */}
      <div className="flex-1 min-w-0">
        <h4 className="font-bold text-zinc-900 text-xs truncate leading-snug">
          {point.name}
        </h4>
        <p className="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5 truncate">
          <MapPin className="w-3 h-3 text-zinc-400 shrink-0" />
          <span className="truncate">{formatPointAddress(point)}</span>
        </p>
        <div className="flex items-center gap-1.5 mt-1">
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              point.is247 ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-600'
            }`}
          />
          <span className="text-[11px] font-semibold text-emerald-700">
            {point.is247 ? 'Czynny 24/7' : `Czynny ${point.openingHours || 'standardowo'}`}
          </span>
        </div>
      </div>

      {/* Prawa strona: Dystans pieszy i strzałka */}
      <div className="flex items-center gap-2 shrink-0">
        {distanceKm !== undefined && (
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-50 text-blue-600 text-xs font-bold tabular-nums">
            <Footprints className="w-3.5 h-3.5" />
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
  );
};
