import React from 'react';
import {
  Send,
  Clock,
  Store,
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

  // Obsługa przełącznika typu punktu (Segmented control)
  const setPointType = (type: 'all' | 'automaty' | 'punkty') => {
    if (type === 'all') {
      onChange({
        ...filters,
        onlyAutomaty: false,
        onlyPunkty: false,
        onlyPlacowki: false,
        only247: false,
      });
    } else if (type === 'automaty') {
      onChange({
        ...filters,
        onlyAutomaty: true,
        onlyPunkty: false,
        onlyPlacowki: false,
        only247: true,
      });
    } else {
      onChange({
        ...filters,
        onlyAutomaty: false,
        onlyPunkty: true,
        onlyPlacowki: false,
        only247: false,
      });
    }
  };

  const isAutomatyActive = filters.onlyAutomaty;
  const isPunktyActive = filters.onlyPunkty && !filters.onlyAutomaty;
  const isAllTypes = !isAutomatyActive && !isPunktyActive;

  const serviceChips = [
    {
      key: 'onlyCanSend' as const,
      label: 'Nadanie paczki',
      icon: Send,
    },
    {
      key: 'onlyLabelFree' as const,
      label: 'Bez etykiety (apka/kod)',
      icon: QrCode,
    },
    {
      key: 'onlyCard' as const,
      label: 'Płatność kartą / BLIK',
      icon: CreditCard,
    },
    {
      key: 'onlyFavorites' as const,
      label: 'Ulubione',
      icon: Heart,
    },
  ];

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto no-scrollbar py-0.5">
        <button
          type="button"
          onClick={() => setPointType('automaty')}
          className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all touch-target cursor-pointer ${
            isAutomatyActive
              ? 'bg-zinc-900 border-zinc-900 text-white shadow-xs'
              : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Automaty 24/7</span>
        </button>

        <button
          type="button"
          onClick={() => toggle('onlyCanSend')}
          className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all touch-target cursor-pointer ${
            filters.onlyCanSend
              ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
              : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>Nadanie</span>
        </button>

        <button
          type="button"
          onClick={() => toggle('onlyLabelFree')}
          className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all touch-target cursor-pointer ${
            filters.onlyLabelFree
              ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
              : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
          }`}
        >
          <QrCode className="w-3.5 h-3.5" />
          <span>Bez etykiety</span>
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="shrink-0 flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors touch-target cursor-pointer"
            title="Wyczyść filtry"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Segmented Control dla typu punktu */}
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
          Typ lokalizacji
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="text-[11px] font-semibold text-rose-600 hover:text-rose-800 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Resetuj</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 p-1 bg-zinc-100 rounded-xl border border-zinc-200/80 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setPointType('all')}
          className={`py-1 px-2 rounded-lg transition-all text-center cursor-pointer ${
            isAllTypes
              ? 'bg-white text-zinc-900 shadow-2xs font-bold'
              : 'text-zinc-500 hover:text-zinc-800'
          }`}
        >
          Wszystkie
        </button>
        <button
          type="button"
          onClick={() => setPointType('automaty')}
          className={`py-1 px-2 rounded-lg transition-all text-center flex items-center justify-center gap-1 cursor-pointer ${
            isAutomatyActive
              ? 'bg-white text-zinc-900 shadow-2xs font-bold'
              : 'text-zinc-500 hover:text-zinc-800'
          }`}
        >
          <Clock className="w-3 h-3 text-amber-500 shrink-0" />
          <span>Automaty 24/7</span>
        </button>
        <button
          type="button"
          onClick={() => setPointType('punkty')}
          className={`py-1 px-2 rounded-lg transition-all text-center flex items-center justify-center gap-1 cursor-pointer ${
            isPunktyActive
              ? 'bg-white text-zinc-900 shadow-2xs font-bold'
              : 'text-zinc-500 hover:text-zinc-800'
          }`}
        >
          <Store className="w-3 h-3 text-blue-500 shrink-0" />
          <span>Punkty i sklepy</span>
        </button>
      </div>

      {/* Szybkie filtry usługowe */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {serviceChips.map((chip) => {
          const Icon = chip.icon;
          const active = filters[chip.key];

          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => toggle(chip.key)}
              aria-pressed={active}
              className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                active
                  ? 'bg-zinc-900 border-zinc-900 text-white shadow-2xs'
                  : 'bg-white border-zinc-200/80 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
              }`}
            >
              <Icon className={`w-3 h-3 ${active ? 'text-white' : 'text-zinc-400'}`} />
              <span>{chip.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
