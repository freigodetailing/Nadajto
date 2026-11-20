import React from 'react';
import { Check } from 'lucide-react';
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
    <div className={compact ? 'flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 w-full' : 'space-y-2'}>
      {/* Nagłówek sekcji z przyciskiem szybkiego zaznaczania wszystkich (Desktop) */}
      {!compact && (
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5 font-bold text-xs text-zinc-900">
            <span>🚚</span>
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
            ? 'flex items-center gap-1.5 shrink-0'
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
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer shadow-xs border ${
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
              className={`relative flex items-center justify-center rounded-2xl transition-all cursor-pointer group shrink-0 ${
                compact ? 'h-9 px-1' : 'p-1 touch-target'
              } ${
                isSelected
                  ? 'ring-2 ring-blue-600/90 shadow-sm scale-100'
                  : 'opacity-40 grayscale-[60%] hover:opacity-75 hover:grayscale-0 scale-95'
              }`}
            >
              <CarrierBadge
                carrier={carrier}
                size={compact ? 'md' : 'lg'}
                className={compact ? 'h-8 px-2.5 min-w-[70px] rounded-xl' : 'w-full h-11'}
              />

              {/* Znacznik zaznaczenia w rogu (niebieskie kółko z białym ptaszkiem na desktopie) */}
              {!compact && isSelected && (
                <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md border-2 border-white ring-1 ring-blue-600/20">
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
