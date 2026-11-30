import React, { useRef, useState, useCallback, useEffect } from 'react';

export type SheetState = 'collapsed' | 'half' | 'full';

interface BottomSheetProps {
  children: React.ReactNode;
  headerContent: React.ReactNode;
  state: SheetState;
  onChangeState: (state: SheetState) => void;
  hasSelectedPoint?: boolean;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  children,
  headerContent,
  state,
  onChangeState,
  hasSelectedPoint = false,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const contentScrollRef = useRef<HTMLDivElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [dragHeightPx, setDragHeightPx] = useState<number | null>(null);

  const dragMeta = useRef<{
    startY: number;
    startTime: number;
    startHeight: number;
    moved: boolean;
  } | null>(null);

  const getSnapHeights = useCallback(() => {
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const navAndSafe = 60 + 16; // ok. 60px BottomNav + ewentualny safe area
    const collapsedH = 74;
    const halfRatio = hasSelectedPoint ? 0.49 : 0.45;
    const halfH = Math.max(collapsedH + 160, Math.round(vh * halfRatio));
    const fullH = Math.max(halfH + 80, vh - 72 - navAndSafe);
    return { collapsedH, halfH, fullH };
  }, [hasSelectedPoint]);

  // Reset scrolla treści przy zmianie stanu na collapsed lub zmianie punktu
  useEffect(() => {
    if (state === 'collapsed' && contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
  }, [state]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // Nie przechwytuj kliknięć w przyciski wewnątrz nagłówka (np. "Zamknij" czy dropdown sortowania)
      const target = e.target as HTMLElement;
      if (target.closest('button, a, input, select, [data-no-drag="true"]')) {
        return;
      }

      const currentRect = sheetRef.current?.getBoundingClientRect();
      const startHeight = currentRect ? currentRect.height : getSnapHeights().halfH;

      dragMeta.current = {
        startY: e.clientY,
        startTime: Date.now(),
        startHeight,
        moved: false,
      };
      setIsDragging(true);
      setDragHeightPx(startHeight);

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    },
    [getSnapHeights]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const meta = dragMeta.current;
      if (!meta) return;

      const dy = meta.startY - e.clientY;
      if (Math.abs(dy) > 5) {
        meta.moved = true;
      }

      const { collapsedH, fullH } = getSnapHeights();
      const rawNext = meta.startHeight + dy;
      const clamped = Math.max(collapsedH - 10, Math.min(fullH + 12, rawNext));
      setDragHeightPx(clamped);
    },
    [getSnapHeights]
  );

  const finishDrag = useCallback(
    (clientY: number) => {
      const meta = dragMeta.current;
      dragMeta.current = null;
      setIsDragging(false);
      setDragHeightPx(null);

      if (!meta) return;

      // Krótkie stuknięcie w uchwyt (bez przeciągania)
      if (!meta.moved) {
        if (state === 'collapsed') onChangeState('half');
        else if (state === 'half') onChangeState(hasSelectedPoint ? 'full' : 'full');
        else onChangeState('half');
        return;
      }

      const dy = meta.startY - clientY;
      const dt = Math.max(1, Date.now() - meta.startTime);
      const velocity = dy / dt; // px/ms (>0 w górę, <0 w dół)

      const { collapsedH, halfH, fullH } = getSnapHeights();
      const finalHeight = meta.startHeight + dy;

      // Szybki gest (flick)
      if (velocity > 0.35) {
        if (state === 'collapsed') onChangeState('half');
        else onChangeState('full');
        return;
      }
      if (velocity < -0.35) {
        if (state === 'full') onChangeState('half');
        else onChangeState('collapsed');
        return;
      }

      // Snap do najbliższego progu
      const distances: { key: SheetState; d: number }[] = [
        { key: 'collapsed', d: Math.abs(finalHeight - collapsedH) },
        { key: 'half', d: Math.abs(finalHeight - halfH) },
        { key: 'full', d: Math.abs(finalHeight - fullH) },
      ];
      distances.sort((a, b) => a.d - b.d);
      onChangeState(distances[0].key);
    },
    [state, hasSelectedPoint, onChangeState, getSnapHeights]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragMeta.current) return;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      finishDrag(e.clientY);
    },
    [finishDrag]
  );

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragMeta.current) return;
      finishDrag(e.clientY);
    },
    [finishDrag]
  );

  const heightClasses: Record<SheetState, string> = {
    collapsed: 'h-[74px]',
    half: hasSelectedPoint ? 'h-[min(49dvh,420px)]' : 'h-[45dvh]',
    full: 'h-[calc(100dvh-max(env(safe-area-inset-top,0px),12px)-64px-60px-env(safe-area-inset-bottom,0px))]',
  };

  return (
    <section
      ref={sheetRef}
      aria-label="Panel punktów paczkowych"
      style={
        isDragging && dragHeightPx !== null
          ? { height: `${dragHeightPx}px`, transition: 'none' }
          : undefined
      }
      className={`fixed left-0 right-0 z-30 bottom-[calc(60px+env(safe-area-inset-bottom,0px))] bg-white rounded-t-[26px] shadow-[0_-8px_32px_rgba(15,23,42,0.12)] border-t border-slate-200/90 flex flex-col md:hidden ${
        isDragging ? '' : `transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${heightClasses[state]}`
      }`}
    >
      {/* Uchwyt przeciągania + nagłówek arkusza (touch-none tylko na uchwycie) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onChangeState(state === 'collapsed' ? 'half' : state === 'half' ? 'full' : 'collapsed');
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={
          state === 'collapsed'
            ? 'Rozwiń panel punktów'
            : state === 'half'
            ? 'Rozwiń lub zwiń panel punktów'
            : 'Zwiń panel punktów'
        }
        aria-expanded={state !== 'collapsed'}
        className="w-full flex flex-col items-center pt-2.5 pb-2 cursor-grab active:cursor-grabbing select-none shrink-0 touch-none"
      >
        <div className="w-10 h-1 rounded-full bg-zinc-300/90 mb-2" />

        <div className="w-full px-4 flex items-center justify-between min-h-[38px]">
          <div className="flex-1 min-w-0 text-sm font-bold text-zinc-900 leading-tight">
            {headerContent}
          </div>
        </div>
      </div>

      {/* Zawartość arkusza — ukryta wizualnie w stanie zwiniętym dla czystości scrolla */}
      <div
        ref={contentScrollRef}
        className={`flex-1 overflow-y-auto overscroll-contain px-3.5 pb-5 ${
          state === 'collapsed' ? 'pointer-events-none opacity-0' : 'opacity-100 transition-opacity duration-150'
        }`}
      >
        {children}
      </div>
    </section>
  );
};
