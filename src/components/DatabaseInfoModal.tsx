import React from 'react';
import { X, Database, ShieldCheck } from 'lucide-react';
import { MetaManifest, CARRIER_CONFIG, CarrierId } from '../types/parcel';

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

  const carriers: CarrierId[] = ['inpost', 'dpd', 'dhl', 'gls', 'poczta', 'orlen'];
  const formattedDate = manifest?.updatedAt
    ? new Date(manifest.updatedAt).toLocaleString('pl-PL', {
        dateStyle: 'long',
        timeStyle: 'short',
      })
    : 'Brak danych';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl border border-zinc-200/90 animate-in zoom-in-95 duration-150 text-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-800">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">Baza punktów paczkowych</h2>
              <p className="text-xs text-zinc-500">Transparentność źródeł i aktualizacje</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Zamknij okno"
            className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-4 space-y-4 text-sm leading-relaxed">
          <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-200/80">
            <div className="flex items-center justify-between text-xs text-zinc-500 mb-1">
              <span>Ostatnia synchronizacja:</span>
              <span className="font-semibold text-zinc-800">{formattedDate}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Łączna liczba punktów w bazie:</span>
              <span className="font-black text-zinc-900 text-sm">{manifest?.totalPoints ?? 0}</span>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-zinc-900 mb-2 flex items-center gap-1.5 text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Pokrycie i źródła według przewoźnika:
            </h3>
            <div className="space-y-1.5">
              {carriers.map((c) => {
                const conf = CARRIER_CONFIG[c];
                const count = manifest?.carrierCounts?.[c] ?? 0;
                const source = manifest?.sources?.[c] || 'official_api';
                const isOfficial = source === 'official_api';

                return (
                  <div
                    key={c}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-zinc-200/70 bg-white shadow-2xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: conf.brandColor }}
                      />
                      <span className="font-semibold text-xs text-zinc-800">{conf.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-zinc-900">{count}</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                          isOfficial
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-zinc-100 text-zinc-700 border border-zinc-200'
                        }`}
                      >
                        {isOfficial ? 'Oficjalne API' : 'OSM / Otwarte'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 bg-zinc-50 rounded-xl border border-zinc-200/70 text-xs text-zinc-600 space-y-1">
            <p className="font-semibold text-zinc-800">Architektura Static-First (GitHub Pages):</p>
            <p>
              Aplikacja działa w 100% bezpłatnie i bezserwerowo. Dane pobierane są z lokalnych,
              zoptymalizowanych kafelków przestrzennych, co zapewnia natychmiastowe ładowanie i zero
              zewnętrznych kosztów API.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
