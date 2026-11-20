import React from 'react';
import { MapPin, ChevronRight, Footprints, Navigation, CheckCircle2 } from 'lucide-react';
import { ParcelPoint } from '../types/parcel';
import { formatPointAddress, getGoogleMapsNavigationUrl } from '../services/clipboard';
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
  showRouteButton = true,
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

      {/* Dolny przycisk akcji na telefonie: Pokaż trasę (zgodny z makietą) */}
      {showRouteButton && (
        <div className="pt-2 border-t border-zinc-100 flex items-center justify-end">
          <a
            href={getGoogleMapsNavigationUrl(point.lat, point.lng)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-auto flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs shadow-xs shadow-blue-600/20 transition-all cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5 fill-white" />
            <span>Pokaż trasę</span>
          </a>
        </div>
      )}
    </div>
  );
};
