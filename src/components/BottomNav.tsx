import React from 'react';
import { MapPin, List, Heart, Settings } from 'lucide-react';

export type MobileTab = 'map' | 'list' | 'favorites' | 'settings';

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
  const tabs = [
    {
      id: 'map' as const,
      label: 'Mapa',
      icon: MapPin,
    },
    {
      id: 'list' as const,
      label: 'Lista',
      icon: List,
    },
    {
      id: 'favorites' as const,
      label: 'Ulubione',
      icon: Heart,
      badge: favoriteCount > 0 ? favoriteCount : undefined,
    },
    {
      id: 'settings' as const,
      label: 'Info',
      icon: Settings,
    },
  ];

  return (
    <nav
      aria-label="Dolna nawigacja mobilna"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/98 backdrop-blur-lg border-t border-zinc-200/80 pb-[env(safe-area-inset-bottom,0px)]"
      style={{ boxShadow: '0 -2px 16px rgba(0,0,0,0.07)' }}
    >
      <div className="h-[60px] flex items-stretch justify-around">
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
              className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 transition-colors cursor-pointer active:bg-zinc-100/60 ${
                isActive ? 'text-blue-600' : 'text-zinc-400'
              }`}
            >
              {/* Aktywny indykator — pill na górze ikony */}
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[3px] rounded-full bg-blue-600" />
              )}

              <div className="relative flex items-center justify-center">
                <Icon
                  className={`w-[22px] h-[22px] transition-all duration-150 ${
                    isActive
                      ? 'text-blue-600 stroke-[2.2]'
                      : 'text-zinc-400 stroke-[1.8]'
                  }`}
                />
                {tab.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-3 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </div>

              <span
                className={`text-[11px] leading-none font-semibold tracking-tight ${
                  isActive ? 'text-blue-600 font-bold' : 'text-zinc-500'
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
