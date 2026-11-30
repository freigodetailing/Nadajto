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
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  const rafIdRef = useRef<number | null>(null);

  const dragMeta = useRef<{
    startY: number;
    startTime: number;
    startHeight: number;
    moved: boolean;
  } | null>(null);

  // Gest przeciągania w dół z wnętrza przewijalnej treści (gdy scrollTop === 0)
  const contentSwipeMeta = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    startHeight: number;
    engaged: boolean;
    cancelled: boolean;
  } | null>(null);

  const getSnapHeights = useCallback(() => {
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const navAndSafe = 60 + 16;
    const collapsedH = 74;
    const halfRatio = hasSelectedPoint ? 0.5 : 0.45;
    const halfH = Math.max(collapsedH + 170, Math.round(vh * halfRatio));
    const fullH = Math.max(halfH + 80, vh - 72 - navAndSafe);
    return { collapsedH, halfH, fullH };
  }, [hasSelectedPoint]);

  const applyLiveHeight = useCallback((px: number | null) => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    const el = sheetRef.current;
    if (!el) return;

    if (px === null) {
      el.style.height = '';
      el.style.transition = '';
      return;
    }

    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      if (sheetRef.current) {
        sheetRef.current.style.transition = 'none';
        sheetRef.current.style.height = `${Math.round(px)}px`;
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  // Reset scrolla treści przy zmianie stanu na collapsed
  useEffect(() => {
    if (state === 'collapsed' && contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
  }, [state]);

  const snapFromDrag = useCallback(
    (startY: number, startTime: number, startHeight: number, clientY: number, moved: boolean) => {
      applyLiveHeight(null);
      setIsDraggingUI(false);

      if (!moved) {
        if (state === 'collapsed') onChangeState('half');
        else if (state === 'half') onChangeState('full');
        else onChangeState('half');
        return;
      }

      const dy = startY - clientY; // > 0 w górę, < 0 w dół
      const dt = Math.max(1, Date.now() - startTime);
      const velocity = dy / dt;

      const { collapsedH, halfH, fullH } = getSnapHeights();
      const finalHeight = startHeight + dy;

      if (velocity > 0.32) {
        if (state === 'collapsed') onChangeState('half');
        else onChangeState('full');
        return;
      }
      if (velocity < -0.32) {
        if (state === 'full' && !hasSelectedPoint) onChangeState('half');
        else if (state === 'full' && velocity > -0.75) onChangeState('half');
        else onChangeState('collapsed');
        return;
      }

      const distances: { key: SheetState; d: number }[] = [
        { key: 'collapsed', d: Math.abs(finalHeight - collapsedH) },
        { key: 'half', d: Math.abs(finalHeight - halfH) },
        { key: 'full', d: Math.abs(finalHeight - fullH) },
      ];
      distances.sort((a, b) => a.d - b.d);
      onChangeState(distances[0].key);
    },
    [applyLiveHeight, getSnapHeights, hasSelectedPoint, onChangeState, state]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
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
      setIsDraggingUI(true);
      applyLiveHeight(startHeight);

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignoruj brak obsługi pointer capture
      }
    },
    [applyLiveHeight, getSnapHeights]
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
      const clamped = Math.max(collapsedH - 8, Math.min(fullH + 12, meta.startHeight + dy));
      applyLiveHeight(clamped);
    },
    [applyLiveHeight, getSnapHeights]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const meta = dragMeta.current;
      if (!meta) return;
      dragMeta.current = null;

      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignoruj
      }
      snapFromDrag(meta.startY, meta.startTime, meta.startHeight, e.clientY, meta.moved);
    },
    [snapFromDrag]
  );

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const meta = dragMeta.current;
      if (!meta) return;
      dragMeta.current = null;
      snapFromDrag(meta.startY, meta.startTime, meta.startHeight, e.clientY, meta.moved);
    },
    [snapFromDrag]
  );

  // Gest szybkiego zsuwania arkusza w dół bezpośrednio z góry listy / karty punktu
  const handleContentTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (state === 'collapsed' || e.touches.length !== 1) return;
      const scrollEl = contentScrollRef.current;
      if (!scrollEl || scrollEl.scrollTop > 2) return;

      const target = e.target as HTMLElement;
      if (target.closest('.overflow-x-auto, [data-no-drag="true"], input, textarea, select')) {
        return;
      }

      const currentRect = sheetRef.current?.getBoundingClientRect();
      contentSwipeMeta.current = {
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        startTime: Date.now(),
        startHeight: currentRect ? currentRect.height : getSnapHeights().halfH,
        engaged: false,
        cancelled: false,
      };
    },
    [getSnapHeights, state]
  );

  const handleContentTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const swipe = contentSwipeMeta.current;
      if (!swipe || swipe.cancelled || e.touches.length !== 1) return;

      const touch = e.touches[0];
      const dx = touch.clientX - swipe.startX;
      const dy = touch.clientY - swipe.startY; // > 0 oznacza ruch w dół

      if (!swipe.engaged) {
        if (Math.abs(dx) > 10 && Math.abs(dx) >= Math.abs(dy)) {
          swipe.cancelled = true;
          return;
        }
        // Ruch w górę oznacza normalne przewijanie zawartości w dół
        if (dy < -4) {
          swipe.cancelled = true;
          return;
        }
        const scrollEl = contentScrollRef.current;
        if (dy > 10 && (!scrollEl || scrollEl.scrollTop <= 1)) {
          swipe.engaged = true;
          setIsDraggingUI(true);
        } else {
          return;
        }
      }

      const { collapsedH, fullH } = getSnapHeights();
      const nextHeight = Math.max(
        collapsedH - 8,
        Math.min(fullH, swipe.startHeight - dy)
      );
      applyLiveHeight(nextHeight);
    },
    [applyLiveHeight, getSnapHeights]
  );

  const handleContentTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const swipe = contentSwipeMeta.current;
      contentSwipeMeta.current = null;
      if (!swipe || !swipe.engaged) return;

      const touch = e.changedTouches[0];
      if (!touch) {
        applyLiveHeight(null);
        setIsDraggingUI(false);
        return;
      }
      snapFromDrag(swipe.startY, swipe.startTime, swipe.startHeight, touch.clientY, true);
    },
    [applyLiveHeight, snapFromDrag]
  );

  const heightClasses: Record<SheetState, string> = {
    collapsed: 'h-[74px]',
    half: hasSelectedPoint ? 'h-[min(50dvh,430px)]' : 'h-[45dvh]',
    full: 'h-[calc(100dvh-max(env(safe-area-inset-top,0px),12px)-64px-60px-env(safe-area-inset-bottom,0px))]',
  };

  return (
    <section
      ref={sheetRef}
      aria-label="Panel punktów paczkowych"
      className={`fixed left-0 right-0 z-30 bottom-[calc(60px+env(safe-area-inset-bottom,0px))] bg-white dark:bg-slate-900 rounded-t-2xl shadow-[0_-8px_28px_rgba(15,23,42,0.10)] dark:shadow-[0_-8px_28px_rgba(0,0,0,0.45)] border-t border-slate-200/85 dark:border-slate-800 flex flex-col md:hidden will-change-[height] ${
        isDraggingUI
          ? ''
          : `transition-[height] duration-200 motion-reduce:transition-none ease-[cubic-bezier(0.22,1,0.36,1)] ${heightClasses[state]}`
      }`}
    >
      {/* Uchwyt przeciągania + nagłówek arkusza */}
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
        <div className="w-10 h-1 rounded-full bg-zinc-300/90 dark:bg-slate-700 mb-2" />

        <div className="w-full px-4 flex items-center justify-between min-h-[38px]">
          <div className="flex-1 min-w-0 text-sm font-bold text-zinc-900 dark:text-slate-100 leading-tight">
            {headerContent}
          </div>
        </div>
      </div>

      {/* Zawartość arkusza — szybkie natywne przewijanie + gest zsuwania od góry */}
      <div
        ref={contentScrollRef}
        onTouchStart={handleContentTouchStart}
        onTouchMove={handleContentTouchMove}
        onTouchEnd={handleContentTouchEnd}
        onTouchCancel={handleContentTouchEnd}
        className={`flex-1 overflow-y-auto overscroll-contain touch-pan-y px-3.5 pb-5 ${
          state === 'collapsed' ? 'pointer-events-none opacity-0' : 'opacity-100 transition-opacity duration-150'
        }`}
      >
        {children}
      </div>
    </section>
  );
};
