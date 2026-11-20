import React from 'react';
import { X, Database, Info, ShieldCheck, Server } from 'lucide-react';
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
  if (!isOpen) return null;

  const carriers: CarrierId[] = ['inpost', 'dpd', 'dhl', 'gls', 'poczta'];
  const formattedDate = manifest?.updatedAt
    ? new Date(manifest.updatedAt).toLocaleString('pl-PL', {
        dateStyle: 'long',
        timeStyle: 'short',
      })
    : 'Brak danych';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150 text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">O bazie danych punktów</h2>
              <p className="text-xs text-slate-500">Transparentność źródeł i aktualizacje</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Zamknij okno"
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-4 space-y-4 text-sm leading-relaxed">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Ostatnia synchronizacja:</span>
              <span className="font-semibold text-slate-700">{formattedDate}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Łączna liczba punktów w bazie:</span>
              <span className="font-bold text-slate-900 text-sm">{manifest?.totalPoints ?? 0}</span>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Pokrycie i źródła według przewoźnika:
            </h3>
            <div className="space-y-2">
              {carriers.map((c) => {
                const conf = CARRIER_CONFIG[c];
                const count = manifest?.carrierCounts?.[c] ?? 0;
                const isOfficial = c === 'inpost' || c === 'gls';

                return (
                  <div
                    key={c}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 bg-white shadow-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: conf.brandColor }}
                      />
                      <span className="font-medium text-slate-800">{conf.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{count}</span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                          isOfficial
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {isOfficial ? 'Oficjalne API' : 'OSM / Hybrydowe'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/60 text-amber-900 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-amber-950">
              <Info className="w-4 h-4" />
              Informacja o trybie Zero-Config
            </div>
            <p>
              Bazy <strong>InPost</strong> i <strong>GLS</strong> pochodzą bezpośrednio z otwartych rejestrów operatorów. Punkty <strong>DPD</strong>, <strong>DHL</strong> oraz <strong>Poczty Polskiej</strong> są w trybie startowym zasilane z OpenStreetMap. Właściciel repozytorium może w GitHub Secrets podać własne klucze API przewoźników, aby włączyć pełne rejestry komercyjne.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 space-y-1">
            <p className="flex items-center gap-1">
              <Server className="w-3.5 h-3.5 text-slate-400" />
              Hosting: 100% GitHub Pages (Static-First, bezpłatny).
            </p>
            <p>
              Kafelki podkładowe: © <a href="https://openfreemap.org" target="_blank" rel="noreferrer" className="underline hover:text-slate-700">OpenFreeMap</a>, dane mapowe: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline hover:text-slate-700">Współtwórcy OpenStreetMap</a>.
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full mt-2 py-3 bg-slate-900 text-white rounded-xl font-medium hover:bg-slate-800 transition-colors"
        >
          Rozumiem, zamknij
        </button>
      </div>
    </div>
  );
};
