import React from 'react';
import {
  Package,
  Store,
  Send,
  CreditCard,
  Heart,
  RotateCcw,
  Tag,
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
  favoriteCount?: number;
  compact?: boolean;
}

export const FeatureFilterChips: React.FC<FeatureFilterChipsProps> = ({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
  favoriteCount = 0,
  compact = false,
}) => {
  const toggle = (key: keyof FilterState) => {
    onChange({
      ...filters,
      [key]: !filters[key],
    });
  };

  const handlePointTypeToggle = (type: 'automaty' | 'punkty') => {
    if (type === 'automaty') {
      onChange({
        ...filters,
        onlyAutomaty: !filters.onlyAutomaty,
      });
    } else {
      onChange({
        ...filters,
        onlyPunkty: !filters.onlyPunkty,
      });
    }
  };

  return (
    <div className={compact ? 'flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1' : 'space-y-2'}>
      {/* Nagłówek sekcji */}
      {!compact && (
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5 font-bold text-xs text-zinc-900">
            <Tag className="w-3.5 h-3.5 text-zinc-500" strokeWidth={1.75} />
            <span>Rodzaj punktu</span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Resetuj filtry</span>
            </button>
          )}
        </div>
      )}

      {/* Rząd przycisków rodzajów punktów */}
      <div
        className={
          compact
            ? 'flex items-center gap-1.5 shrink-0'
            : 'grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3 gap-1.5'
        }
      >
        {/* 1. Paczkomaty i automaty */}
        <button
          type="button"
          onClick={() => handlePointTypeToggle('automaty')}
          aria-pressed={filters.onlyAutomaty}
          className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all border touch-target cursor-pointer ${
            filters.onlyAutomaty
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-white text-zinc-700 border-zinc-200/90 hover:bg-zinc-50/90 hover:border-zinc-300'
          }`}
        >
          <Package className={`w-4 h-4 ${filters.onlyAutomaty ? 'text-white' : 'text-blue-600'}`} />
          <span className="truncate">Paczkomaty i automaty</span>
        </button>

        {/* 2. Punkty odbioru */}
        <button
          type="button"
          onClick={() => handlePointTypeToggle('punkty')}
          aria-pressed={filters.onlyPunkty}
          className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all border touch-target cursor-pointer ${
            filters.onlyPunkty
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-white text-zinc-700 border-zinc-200/90 hover:bg-zinc-50/90 hover:border-zinc-300'
          }`}
        >
          <Store className={`w-4 h-4 ${filters.onlyPunkty ? 'text-white' : 'text-zinc-600'}`} />
          <span className="truncate">Punkty odbioru</span>
        </button>

        {/* 3. Punkty nadania */}
        <button
          type="button"
          onClick={() => toggle('onlyCanSend')}
          aria-pressed={filters.onlyCanSend}
          className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all border touch-target cursor-pointer ${
            filters.onlyCanSend
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-white text-zinc-700 border-zinc-200/90 hover:bg-zinc-50/90 hover:border-zinc-300'
          }`}
        >
          <Send className={`w-4 h-4 ${filters.onlyCanSend ? 'text-white' : 'text-emerald-600'}`} />
          <span className="truncate">Punkty nadania</span>
        </button>
      </div>

      {/* Dodatkowy rząd: Płatność kartą oraz Ulubione */}
      <div className="flex items-center gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={() => toggle('onlyCard')}
          aria-pressed={filters.onlyCard}
          className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all border cursor-pointer ${
            filters.onlyCard
              ? 'bg-blue-50 text-blue-700 border-blue-300 ring-1 ring-blue-300/50'
              : 'bg-white text-zinc-600 border-zinc-200/80 hover:bg-zinc-50'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5 text-zinc-500" />
          <span>Płatność kartą / BLIK</span>
        </button>

        <button
          type="button"
          onClick={() => toggle('onlyFavorites')}
          aria-pressed={filters.onlyFavorites}
          className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border cursor-pointer ${
            filters.onlyFavorites
              ? 'bg-rose-50 text-rose-700 border-rose-300 ring-1 ring-rose-300/50 font-bold'
              : 'bg-white text-zinc-600 border-zinc-200/80 hover:bg-zinc-50'
          }`}
        >
          <Heart
            className={`w-3.5 h-3.5 ${
              filters.onlyFavorites ? 'fill-rose-500 text-rose-500' : 'text-zinc-400'
            }`}
          />
          <span>Ulubione</span>
          {favoriteCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
              {favoriteCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
