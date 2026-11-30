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

export const CarrierFilterChips: React.FC<CarrierFilterChipsProps> = ({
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
            className={`flex items-center gap-1.5 h-10 px-3 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer border shadow-sm ${
              allSelected
                ? 'bg-zinc-900 text-white border-zinc-900'
                : 'bg-white/95 backdrop-blur-md text-zinc-700 border-slate-200/90 hover:bg-white'
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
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
              className={`relative flex items-center justify-center transition-all cursor-pointer shrink-0 rounded-2xl h-10 w-[82px] shadow-sm ${
                isSelected
                  ? 'opacity-100 scale-100 ring-2 ring-blue-600/80 ring-offset-1'
                  : 'opacity-45 grayscale-[75%] hover:opacity-80 hover:grayscale-0 scale-95'
              }`}
            >
              <span className="sr-only">{conf.shortName}</span>
              <CarrierBadge carrier={carrier} size="pill" className="w-full h-full rounded-2xl" />
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-1.5 font-bold text-xs text-zinc-900">
          <Truck className="w-4 h-4 text-zinc-500 stroke-[1.75]" aria-hidden="true" />
          <span>Przewoźnicy</span>
        </div>
        {onToggleAll && (
          <button
            type="button"
            onClick={onToggleAll}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer py-0.5 px-1 rounded-md hover:bg-blue-50"
          >
            {allSelected ? 'Odznacz wszystkich' : 'Zaznacz wszystkich'}
          </button>
        )}
      </div>

      {/* Siatka 3x2 zapewnia czytelność i równe proporcje logotypów każdego przewoźnika */}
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
              className={`relative flex items-center justify-center transition-all cursor-pointer rounded-xl w-full h-11 ${
                isSelected
                  ? 'opacity-100 shadow-xs'
                  : 'opacity-40 grayscale-[75%] hover:opacity-75 hover:grayscale-0 scale-[0.97]'
              }`}
            >
              <span className="sr-only">{conf.shortName}</span>
              <CarrierBadge carrier={carrier} size="pill" className="w-full h-full" />

              {isSelected && (
                <div className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-sm border-2 border-white">
                  <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
