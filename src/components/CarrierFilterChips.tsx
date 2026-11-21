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

  return (
    <div className={compact ? 'flex items-center gap-2 overflow-x-auto no-scrollbar py-1 w-full' : 'space-y-2'}>
      {/* Nagłówek sekcji z przyciskiem szybkiego zaznaczania wszystkich (Desktop) */}
      {!compact && (
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5 font-bold text-xs text-zinc-900">
            <Truck className="w-4 h-4 text-zinc-600 stroke-[1.75]" />
            <span>Przewoźnicy</span>
          </div>
          {onToggleAll && (
            <button
              type="button"
              onClick={onToggleAll}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
            >
              {allSelected ? 'Odznacz wszystkie' : 'Zaznacz wszystkie'}
            </button>
          )}
        </div>
      )}

      {/* Rząd / siatka kafelków przewoźników */}
      <div
        className={
          compact
            ? 'flex items-center gap-2 shrink-0'
            : 'grid grid-cols-3 sm:grid-cols-6 md:grid-cols-3 lg:grid-cols-6 gap-2'
        }
      >
        {/* Przycisk [✓ Wszyscy] w trybie mobilnym / compact (zgodny z makietą) */}
        {compact && onToggleAll && (
          <button
            type="button"
            onClick={onToggleAll}
            aria-pressed={allSelected}
            aria-label="Wszyscy przewoźnicy"
            className={`flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer shadow-xs border ${
              allSelected
                ? 'bg-blue-600 text-white border-blue-600 shadow-blue-600/25'
                : 'bg-white text-zinc-700 border-zinc-200/90 hover:bg-zinc-50'
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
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
              className={`relative flex items-center justify-center transition-all cursor-pointer shrink-0 rounded-xl ${
                compact ? 'h-10' : 'p-1'
              } ${
                isSelected
                  ? 'opacity-100 scale-100 shadow-xs'
                  : 'opacity-40 grayscale-[70%] hover:opacity-75 hover:grayscale-0 scale-95'
              }`}
            >
              <CarrierBadge
                carrier={carrier}
                size={compact ? 'pill' : 'lg'}
                className={compact ? 'h-10 px-3 rounded-xl' : 'w-full h-11'}
              />

              {/* Dyskretny znacznik zaznaczenia w rogu (niebieskie kółko z białym ptaszkiem) */}
              {isSelected && (
                <div className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md border-2 border-white ring-1 ring-blue-600/20">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
