import React from 'react';
import { Check, Truck } from 'lucide-react';
import { CarrierId, CARRIER_CONFIG } from '../types/parcel';
import { CarrierBadge } from './CarrierBadge';

interface CarrierFilterChipsProps {
  selectedCarriers: CarrierId[];
  onToggleCarrier: (carrier: CarrierId) => void;
  onToggleAll?: () => void;
  carrierCounts?: Record<CarrierId, number>;
  compact?: boolean;
}

export const CarrierFilterChips: React.FC<CarrierFilterChipsProps> = React.memo(({
  selectedCarriers,
  onToggleCarrier,
  onToggleAll,
  compact = false,
}) => {
  const carriers: CarrierId[] = ['inpost', 'dhl', 'orlen', 'dpd', 'gls', 'poczta'];
  const allSelected = selectedCarriers.length === carriers.length;

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 shrink-0">
        {onToggleAll && (
          <button
            type="button"
            onClick={onToggleAll}
            aria-pressed={allSelected}
            aria-label="Wszyscy przewoźnicy"
            className={`flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold transition-colors shrink-0 cursor-pointer border shadow-xs ${
              allSelected
                ? 'bg-blue-50/95 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200/90 dark:border-blue-500/40'
                : 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700/80 hover:bg-white dark:hover:bg-slate-800'
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
            <span>Wszyscy</span>
          </button>
        )}

        {carriers.map((carrier) => {
          const conf = CARRIER_CONFIG[carrier];
          const isSelected = selectedCarriers.includes(carrier);

          return (
            <button
              key={carrier}
              type="button"
              onClick={() => onToggleCarrier(carrier)}
              aria-pressed={isSelected}
              aria-label={conf.name}
              title={`${conf.name} — ${isSelected ? 'Włączony' : 'Wyłączony'}`}
              className={`relative flex items-center justify-center transition-all cursor-pointer shrink-0 rounded-xl h-9 w-[76px] ${
                isSelected
                  ? 'opacity-100 ring-2 ring-blue-400/65 dark:ring-blue-400/75 ring-offset-1 ring-offset-white/90 dark:ring-offset-slate-950 shadow-xs'
                  : 'opacity-40 grayscale-[65%] hover:opacity-75 hover:grayscale-0'
              }`}
            >
              <span className="sr-only">{conf.shortName}</span>
              <CarrierBadge carrier={carrier} size="pill" className="w-full h-full rounded-xl" />
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-700 dark:text-slate-200">
          <Truck className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 stroke-[1.75]" aria-hidden="true" />
          <span>Przewoźnicy</span>
        </div>
        {onToggleAll && (
          <button
            type="button"
            onClick={onToggleAll}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer py-0.5 px-1.5 rounded-lg hover:bg-blue-50/70 dark:hover:bg-blue-500/15"
          >
            {allSelected ? 'Odznacz wszystkich' : 'Zaznacz wszystkich'}
          </button>
        )}
      </div>

      {/* Siatka 3x2 o równej wysokości i promieniu zaokrąglenia */}
      <div className="grid grid-cols-3 gap-2 pt-0.5">
        {carriers.map((carrier) => {
          const conf = CARRIER_CONFIG[carrier];
          const isSelected = selectedCarriers.includes(carrier);

          return (
            <button
              key={carrier}
              type="button"
              onClick={() => onToggleCarrier(carrier)}
              aria-pressed={isSelected}
              aria-label={conf.name}
              title={`${conf.name} — ${isSelected ? 'Włączony' : 'Wyłączony'}`}
              className={`relative flex items-center justify-center transition-all cursor-pointer rounded-xl w-full h-10 ${
                isSelected
                  ? 'opacity-100 ring-2 ring-blue-400/55 dark:ring-blue-400/70 ring-offset-1 ring-offset-white dark:ring-offset-slate-900 shadow-2xs'
                  : 'opacity-35 grayscale-[70%] hover:opacity-75 hover:grayscale-0'
              }`}
            >
              <span className="sr-only">{conf.shortName}</span>
              <CarrierBadge carrier={carrier} size="pill" className="w-full h-full rounded-xl" />
            </button>
          );
        })}
      </div>
    </div>
  );
});

CarrierFilterChips.displayName = 'CarrierFilterChips';
