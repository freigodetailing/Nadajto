import React from 'react';
import { X, Database, ShieldCheck } from 'lucide-react';
import { MetaManifest, CARRIER_CONFIG, CarrierId } from '../types/parcel';
import { CarrierBadge } from './CarrierBadge';

interface DatabaseInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  manifest: MetaManifest | null;
}

export const DatabaseInfoModal: React.FC<DatabaseInfoModalProps> = ({
  isOpen,
  onClose,
  manifest,
}) => {
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const carriers: CarrierId[] = ['inpost', 'dhl', 'orlen', 'dpd', 'gls', 'poczta'];
  const formattedDate = manifest?.updatedAt
    ? new Date(manifest.updatedAt).toLocaleString('pl-PL', {
        dateStyle: 'long',
        timeStyle: 'short',
      })
    : 'Brak danych';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="db-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-zinc-950/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full max-h-[88dvh] overflow-y-auto overscroll-contain p-5 sm:p-6 shadow-2xl border border-slate-200/90 text-zinc-900 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pasek uchwytu na mobile */}
        <div className="sm:hidden w-10 h-1 rounded-full bg-zinc-300 mx-auto mb-3" />

        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
              <Database className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="db-modal-title" className="text-base font-extrabold text-zinc-950">
                Baza punktów paczkowych
              </h2>
              <p className="text-xs text-zinc-500">
                6 sieci przewoźników na terytorium Polski
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno informacji"
            className="touch-target w-11 h-11 text-zinc-500 hover:text-zinc-800 rounded-xl hover:bg-slate-100 transition-colors flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="py-4 space-y-4 text-sm leading-relaxed">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-500 gap-2">
              <span>Ostatnia aktualizacja:</span>
              <span className="font-bold text-zinc-800 text-right">{formattedDate}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Liczba punktów w Polsce:</span>
              <span className="font-black text-blue-600 text-sm tabular-nums">
                {(manifest?.totalPoints ?? 0).toLocaleString('pl-PL')}
              </span>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-zinc-900 mb-2.5 flex items-center gap-1.5 text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Pokrycie i źródła danych:
            </h3>
            <div className="space-y-2">
              {carriers.map((c) => {
                const conf = CARRIER_CONFIG[c];
                const count = manifest?.carrierCounts?.[c] ?? 0;
                const source = manifest?.sources?.[c] || 'official_api';
                const isOfficial = source === 'official_api';

                return (
                  <div
                    key={c}
                    className="flex items-center justify-between p-2.5 rounded-2xl border border-slate-200/80 bg-white shadow-2xs gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CarrierBadge carrier={c} size="sm" className="w-8 h-8 rounded-xl shrink-0" />
                      <span className="font-bold text-xs text-zinc-800 truncate">{conf.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-extrabold text-xs text-zinc-900 tabular-nums">
                        {count.toLocaleString('pl-PL')}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-lg font-bold ${
                          isOfficial
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-zinc-700 border border-slate-200'
                        }`}
                      >
                        {isOfficial ? 'Oficjalne API' : 'Otwarte dane'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
