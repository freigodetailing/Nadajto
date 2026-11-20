import React from 'react';
import { Copy, Check, MapPin, Footprints } from 'lucide-react';
import { ParcelPoint, CARRIER_CONFIG } from '../types/parcel';
import { formatPointAddress, copyToClipboard } from '../services/clipboard';
import { formatDistance, formatWalkingTime } from '../services/geolocation';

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
  onNotify,
}) => {
  const [copied, setCopied] = React.useState(false);
  const carrier = CARRIER_CONFIG[point.carrier];

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const code = point.code || formatPointAddress(point);
    if (copyToClipboard(code)) {
      setCopied(true);
      onNotify(`Skopiowano kod punktu: ${code}`);
      setTimeout(() => setCopied(false), 2000);
    }
  };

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
      className={`p-3 rounded-xl border transition-all text-left cursor-pointer flex flex-col gap-2 ${
        isSelected
          ? 'bg-amber-50/60 border-amber-300 ring-2 ring-amber-400/40 shadow-xs'
          : 'bg-white hover:bg-zinc-50/90 border-zinc-200/80 hover:border-zinc-300 shadow-2xs'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
            style={{ backgroundColor: carrier.brandColor }}
          />
          <span className="text-[11px] font-bold text-zinc-700 shrink-0">
            {carrier.shortName}
          </span>
          <span className="font-mono text-xs font-black text-zinc-900 tracking-wide truncate">
            {point.code}
          </span>
          {point.is247 && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              24/7
            </span>
          )}
        </div>

        {/* Elegancki przycisk kopiowania na karcie */}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Kopiuj kod punktu ${point.code}`}
          className={`shrink-0 flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg border transition-all touch-target active:scale-95 ${
            copied
              ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-2xs'
              : 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-700 border-zinc-200/80'
          }`}
          title="Kopiuj kod punktu"
        >
          {copied ? (
            <Check className="w-3 h-3 text-emerald-600" />
          ) : (
            <Copy className="w-3 h-3 text-zinc-500" />
          )}
          <span className="text-[11px]">{copied ? 'Skopiowano' : 'Kopiuj'}</span>
        </button>
      </div>

      <div className="min-w-0">
        <h4 className="font-semibold text-zinc-900 text-xs truncate">
          {point.name}
        </h4>
        <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5 truncate">
          <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <span>{formatPointAddress(point)}</span>
        </p>
      </div>

      {distanceKm !== undefined && (
        <div className="flex items-center gap-3 text-[11px] text-zinc-500 pt-1.5 border-t border-zinc-100">
          <span className="font-bold text-zinc-800">
            {formatDistance(distanceKm)}
          </span>
          <span className="flex items-center gap-1">
            <Footprints className="w-3.5 h-3.5 text-zinc-400" />
            {formatWalkingTime(distanceKm)}
          </span>
        </div>
      )}
    </div>
  );
};
