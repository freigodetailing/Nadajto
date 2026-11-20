import React from 'react';
import { CarrierId, CARRIER_CONFIG } from '../types/parcel';

interface CarrierFilterChipsProps {
  selectedCarriers: CarrierId[];
  onToggleCarrier: (carrier: CarrierId) => void;
  onToggleAll?: () => void;
  carrierCounts?: Record<CarrierId, number>;
  compact?: boolean;
}

function formatCount(num: number): string {
  if (num >= 10000) {
    return `${(num / 1000).toFixed(1).replace('.', ',')} tys.`;
  }
  if (num >= 1000) {
    return num.toLocaleString('pl-PL');
  }
  return String(num);
}

export const CarrierFilterChips: React.FC<CarrierFilterChipsProps> = ({
  selectedCarriers,
  onToggleCarrier,
  onToggleAll,
  carrierCounts = { inpost: 0, dpd: 0, dhl: 0, gls: 0, poczta: 0, orlen: 0 },
  compact = false,
}) => {
  const carriers: CarrierId[] = ['inpost', 'dpd', 'dhl', 'gls', 'poczta', 'orlen'];
  const allSelected = selectedCarriers.length === carriers.length;

  return (
    <div className={compact ? 'flex items-center gap-1.5 shrink-0' : 'space-y-1.5'}>
      {/* Nagłówek sekcji — na desktopie z wygodnym przełącznikiem */}
      {!compact && (
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
            Przewoźnicy ({selectedCarriers.length}/6)
          </span>
          {onToggleAll && (
            <button
              type="button"
              onClick={onToggleAll}
              className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
            >
              {allSelected ? 'Tylko InPost' : 'Wszyscy (6)'}
            </button>
          )}
        </div>
      )}

      {/* Siatka przycisków przewoźników */}
      <div
        className={
          compact
            ? 'flex items-center gap-1.5 shrink-0'
            : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 gap-1.5'
        }
      >
        {carriers.map((carrier) => {
          const conf = CARRIER_CONFIG[carrier];
          const isSelected = selectedCarriers.includes(carrier);
          const count = carrierCounts[carrier] ?? 0;

          return (
            <button
              key={carrier}
              type="button"
              onClick={() => onToggleCarrier(carrier)}
              aria-pressed={isSelected}
              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all border touch-target cursor-pointer ${
                isSelected
                  ? 'bg-white border-zinc-300 text-zinc-900 shadow-xs ring-1 ring-zinc-200/60'
                  : 'bg-zinc-50 border-zinc-200/60 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 opacity-60'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                  style={{
                    backgroundColor: isSelected ? conf.brandColor : '#D4D4D8',
                  }}
                />
                <span className="font-bold text-zinc-800 text-[11px] truncate">
                  {conf.shortName}
                </span>
              </div>

              {count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-md font-semibold shrink-0 tabular-nums ${
                    isSelected
                      ? 'bg-zinc-100 text-zinc-600'
                      : 'bg-zinc-200/50 text-zinc-400'
                  }`}
                >
                  {formatCount(count)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
