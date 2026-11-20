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

  const heightStyles: Record<SheetState, string> = {
    collapsed: 'h-[62px]',
    half: 'h-[52dvh]',
    full: 'h-[88dvh]',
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
      if (state === 'collapsed') onChangeState('half');
      else if (state === 'half') onChangeState('full');
    } else if (deltaY > threshold) {
      if (state === 'full') onChangeState('half');
      else if (state === 'half') onChangeState('collapsed');
    }

    setStartY(null);
    setCurrentY(null);
  };

  const handleToggleClick = () => {
    if (state === 'collapsed') onChangeState('half');
    else if (state === 'half') onChangeState('full');
    else onChangeState('collapsed');
  };

  return (
    <div
      ref={sheetRef}
      className={`fixed bottom-0 left-0 right-0 z-40 bg-white/98 backdrop-blur-md rounded-t-2xl shadow-2xl border-t border-zinc-200/90 transition-all duration-300 ease-out flex flex-col md:hidden safe-bottom ${heightStyles[state]}`}
    >
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleToggleClick}
        role="button"
        tabIndex={0}
        aria-label="Zmień wysokość panelu punktów"
        className="w-full flex flex-col items-center pt-2 pb-1.5 cursor-pointer select-none shrink-0 touch-target"
      >
        <div className="w-9 h-1 rounded-full bg-zinc-300 mb-1" />
        <div className="w-full px-4 flex items-center justify-between text-xs text-zinc-800 font-semibold">
          <div className="flex-1 truncate">{headerContent}</div>
          <div className="text-zinc-400 p-1 flex items-center">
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

      <div className="flex-1 overflow-y-auto px-4 pb-4 overscroll-contain">
        {children}
      </div>
    </div>
  );
};
