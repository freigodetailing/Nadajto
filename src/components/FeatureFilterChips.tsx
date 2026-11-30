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
  includeCollectOnly: boolean;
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
      { key: 'onlyAutomaty', label: 'Automaty', icon: Package },
      { key: 'onlyPunkty', label: 'Punkty partnerskie', icon: Store },
      { key: 'onlyPlacowki', label: 'Placówki pocztowe', icon: Building2 },
    ];

    const featureOptions: {
      key: keyof FilterState;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
    }[] = [
      { key: 'only247', label: 'Całodobowe 24/7', icon: Clock },
      { key: 'onlyLabelFree', label: 'Nadanie bez etykiety', icon: QrCode },
      { key: 'onlyCard', label: 'Karta / BLIK', icon: CreditCard },
      { key: 'onlyFavorites', label: 'Ulubione', icon: Heart, badge: favoriteCount },
      { key: 'includeCollectOnly', label: 'Pokaż też punkty tylko do odbioru', icon: Send },
    ];

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Rodzaj punktu
          </h4>
          <div className="grid grid-cols-1 gap-1.5">
            {kindOptions.map((opt) => {
              const Icon = opt.icon;
              const active = filters[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => toggle(opt.key)}
                  aria-pressed={active}
                  className={`h-11 flex items-center justify-between px-3.5 rounded-xl text-[13px] font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-50/90 dark:bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-500/40'
                      : 'bg-slate-50/75 dark:bg-slate-800/75 text-slate-700 dark:text-slate-200 border-slate-200/75 dark:border-slate-700/80 hover:bg-slate-100/80 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`} />
                    <span>{opt.label}</span>
                  </span>
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center text-[11px] ${
                      active ? 'bg-blue-600 text-white border-blue-600 font-bold' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                    }`}
                  >
                    {active ? '✓' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Dostępność i usługi
          </h4>
          <div className="grid grid-cols-1 gap-1.5">
            {featureOptions.map((opt) => {
              const Icon = opt.icon;
              const active = filters[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => toggle(opt.key)}
                  aria-pressed={active}
                  className={`h-11 flex items-center justify-between px-3.5 rounded-xl text-[13px] font-medium border transition-colors cursor-pointer ${
                    active
                      ? opt.key === 'onlyFavorites'
                        ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-500/40'
                        : 'bg-blue-50/90 dark:bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-500/40'
                      : 'bg-slate-50/75 dark:bg-slate-800/75 text-slate-700 dark:text-slate-200 border-slate-200/75 dark:border-slate-700/80 hover:bg-slate-100/80 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${
                        active
                          ? opt.key === 'onlyFavorites'
                            ? 'text-rose-600 dark:text-rose-400 fill-rose-500'
                            : 'text-blue-600 dark:text-blue-400'
                          : opt.key === 'onlyFavorites'
                          ? 'text-rose-500 dark:text-rose-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    />
                    <span>{opt.label}</span>
                    {opt.badge !== undefined && opt.badge > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          active ? 'bg-rose-200/70 dark:bg-rose-500/30 text-rose-800 dark:text-rose-200' : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    )}
                  </span>
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center text-[11px] ${
                      active
                        ? opt.key === 'onlyFavorites'
                          ? 'bg-rose-500 text-white border-rose-500 font-bold'
                          : 'bg-blue-600 text-white border-blue-600 font-bold'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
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

  // Wariant compact/pills do panelu bocznego (Desktop) — najczęstsze filtry nadania paczki
  const pillItems: {
    key: keyof FilterState;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { key: 'only247', label: '24/7', icon: Clock },
    { key: 'onlyLabelFree', label: 'Bez etykiety', icon: QrCode },
    { key: 'onlyAutomaty', label: 'Automaty', icon: Package },
    { key: 'onlyPunkty', label: 'Punkty', icon: Store },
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
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors border cursor-pointer ${
                active
                  ? isFav
                    ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/35'
                    : 'bg-blue-50/90 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200/90 dark:border-blue-500/35'
                  : 'bg-slate-50/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200/75 dark:border-slate-700/80 hover:bg-slate-100/80 dark:hover:bg-slate-800'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 ${
                  active
                    ? isFav
                      ? 'fill-rose-500 text-rose-600 dark:text-rose-400'
                      : 'text-blue-600 dark:text-blue-400'
                    : isFav
                    ? 'text-rose-500 dark:text-rose-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              />
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`px-1.5 rounded-full text-[11px] font-semibold leading-tight ${
                    active ? 'bg-rose-200/80 dark:bg-rose-500/30 text-rose-800 dark:text-rose-200' : 'bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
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
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Wyczyść</span>
          </button>
        )}
      </div>
    </div>
  );
};
