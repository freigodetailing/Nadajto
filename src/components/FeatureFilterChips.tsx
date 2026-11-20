import React from 'react';
import {
  Send,
  Clock,
  Store,
  Building,
  CreditCard,
  QrCode,
  Heart,
  RotateCcw,
} from 'lucide-react';

export interface FilterState {
  onlyCanSend: boolean;
  only247: boolean;
  onlyAutomaty: boolean;
  onlyPunkty: boolean;
  onlyPlacowki: boolean;
  onlyCard: boolean;
  onlyLabelFree: boolean;
  onlyFavorites: boolean;
}

interface FeatureFilterChipsProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  compact?: boolean;
}

export const FeatureFilterChips: React.FC<FeatureFilterChipsProps> = ({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
  compact = false,
}) => {
  const toggle = (key: keyof FilterState) => {
    onChange({
      ...filters,
      [key]: !filters[key],
    });
  };

  const chips = [
    {
      key: 'onlyCanSend' as const,
      label: 'Nadanie',
      icon: Send,
      highlight: true,
    },
    {
      key: 'only247' as const,
      label: 'Czynne 24/7',
      icon: Clock,
    },
    {
      key: 'onlyAutomaty' as const,
      label: 'Automaty',
      icon: Store,
    },
    {
      key: 'onlyPunkty' as const,
      label: 'Punkty i sklepy',
      icon: Store,
    },
    {
      key: 'onlyPlacowki' as const,
      label: 'Placówki pocztowe',
      icon: Building,
    },
    {
      key: 'onlyCard' as const,
      label: 'Karta / BLIK',
      icon: CreditCard,
    },
    {
      key: 'onlyLabelFree' as const,
      label: 'Bez etykiety',
      icon: QrCode,
    },
    {
      key: 'onlyFavorites' as const,
      label: 'Ulubione',
      icon: Heart,
    },
  ];

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 shrink-0">
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors touch-target"
            title="Wyczyść wszystkie filtry"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Wyczyść</span>
          </button>
        )}

        {chips.map(({ key, label, icon: Icon, highlight }) => {
          const isActive = filters[key];

          return (
            <button
              key={key}
              type="button"
              onClick={() => toggle(key)}
              aria-pressed={isActive}
              className={`shrink-0 whitespace-nowrap flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all border shadow-2xs touch-target ${
                isActive
                  ? highlight
                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs font-semibold'
                    : 'bg-zinc-900 text-white border-zinc-950 shadow-xs font-semibold'
                  : highlight
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80 hover:bg-emerald-100 font-semibold'
                  : 'bg-white text-zinc-700 border-zinc-200/80 hover:border-zinc-300 hover:bg-zinc-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
          Filtry punktu
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Wyczyść</span>
          </button>
        )}
      </div>

      <div className="relative">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 pr-8">
          {chips.map(({ key, label, icon: Icon, highlight }) => {
            const isActive = filters[key];

            return (
              <button
                key={key}
                type="button"
                onClick={() => toggle(key)}
                aria-pressed={isActive}
                className={`shrink-0 whitespace-nowrap flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all border shadow-2xs touch-target ${
                  isActive
                    ? highlight
                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs font-semibold'
                      : 'bg-zinc-900 text-white border-zinc-950 shadow-xs font-semibold'
                    : highlight
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80 hover:bg-emerald-100 font-semibold'
                    : 'bg-white text-zinc-700 border-zinc-200/80 hover:border-zinc-300 hover:bg-zinc-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
        {/* Subtelny gradient wskazujący możliwość przewijania w prawo */}
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-zinc-50/90 to-transparent" />
      </div>
    </div>
  );
};
