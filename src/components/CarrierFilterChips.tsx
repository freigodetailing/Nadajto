import React from 'react';
import { CarrierId, CARRIER_CONFIG } from '../types/parcel';

interface CarrierFilterChipsProps {
  selectedCarriers: CarrierId[];
  onToggleCarrier: (carrier: CarrierId) => void;
  onToggleAll?: () => void;
  carrierCounts?: Record<CarrierId, number>;
}

export const CarrierFilterChips: React.FC<CarrierFilterChipsProps> = ({
  selectedCarriers,
  onToggleCarrier,
  onToggleAll,
  carrierCounts = { inpost: 0, dpd: 0, dhl: 0, gls: 0, poczta: 0 },
}) => {
  const carriers: CarrierId[] = ['inpost', 'dpd', 'dhl', 'gls', 'poczta'];
  const allSelected = selectedCarriers.length === carriers.length;

  return (
    <div className="space-y-1.5">
      {/* Nagłówek sekcji przewoźników */}
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          Przewoźnicy ({selectedCarriers.length}/5)
        </span>
        {onToggleAll && (
          <button
            type="button"
            onClick={onToggleAll}
            className="text-[11px] font-semibold text-amber-600 hover:text-amber-700 transition-colors"
          >
            {allSelected ? 'Tylko InPost' : 'Zaznacz wszystkich'}
          </button>
        )}
      </div>

      {/* Na desktopie symetryczna siatka 6-kolumnowa:
          Row 1: InPost (2), DPD (2), DHL (2) -> 33.3% każdy
          Row 2: GLS (3), Pocztex (3) -> 50% każdy
          Na mobile: płynny scroll horyzontalny */}
      <div className="flex md:grid md:grid-cols-6 gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {carriers.map((carrier, index) => {
          const conf = CARRIER_CONFIG[carrier];
          const isSelected = selectedCarriers.includes(carrier);
          const count = carrierCounts[carrier] ?? 0;
          // Symetryczny układ 3 na górze + 2 na dole na desktopie
          const gridSpan = index < 3 ? 'md:col-span-2' : 'md:col-span-3';

          return (
            <button
              key={carrier}
              type="button"
              onClick={() => onToggleCarrier(carrier)}
              aria-pressed={isSelected}
              className={`shrink-0 whitespace-nowrap flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold transition-all border shadow-2xs touch-target ${gridSpan} ${
                isSelected
                  ? 'bg-white border-slate-300 text-slate-900 ring-1 ring-slate-200/80 shadow-xs'
                  : 'bg-slate-50/70 border-slate-200/70 text-slate-400 hover:bg-slate-100 hover:text-slate-600 opacity-60'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                  style={{
                    backgroundColor: isSelected ? conf.brandColor : '#94A3B8',
                  }}
                />
                <span className="truncate">{conf.shortName}</span>
              </div>

              {count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-md font-bold shrink-0 ${
                    isSelected
                      ? 'bg-slate-100 text-slate-700'
                      : 'bg-slate-200/60 text-slate-400'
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
