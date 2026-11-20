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
  formatFullPointInfo,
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
      onNotify(`Skopiowano kod punktu: ${textToCopy}`);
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

  const handleCopyFull = () => {
    const full = formatFullPointInfo(activePoint);
    if (copyToClipboard(full)) {
      setCopiedType('full');
      onNotify('Skopiowano pełne dane punktu do schowka');
      setTimeout(() => setCopiedType(null), 2000);
    }
  };

  const handleToggleFav = () => {
    toggleFavoritePoint(activePoint.id);
    onFavoriteChange();
    onNotify(isFavorite ? 'Usunięto z ulubionych' : 'Dodano do ulubionych');
  };

  return (
    <div className="bg-white rounded-2xl p-5 shadow-lg border border-zinc-200/90 flex flex-col gap-4 text-zinc-900 animate-in fade-in duration-200">
      {/* Nagłówek karty z oficjalnym oznaczeniem przewoźnika */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`px-3 py-1 rounded-lg text-xs font-bold shadow-2xs border ${carrier.badgeBg} ${carrier.badgeBorder}`}
          >
            {carrier.name}
          </span>
          <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-medium bg-zinc-100 text-zinc-700">
            {activePoint.kind === 'automat'
              ? 'Automat paczkowy'
              : activePoint.kind === 'placowka_pocztowa'
              ? 'Placówka pocztowa'
              : 'Punkt partnerski / sklep'}
          </span>
          {activePoint.is247 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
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
            className="p-2 text-zinc-400 hover:text-rose-500 rounded-lg hover:bg-zinc-100 transition-colors touch-target flex items-center justify-center"
          >
            <Heart
              className={`w-5 h-5 transition-colors ${
                isFavorite ? 'fill-rose-500 text-rose-500' : ''
              }`}
            />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij kartę"
              className="p-2 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100 transition-colors touch-target flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Przełącznik dla punktów współlokalizowanych (np. Żabka / Orlen z wieloma kurierami) */}
      {hasMultipleCarriers && (
        <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 mb-2">
            <Layers className="w-4 h-4 text-zinc-500" />
            <span>W tym samym lokalu jest {allPointsAtLocation.length} przewoźników:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {allPointsAtLocation.map((p) => {
              const c = CARRIER_CONFIG[p.carrier];
              const isCurrent = p.id === activePoint.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setActivePoint(p);
                    if (onSelectPoint) onSelectPoint(p);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                    isCurrent
                      ? 'bg-zinc-900 text-white border-zinc-950 shadow-xs ring-1 ring-zinc-800'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300'
                  }`}
                >
                  <span className="font-bold">{c.shortName}:</span> {p.code}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tytuł, kod i adres */}
      <div>
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <h3 className="text-xl font-bold text-zinc-900 tracking-tight">
            {activePoint.name}
          </h3>
          <span className="font-mono text-sm px-2.5 py-1 bg-zinc-100 rounded-lg text-zinc-900 font-black border border-zinc-200">
            {activePoint.code}
          </span>
        </div>

        <p className="mt-2 flex items-start gap-2 text-zinc-700 text-sm">
          <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span className="font-medium break-words">{formatPointAddress(activePoint)}</span>
        </p>

        {activePoint.locationHint && (
          <p className="mt-1 text-xs text-zinc-500 italic pl-6 break-words">
            Wskazówka: {activePoint.locationHint}
          </p>
        )}
      </div>

      {/* Godziny otwarcia i obsługa */}
      <div className="bg-zinc-50 p-3.5 rounded-xl border border-zinc-200/80 space-y-2 text-xs">
        <div className="flex items-start gap-2 text-zinc-700">
          <Clock className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-zinc-900">Godziny otwarcia:</span>
            <div className="whitespace-pre-line text-zinc-600 mt-0.5">
              {activePoint.openingHours}
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-zinc-200/60 flex flex-wrap gap-2 text-[11px]">
          {activePoint.canSend && (
            <span className="inline-flex items-center gap-1 text-emerald-800 font-medium bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
              <Send className="w-3 h-3" /> Nadanie paczki
            </span>
          )}
          {activePoint.cardPayment && (
            <span className="inline-flex items-center gap-1 text-blue-800 font-medium bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200/60">
              <CreditCard className="w-3 h-3" /> Płatność kartą / BLIK
            </span>
          )}
          {activePoint.labelFree && (
            <span className="inline-flex items-center gap-1 text-purple-800 font-medium bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200/60">
              <QrCode className="w-3 h-3" /> Bez etykiety (kod / QR)
            </span>
          )}
        </div>
      </div>

      {/* Przyciski kopiowania i nawigacji */}
      <div className="space-y-2 pt-1">
        {/* Główny przycisk kopiowania kodu punktu */}
        <button
          type="button"
          onClick={handleCopyCode}
          className="w-full h-12 bg-zinc-900 hover:bg-zinc-800 text-white font-bold rounded-xl flex items-center justify-center gap-2.5 shadow-sm transition-all active:scale-[0.98] border border-zinc-950 touch-target"
        >
          {copiedType === 'code' ? (
            <>
              <Check className="w-5 h-5 text-emerald-400" />
              <span>Skopiowano kod do schowka!</span>
            </>
          ) : (
            <>
              <Copy className="w-5 h-5 text-zinc-400" />
              <span>Kopiuj kod punktu:</span>
              <span className="font-mono bg-zinc-800 text-amber-400 px-2 py-0.5 rounded-md border border-zinc-700">
                {activePoint.code || 'Brak kodu'}
              </span>
            </>
          )}
        </button>

        {/* Dodatkowe opcje kopiowania */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopyAddress}
            className="h-11 px-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-medium rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors border border-zinc-200/80 touch-target"
          >
            {copiedType === 'address' ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <Copy className="w-4 h-4 text-zinc-500" />
            )}
            <span>Kopiuj adres</span>
          </button>

          <button
            type="button"
            onClick={handleCopyFull}
            className="h-11 px-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-medium rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors border border-zinc-200/80 touch-target"
          >
            {copiedType === 'full' ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <Copy className="w-4 h-4 text-zinc-500" />
            )}
            <span>Kopiuj pełne dane</span>
          </button>
        </div>

        {/* Nawigacja w Google Maps */}
        <a
          href={getGoogleMapsNavigationUrl(activePoint)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full h-11 bg-white hover:bg-zinc-50 text-zinc-800 font-medium rounded-xl text-xs flex items-center justify-center gap-2 border border-zinc-200/80 transition-colors touch-target shadow-2xs"
        >
          <Navigation className="w-4 h-4 text-blue-600" />
          <span>Prowadź tutaj w Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
        </a>
      </div>
    </div>
  );
};
