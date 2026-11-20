import React, { useRef, useState } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';

export type SheetState = 'collapsed' | 'half' | 'full';

interface BottomSheetProps {
  children: React.ReactNode;
  headerContent: React.ReactNode;
  state: SheetState;
  onChangeState: (state: SheetState) => void;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  children,
  headerContent,
  state,
  onChangeState,
}) => {
  const [startY, setStartY] = useState<number | null>(null);
  const [currentY, setCurrentY] = useState<number | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  // Wysokości arkusza umieszczonego bezpośrednio nad dolną nawigacją (4rem = 64px)
  const heightStyles: Record<SheetState, string> = {
    collapsed: 'h-[72px]',
    half: 'h-[48dvh]',
    full: 'h-[calc(100dvh-170px)]',
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartY(e.touches[0].clientY);
    setCurrentY(e.touches[0].clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startY === null) return;
    setCurrentY(e.touches[0].clientY);
  };

  const handleTouchEnd = () => {
    if (startY === null || currentY === null) {
      setStartY(null);
      setCurrentY(null);
      return;
    }

    const deltaY = currentY - startY;
    const threshold = 35;

    if (deltaY < -threshold) {
      // Przeciągnięcie w górę
      if (state === 'collapsed') onChangeState('half');
      else if (state === 'half') onChangeState('full');
    } else if (deltaY > threshold) {
      // Przeciągnięcie w dół
      if (state === 'full') onChangeState('half');
      else if (state === 'half') onChangeState('collapsed');
    }

    setStartY(null);
    setCurrentY(null);
  };

  const handleToggleClick = () => {
    if (state === 'collapsed') onChangeState('half');
    else if (state === 'half') onChangeState('full');
    else onChangeState('half');
  };

  return (
    <div
      ref={sheetRef}
      className={`fixed left-0 right-0 z-30 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] bg-white/98 backdrop-blur-xl rounded-t-3xl shadow-[0_-8px_30px_rgba(0,0,0,0.12)] border-t border-zinc-200/90 transition-all duration-300 ease-out flex flex-col md:hidden ${heightStyles[state]}`}
    >
      {/* Uchwyt przeciągania i nagłówek arkusza */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleToggleClick}
        role="button"
        tabIndex={0}
        aria-label="Rozwiń lub zwiń listę najbliższych punktów"
        className="w-full flex flex-col items-center pt-2.5 pb-2 cursor-pointer select-none shrink-0 touch-target"
      >
        {/* Szary pasek przeciągania (drag handle) */}
        <div className="w-10 h-1.5 rounded-full bg-zinc-300 mb-2" />

        <div className="w-full px-4 flex items-center justify-between text-xs text-zinc-800 font-semibold">
          <div className="flex-1 truncate">{headerContent}</div>
          <div className="text-zinc-400 p-1 flex items-center shrink-0">
            {state === 'collapsed' ? (
              <ChevronUp className="w-4 h-4 text-zinc-500" />
            ) : state === 'full' ? (
              <ChevronDown className="w-4 h-4 text-zinc-500" />
            ) : (
              <ChevronUp className="w-4 h-4 text-zinc-500" />
            )}
          </div>
        </div>
      </div>

      {/* Zawartość arkusza z płynnym przewijaniem */}
      <div className="flex-1 overflow-y-auto px-3.5 pb-3 overscroll-contain">
        {children}
      </div>
    </div>
  );
};
