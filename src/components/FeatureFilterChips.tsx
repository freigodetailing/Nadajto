import React from 'react';
import {
  Package,
  Store,
  Send,
  CreditCard,
  Heart,
  RotateCcw,
  Clock,
  QrCode,
  Building2,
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
  variant?: 'pills' | 'modal';
}

export const FeatureFilterChips: React.FC<FeatureFilterChipsProps> = ({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
  favoriteCount = 0,
  variant = 'pills',
}) => {
  const toggle = (key: keyof FilterState) => {
    onChange({
      ...filters,
      [key]: !filters[key],
    });
  };

  if (variant === 'modal') {
    const kindOptions: { key: keyof FilterState; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
      { key: 'onlyAutomaty', label: 'Automaty paczkowe', icon: Package },
      { key: 'onlyPunkty', label: 'Punkty partnerskie i sklepy', icon: Store },
      { key: 'onlyPlacowki', label: 'Placówki pocztowe', icon: Building2 },
    ];

    const featureOptions: {
      key: keyof FilterState;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
    }[] = [
      { key: 'only247', label: 'Czynne całodobowo 24/7', icon: Clock },
      { key: 'onlyCanSend', label: 'Możliwość nadania paczki', icon: Send },
      { key: 'onlyLabelFree', label: 'Nadanie bez etykiety (QR)', icon: QrCode },
      { key: 'onlyCard', label: 'Płatność kartą / BLIK', icon: CreditCard },
      { key: 'onlyFavorites', label: 'Tylko ulubione punkty', icon: Heart, badge: favoriteCount },
    ];

    return (
      <div className="space-y-5">
        <div className="space-y-2.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
            Rodzaj punktu
          </h4>
          <div className="grid grid-cols-1 gap-2">
            {kindOptions.map((opt) => {
              const Icon = opt.icon;
              const active = filters[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => toggle(opt.key)}
                  aria-pressed={active}
                  className={`touch-target flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-blue-50/90 text-blue-800 border-blue-300 shadow-2xs'
                      : 'bg-slate-50/75 text-slate-700 border-slate-200/75 hover:bg-slate-100/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-blue-600' : 'text-slate-500'}`} />
                    <span>{opt.label}</span>
                  </span>
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center text-[10px] ${
                      active ? 'bg-blue-600 text-white border-blue-600 font-bold' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {active ? '✓' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
            Dostępność i funkcje
          </h4>
          <div className="grid grid-cols-1 gap-2">
            {featureOptions.map((opt) => {
              const Icon = opt.icon;
              const active = filters[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => toggle(opt.key)}
                  aria-pressed={active}
                  className={`touch-target flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? opt.key === 'onlyFavorites'
                        ? 'bg-rose-50 text-rose-800 border-rose-300 shadow-2xs'
                        : 'bg-blue-50/90 text-blue-800 border-blue-300 shadow-2xs'
                      : 'bg-slate-50/75 text-slate-700 border-slate-200/75 hover:bg-slate-100/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${
                        active
                          ? opt.key === 'onlyFavorites'
                            ? 'text-rose-600 fill-rose-500'
                            : 'text-blue-600'
                          : opt.key === 'onlyFavorites'
                          ? 'text-rose-500'
                          : 'text-slate-500'
                      }`}
                    />
                    <span>{opt.label}</span>
                    {opt.badge !== undefined && opt.badge > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                          active ? 'bg-rose-200/70 text-rose-800' : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    )}
                  </span>
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center text-[10px] ${
                      active
                        ? opt.key === 'onlyFavorites'
                          ? 'bg-rose-500 text-white border-rose-500 font-bold'
                          : 'bg-blue-600 text-white border-blue-600 font-bold'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {active ? '✓' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Wariant compact/pills do panelu bocznego (Desktop)
  const pillItems: {
    key: keyof FilterState;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { key: 'only247', label: '24/7', icon: Clock },
    { key: 'onlyAutomaty', label: 'Automaty', icon: Package },
    { key: 'onlyPunkty', label: 'Punkty', icon: Store },
    { key: 'onlyCanSend', label: 'Nadanie', icon: Send },
    { key: 'onlyLabelFree', label: 'Bez etykiety', icon: QrCode },
    { key: 'onlyCard', label: 'Karta / BLIK', icon: CreditCard },
    { key: 'onlyFavorites', label: 'Ulubione', icon: Heart, badge: favoriteCount },
  ];

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1.5">
        {pillItems.map((item) => {
          const Icon = item.icon;
          const active = filters[item.key];
          const isFav = item.key === 'onlyFavorites';

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => toggle(item.key)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold transition-all border cursor-pointer ${
                active
                  ? isFav
                    ? 'bg-rose-50 text-rose-700 border-rose-200 shadow-2xs'
                    : 'bg-blue-50/90 text-blue-700 border-blue-200/90 shadow-2xs'
                  : 'bg-slate-50/80 text-slate-700 border-slate-200/75 hover:bg-slate-100/80 hover:border-slate-300/80'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 ${
                  active
                    ? isFav
                      ? 'fill-rose-500 text-rose-600'
                      : 'text-blue-600'
                    : isFav
                    ? 'text-rose-500'
                    : 'text-slate-500'
                }`}
              />
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`px-1.5 rounded-full text-[10px] font-black leading-tight ${
                    active ? 'bg-rose-200/80 text-rose-800' : 'bg-slate-100 text-zinc-700'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11.5px] font-bold text-zinc-600 hover:text-zinc-900 bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Wyczyść</span>
          </button>
        )}
      </div>
    </div>
  );
};
