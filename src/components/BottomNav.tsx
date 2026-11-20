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
      label: 'Ustawienia',
      icon: Settings,
    },
  ];

  return (
    <nav
      aria-label="Dolna nawigacja mobilna"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/98 backdrop-blur-lg border-t border-zinc-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="h-16 flex items-center justify-around px-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              aria-label={tab.label}
              aria-selected={isActive}
              className={`relative flex-1 flex flex-col items-center justify-center h-full py-1.5 transition-colors cursor-pointer touch-target ${
                isActive ? 'text-blue-600' : 'text-zinc-400 hover:text-zinc-600'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon
                  className={`w-5 h-5 transition-transform duration-150 ${
                    isActive ? 'scale-110 text-blue-600 fill-blue-600/15' : 'text-zinc-500'
                  }`}
                />
                {tab.badge !== undefined && (
                  <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {tab.badge}
                  </span>
                )}
              </div>

              <span
                className={`text-[11px] mt-1 tracking-tight transition-all ${
                  isActive ? 'font-extrabold text-blue-600' : 'font-medium text-zinc-500'
                }`}
              >
                {tab.label}
              </span>

              {/* Niebieska kreska wskaźnika aktywnej zakładki (zgodnie z makietą) */}
              {isActive && (
                <span className="absolute bottom-1 w-6 h-0.5 rounded-full bg-blue-600" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
