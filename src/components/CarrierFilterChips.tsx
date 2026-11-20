import React from 'react';
import { CarrierId, CARRIER_CONFIG } from '../types/parcel';

interface CarrierFilterChipsProps {
  selectedCarriers: CarrierId[];
  onToggleCarrier: (carrier: CarrierId) => void;
  onToggleAll?: () => void;
  carrierCounts?: Record<CarrierId, number>;
  compact?: boolean;
}

export const CarrierFilterChips: React.FC<CarrierFilterChipsProps> = ({
  selectedCarriers,
  onToggleCarrier,
  onToggleAll,
  carrierCounts = { inpost: 0, dpd: 0, dhl: 0, gls: 0, poczta: 0 },
  compact = false,
}) => {
  const carriers: CarrierId[] = ['inpost', 'dpd', 'dhl', 'gls', 'poczta'];
  const allSelected = selectedCarriers.length === carriers.length;

  return (
    <div className={compact ? 'flex items-center gap-1.5 shrink-0' : 'space-y-1.5'}>
      {/* Nagłówek sekcji — tylko na desktopie, gdy compact = false */}
      {!compact && (
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
            Przewoźnicy ({selectedCarriers.length}/5)
          </span>
          {onToggleAll && (
            <button
              type="button"
              onClick={onToggleAll}
              className="text-[11px] font-semibold text-zinc-600 hover:text-zinc-950 transition-colors"
            >
              {allSelected ? 'Tylko InPost' : 'Wszyscy (5)'}
            </button>
          )}
        </div>
      )}

      {/* Siatka 6-kolumnowa na desktopie lub zwięzły flex na mobile */}
      <div
        className={
          compact
            ? 'flex items-center gap-1.5 shrink-0'
            : 'flex md:grid md:grid-cols-6 gap-1.5 overflow-x-auto no-scrollbar py-0.5'
        }
      >
        {carriers.map((carrier, index) => {
          const conf = CARRIER_CONFIG[carrier];
          const isSelected = selectedCarriers.includes(carrier);
          const count = carrierCounts[carrier] ?? 0;
          const gridSpan = !compact ? (index < 3 ? 'md:col-span-2' : 'md:col-span-3') : '';

          return (
            <button
              key={carrier}
              type="button"
              onClick={() => onToggleCarrier(carrier)}
              aria-pressed={isSelected}
              className={`shrink-0 whitespace-nowrap flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all border shadow-2xs touch-target ${gridSpan} ${
                isSelected
                  ? 'bg-white border-zinc-300 text-zinc-900 ring-1 ring-zinc-200/80 shadow-xs'
                  : 'bg-zinc-50/80 border-zinc-200/70 text-zinc-400 hover:bg-zinc-100/70 hover:text-zinc-600 opacity-50'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                  style={{
                    backgroundColor: isSelected ? conf.brandColor : '#A1A1AA',
                  }}
                />
                <span className="truncate">{conf.shortName}</span>
              </div>

              {count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-md font-bold shrink-0 ${
                    isSelected
                      ? 'bg-zinc-100 text-zinc-700'
                      : 'bg-zinc-200/60 text-zinc-400'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
