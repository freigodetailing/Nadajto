import React from 'react';
import { MapPin, List, Heart, Database } from 'lucide-react';

export type MobileTab = 'map' | 'list' | 'favorites' | 'info';

interface BottomNavProps {
  activeTab: MobileTab;
  onChangeTab: (tab: MobileTab) => void;
  favoriteCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  favoriteCount = 0,
}) => {
  const tabs: {
    id: MobileTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    {
      id: 'map',
      label: 'Mapa',
      icon: MapPin,
    },
    {
      id: 'list',
      label: 'Lista',
      icon: List,
    },
    {
      id: 'favorites',
      label: 'Ulubione',
      icon: Heart,
      badge: favoriteCount > 0 ? favoriteCount : undefined,
    },
    {
      id: 'info',
      label: 'Baza',
      icon: Database,
    },
  ];

  return (
    <nav
      aria-label="Dolna nawigacja mobilna"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/97 backdrop-blur-lg border-t border-slate-200/90 pb-[env(safe-area-inset-bottom,0px)]"
      style={{ boxShadow: '0 -4px 20px rgba(15, 23, 42, 0.06)' }}
    >
      <div className="h-[60px] flex items-stretch justify-around px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              aria-label={tab.label}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 transition-colors cursor-pointer rounded-2xl active:scale-95 ${
                isActive ? 'text-blue-600' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <div
                className={`relative flex items-center justify-center px-3.5 py-1 rounded-2xl transition-colors ${
                  isActive ? 'bg-blue-50' : ''
                }`}
              >
                <Icon
                  className={`w-[20px] h-[20px] transition-all duration-150 ${
                    isActive
                      ? 'text-blue-600 stroke-[2.25]'
                      : 'text-zinc-500 stroke-[1.85]'
                  }`}
                />
                {tab.badge !== undefined && (
                  <span className="absolute -top-1 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-black flex items-center justify-center shadow-xs ring-2 ring-white">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </div>

              <span
                className={`text-[11px] leading-none tracking-tight ${
                  isActive ? 'text-blue-700 font-bold' : 'text-zinc-600 font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
