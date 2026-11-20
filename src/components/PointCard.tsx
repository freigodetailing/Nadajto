import React, { useState } from 'react';
import {
  Copy,
  MapPin,
  Clock,
  Navigation,
  Heart,
  Check,
  Send,
  CreditCard,
  QrCode,
  Layers,
  X,
  ExternalLink,
} from 'lucide-react';
import { ParcelPoint, CARRIER_CONFIG } from '../types/parcel';
import {
  formatPointAddress,
  copyToClipboard,
  getGoogleMapsNavigationUrl,
  toggleFavoritePoint,
} from '../services/clipboard';

interface PointCardProps {
  point: ParcelPoint;
  stackedPoints?: ParcelPoint[]; // Punkty współlokalizowane w tym samym lokalu
  onSelectPoint?: (point: ParcelPoint) => void;
  onClose?: () => void;
  onNotify: (msg: string) => void;
  isFavorite: boolean;
  onFavoriteChange: () => void;
}

export const PointCard: React.FC<PointCardProps> = ({
  point: initialPoint,
  stackedPoints = [],
  onSelectPoint,
  onClose,
  onNotify,
  isFavorite,
  onFavoriteChange,
}) => {
  const [activePoint, setActivePoint] = useState<ParcelPoint>(initialPoint);
  const [copiedType, setCopiedType] = useState<'code' | 'address' | 'full' | null>(null);

  React.useEffect(() => {
    setActivePoint(initialPoint);
  }, [initialPoint]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const carrier = CARRIER_CONFIG[activePoint.carrier];
  const allPointsAtLocation = stackedPoints.length > 0 ? stackedPoints : [activePoint];
  const hasMultipleCarriers = allPointsAtLocation.length > 1;

  const handleCopyCode = () => {
    const textToCopy = activePoint.code || formatPointAddress(activePoint);
    if (copyToClipboard(textToCopy)) {
      setCopiedType('code');
      onNotify(`Skopiowano kod ${carrier.shortName}: ${textToCopy}`);
      setTimeout(() => setCopiedType(null), 2000);
    }
  };

  const handleCopyAddress = () => {
    const address = formatPointAddress(activePoint);
    if (copyToClipboard(address)) {
      setCopiedType('address');
      onNotify(`Skopiowano adres: ${address}`);
      setTimeout(() => setCopiedType(null), 2000);
    }
  };

  const handleToggleFav = () => {
    toggleFavoritePoint(activePoint.id);
    onFavoriteChange();
    onNotify(isFavorite ? 'Usunięto z ulubionych' : 'Dodano do ulubionych');
  };

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-lg border border-zinc-200/90 flex flex-col gap-4 text-zinc-900 animate-in fade-in duration-150">
      {/* Pasek nagłówka */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className="w-3.5 h-3.5 rounded-full shrink-0 shadow-2xs"
            style={{ backgroundColor: carrier.brandColor }}
          />
          <span className="font-bold text-sm text-zinc-900">
            {carrier.name}
          </span>
          {activePoint.is247 && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              24/7
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleToggleFav}
            aria-label={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij kartę"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Nazwa i adres punktu */}
      <div>
        <h3 className="font-bold text-base text-zinc-900 leading-snug">
          {activePoint.name}
        </h3>
        <p className="text-xs text-zinc-500 flex items-center gap-1.5 mt-1">
          <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <span>{formatPointAddress(activePoint)}</span>
        </p>
        {activePoint.locationHint && (
          <p className="text-[11px] text-zinc-500 bg-zinc-50 rounded-lg p-2 mt-2 border border-zinc-200/60">
            💡 {activePoint.locationHint}
          </p>
        )}
      </div>

      {/* KLUCZOWY ELEMENT: Duże, wyraziste pole szybkiego kopiowania kodu punktu */}
      <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
            Kod do formularza nadania:
          </span>
          <span className="font-mono text-lg font-black text-zinc-950 tracking-wider">
            {activePoint.code || 'Brak kodu'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyCode}
            aria-label="Kopiuj kod punktu"
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-2xs touch-target cursor-pointer ${
              copiedType === 'code'
                ? 'bg-emerald-600 text-white shadow-emerald-500/20'
                : 'bg-zinc-900 hover:bg-zinc-800 text-white'
            }`}
          >
            {copiedType === 'code' ? (
              <>
                <Check className="w-4 h-4 text-white" />
                <span>Skopiowano kod!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-zinc-300" />
                <span>Kopiuj kod punktu</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyAddress}
            aria-label="Kopiuj adres"
            title="Kopiuj pełny adres punktu"
            className="p-2 rounded-xl text-zinc-700 bg-white hover:bg-zinc-100 border border-zinc-200 transition-colors cursor-pointer"
          >
            {copiedType === 'address' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-zinc-500" />}
          </button>
        </div>
      </div>

      {/* Wieloprzewoźnikowy stos (Multi-carrier stack) gdy pod adresem jest kilku operatorów */}
      {hasMultipleCarriers && (
        <div className="p-2.5 bg-blue-50/60 rounded-xl border border-blue-200/70 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
            <Layers className="w-3.5 h-3.5 text-blue-600" />
            <span>W tym samym lokalu ({allPointsAtLocation.length} przewoźników):</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {allPointsAtLocation.map((p) => {
              const c = CARRIER_CONFIG[p.carrier];
              const isCurrent = p.id === activePoint.id;

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActivePoint(p);
                    if (onSelectPoint) onSelectPoint(p);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-white border-blue-400 text-blue-950 shadow-2xs font-bold ring-1 ring-blue-300'
                      : 'bg-white/80 border-blue-200/60 text-blue-800 hover:bg-white'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: c.brandColor }}
                  />
                  <span>{c.shortName}:</span>
                  <span className="font-mono">{p.code}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Cechy i usługi */}
      <div className="grid grid-cols-2 gap-2 text-xs text-zinc-600">
        <div className="flex items-center gap-2 p-2 rounded-lg bg-zinc-50 border border-zinc-100">
          <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <span className="truncate">{activePoint.openingHours || 'Całodobowo 24/7'}</span>
        </div>

        <div className="flex items-center gap-2 p-2 rounded-lg bg-zinc-50 border border-zinc-100">
          <CreditCard className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <span>{activePoint.cardPayment ? 'Płatność kartą / BLIK' : 'Płatność online'}</span>
        </div>

        <div className="flex items-center gap-2 p-2 rounded-lg bg-zinc-50 border border-zinc-100">
          <Send className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <span>{activePoint.canSend ? 'Obsługa nadań i zwrotów' : 'Tylko odbiór'}</span>
        </div>

        <div className="flex items-center gap-2 p-2 rounded-lg bg-zinc-50 border border-zinc-100">
          <QrCode className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <span>{activePoint.labelFree ? 'Nadanie bez etykiety (kod)' : 'Wymagana etykieta'}</span>
        </div>
      </div>

      {/* Nawigacja w Google Maps */}
      <a
        href={getGoogleMapsNavigationUrl(activePoint)}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200/80 transition-colors cursor-pointer"
      >
        <Navigation className="w-3.5 h-3.5 text-zinc-600" />
        <span>Trasa w Google Maps</span>
        <ExternalLink className="w-3 h-3 text-zinc-400" />
      </a>
    </div>
  );
};
