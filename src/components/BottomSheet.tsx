import React, { useRef, useState, useCallback } from 'react';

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
  const [deltaY, setDeltaY] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);

  const heightStyles: Record<SheetState, string> = {
    collapsed: 'h-[80px]',
    half: 'h-[52dvh]',
    full: 'h-[calc(100dvh-env(safe-area-inset-top,44px)-4rem)]',
  };

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setStartY(e.touches[0].clientY);
    setDeltaY(0);
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (startY === null) return;
      const dy = e.touches[0].clientY - startY;
      setDeltaY(dy);
    },
    [startY]
  );

  const handleTouchEnd = useCallback(() => {
    if (startY === null) {
      setStartY(null);
      setDeltaY(0);
      return;
    }

    const threshold = 40;

    if (deltaY < -threshold) {
      if (state === 'collapsed') onChangeState('half');
      else if (state === 'half') onChangeState('full');
    } else if (deltaY > threshold) {
      if (state === 'full') onChangeState('half');
      else if (state === 'half') onChangeState('collapsed');
    }

    setStartY(null);
    setDeltaY(0);
  }, [startY, deltaY, state, onChangeState]);

  const handleToggleClick = () => {
    if (state === 'collapsed') onChangeState('half');
    else if (state === 'half') onChangeState('full');
    else onChangeState('half');
  };

  return (
    <div
      ref={sheetRef}
      className={`fixed left-0 right-0 z-30 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] bg-white rounded-t-[24px] shadow-[0_-6px_32px_rgba(0,0,0,0.13)] border-t border-zinc-200/80 transition-[height] duration-250 ease-out flex flex-col md:hidden ${heightStyles[state]}`}
    >
      {/* Uchwyt przeciągania */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleToggleClick}
        role="button"
        tabIndex={0}
        aria-label="Rozwiń lub zwiń panel punktów"
        className="w-full flex flex-col items-center pt-3 pb-2 cursor-pointer select-none shrink-0"
      >
        {/* Drag handle — szeroki i czytelny */}
        <div className="w-12 h-[5px] rounded-full bg-zinc-300/80 mb-2.5" />

        {/* Nagłówek z treścią przekazaną z góry */}
        <div className="w-full px-4 flex items-center justify-between min-h-[36px]">
          <div className="flex-1 min-w-0 text-[14px] font-bold text-zinc-900 leading-tight">
            {headerContent}
          </div>
        </div>
      </div>

      {/* Zawartość z płynnym przewijaniem */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-3.5 pb-4">
        {children}
      </div>
    </div>
  );
};
