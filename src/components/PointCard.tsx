import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Heart,
  Copy,
  Check,
  Share2,
  X,
  Navigation,
  Maximize2,
  Package,
} from 'lucide-react';
import { ParcelPoint, CARRIER_CONFIG } from '../types/parcel';
import {
  formatPointAddress,
  copyToClipboard,
  toggleFavoritePoint,
  getGoogleMapsNavigationUrl,
} from '../services/clipboard';
import { formatDistance } from '../services/geolocation';
import { CarrierBadge } from './CarrierBadge';

interface PointCardProps {
  point: ParcelPoint;
  stackedPoints?: ParcelPoint[];
  distanceKm?: number;
  onSelectPoint?: (point: ParcelPoint) => void;
  onClose?: () => void;
  onNotify: (msg: string) => void;
  isFavorite: boolean;
  onFavoriteChange: () => void;
  isMobileModal?: boolean;
}

export const PointCard: React.FC<PointCardProps> = React.memo(({
  point: initialPoint,
  stackedPoints = [],
  distanceKm,
  onSelectPoint,
  onClose,
  onNotify,
  isFavorite,
  onFavoriteChange,
  isMobileModal = false,
}) => {
  const [activePoint, setActivePoint] = useState<ParcelPoint>(initialPoint);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);

  useEffect(() => {
    setActivePoint(initialPoint);
    setImageError(false);
    setImageLoaded(false);
    setCopiedCode(false);
    setCopiedAddress(false);
  }, [initialPoint]);

  // Oficjalne zdjęcie przewoźnika (InPost automaty + PaczkoPunkty),
  // a dla pozostałych przewoźników bez API zdjęciowego czysta karta bez zaślepki
  const pointPhotoUrl = useMemo(() => {
    if (activePoint.imageUrl) return activePoint.imageUrl;
    if (activePoint.carrier === 'inpost' && activePoint.code) {
      return `https://static.easypack24.net/points/pl/images/${encodeURIComponent(activePoint.code.trim())}.jpg`;
    }
    return null;
  }, [activePoint]);

  const carrier = CARRIER_CONFIG[activePoint.carrier];
  const allPointsAtLocation = stackedPoints.length > 0 ? stackedPoints : [activePoint];
  const hasMultipleCarriers = allPointsAtLocation.length > 1;
  const formattedAddress = formatPointAddress(activePoint);

  const kindLabel =
    activePoint.kind === 'automat'
      ? 'Automat'
      : activePoint.kind === 'placowka_pocztowa'
      ? 'Placówka'
      : 'Punkt';

  const hoursText = activePoint.is247
    ? '24/7'
    : activePoint.openingHours || 'Godziny standardowe';

  const distanceText = useMemo(() => {
    if (distanceKm === undefined) return null;
    if (distanceKm <= 5) {
      const mins = Math.max(1, Math.round((distanceKm / 4.5) * 60));
      return `${formatDistance(distanceKm)} · ${mins} min`;
    }
    return formatDistance(distanceKm);
  }, [distanceKm]);

  const handleCopyCode = () => {
    const textToCopy = activePoint.code || formattedAddress;
    if (copyToClipboard(textToCopy)) {
      setCopiedCode(true);
      onNotify(`Skopiowano kod ${carrier.shortName}: ${textToCopy}`);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopyAddress = () => {
    if (copyToClipboard(formattedAddress)) {
      setCopiedAddress(true);
      onNotify('Skopiowano adres punktu');
      setTimeout(() => setCopiedAddress(false), 2000);
    }
  };

  const handleToggleFav = () => {
    toggleFavoritePoint(activePoint.id);
    onFavoriteChange();
    onNotify(isFavorite ? 'Usunięto z ulubionych' : 'Dodano do ulubionych');
  };

  const handleShare = async () => {
    const shareText = `${activePoint.name} (${activePoint.code}) – ${formattedAddress}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: activePoint.name,
          text: shareText,
          url: window.location.href,
        });
        return;
      } catch {
        // Fallback do schowka
      }
    }
    if (copyToClipboard(`${shareText}\n${window.location.href}`)) {
      onNotify('Skopiowano link do punktu');
    }
  };

  return (
    <div
      className={
        isMobileModal
          ? 'flex flex-col gap-2.5 text-slate-900 dark:text-slate-100 pb-2'
          : 'bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-xs border border-slate-200/85 dark:border-slate-800 flex flex-col gap-3.5 text-slate-900 dark:text-slate-100'
      }
    >
      {/* 1. Górny pasek akcji (Desktop) */}
      {!isMobileModal && (
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="press-control inline-flex items-center gap-1.5 h-8 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 px-2 -ml-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Powrót do listy</span>
            </button>
          ) : (
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Szczegóły</span>
          )}

          <div className="flex items-center gap-1 ml-auto">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Udostępnij punkt"
              title="Udostępnij punkt"
              className="press-control w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 flex items-center justify-center cursor-pointer"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleToggleFav}
              aria-label={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
              title={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
              className={`press-control w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                isFavorite
                  ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
              }`}
            >
              <Heart
                className={`w-4 h-4 transition-transform duration-150 ${
                  isFavorite ? 'fill-rose-500 text-rose-500 scale-110' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      )}

      {/* 2. Przełącznik sieci w punkcie wspólnym */}
      {hasMultipleCarriers && (
        <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/80 p-2.5 space-y-2">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Przewoźnicy w tym miejscu ({allPointsAtLocation.length})
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x-row">
            {allPointsAtLocation.map((p) => {
              const isPActive = p.id === activePoint.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActivePoint(p);
                    if (onSelectPoint) onSelectPoint(p);
                  }}
                  className={`press-control flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer shrink-0 ${
                    isPActive
                      ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-500/40'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <CarrierBadge carrier={p.carrier} size="sm" />
                  <span>{CARRIER_CONFIG[p.carrier].shortName}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3-7. Treść aktywnego punktu z lekkim wejściem GPU przy zmianie punktu lub sieci */}
      <div
        key={activePoint.id}
        className={`point-reveal flex flex-col ${isMobileModal ? 'gap-2.5' : 'gap-3.5'}`}
      >
        {/* 3. Sekcja główna */}
        <div className="flex items-start gap-3">
          <CarrierBadge carrier={activePoint.carrier} size="xl" />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 leading-snug break-words">
                {activePoint.name}
              </h3>

              {isMobileModal && (
                <button
                  type="button"
                  onClick={handleToggleFav}
                  aria-label={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
                  className={`press-control touch-target w-9 h-9 -mr-1 -mt-1 rounded-lg flex items-center justify-center cursor-pointer shrink-0 ${
                    isFavorite
                      ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-rose-600 dark:hover:text-rose-400'
                  }`}
                >
                  <Heart
                    className={`w-4.5 h-4.5 transition-transform duration-150 ${
                      isFavorite ? 'fill-rose-500 text-rose-500 scale-110' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-snug flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="font-semibold text-slate-800 dark:text-slate-200">{carrier.shortName}</span>
              {activePoint.code && (
                <>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">{activePoint.code}</span>
                </>
              )}
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
              <span className={activePoint.is247 ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-slate-700 dark:text-slate-300 font-medium'}>
                {hoursText}
              </span>
              {distanceText && (
                <>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="text-blue-700 dark:text-blue-400 font-semibold tabular-nums">{distanceText}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* 4. Wiersz adresu */}
        <div className="flex items-center justify-between gap-3 py-2 border-y border-slate-100 dark:border-slate-800">
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 leading-snug break-words min-w-0">
            {formattedAddress}
          </span>
          <button
            type="button"
            onClick={handleCopyAddress}
            aria-label="Kopiuj adres punktu"
            className={`press-control shrink-0 h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
              copiedAddress
                ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                : 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15'
            }`}
          >
            {copiedAddress ? (
              <span key="addr-copied" className="inline-flex items-center gap-1 copy-check-pop">
                <Check className="w-3.5 h-3.5 stroke-[2.25]" aria-hidden="true" />
                <span>Skopiowano</span>
              </span>
            ) : (
              'Kopiuj adres'
            )}
          </button>
        </div>

        {/* 5. Główne akcje o identycznej wysokości h-11, zaokrągleniu i wielkości napisu */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyCode}
            aria-label="Kopiuj kod punktu"
            className={`press-control flex-1 h-11 px-3 rounded-xl font-semibold text-[13px] whitespace-nowrap flex items-center justify-center gap-2 cursor-pointer ${
              copiedCode
                ? 'bg-emerald-600 text-white'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
            }`}
          >
            {copiedCode ? (
              <span key="code-copied" className="inline-flex items-center gap-2 copy-check-pop">
                <Check className="w-4 h-4 stroke-[2.25]" aria-hidden="true" />
                <span>Skopiowano</span>
              </span>
            ) : (
              <span key="code-idle" className="inline-flex items-center gap-2">
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Kopiuj kod punktu</span>
              </span>
            )}
          </button>

          <a
            href={getGoogleMapsNavigationUrl(activePoint)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Wyznacz trasę w Mapach Google"
            title="Wyznacz trasę do punktu"
            className="press-control h-11 px-4 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-slate-50/75 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-[13px] whitespace-nowrap flex items-center justify-center gap-1.5 shrink-0"
          >
            <Navigation className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>Prowadź</span>
          </a>
        </div>

        {/* 6. Oficjalne zdjęcie punktu (tylko gdy dostępne) + wskazówka */}
        {pointPhotoUrl && !imageError && (
          <div className="space-y-1.5">
            <div
              onClick={() => setPhotoModalOpen(true)}
              className={`press-card relative w-full ${
                isMobileModal ? 'h-28' : 'h-40'
              } rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/80 flex items-center justify-center cursor-pointer`}
            >
              <img
                src={pointPhotoUrl}
                alt={`Zdjęcie punktu ${activePoint.name}`}
                loading="lazy"
                onLoad={() => setImageLoaded(true)}
                onError={() => setImageError(true)}
                className={`w-full h-full object-cover transition-opacity duration-300 ${
                  imageLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {!imageLoaded && (
                <div className="absolute inset-0 bg-slate-50/90 dark:bg-slate-800/90 flex items-center justify-center">
                  <Package className="w-6 h-6 text-slate-300/80 dark:text-slate-600 stroke-[1.5]" aria-hidden="true" />
                </div>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhotoModalOpen(true);
                }}
                aria-label="Powiększ zdjęcie automatu"
                className="press-control touch-target absolute top-2 right-2 w-9 h-9 bg-slate-900/45 hover:bg-slate-900/65 text-white rounded-lg cursor-pointer flex items-center justify-center"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            {activePoint.locationHint && (
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                {activePoint.locationHint}
              </p>
            )}
          </div>
        )}

        {(!pointPhotoUrl || imageError) && activePoint.locationHint && (
          <p className="text-xs text-slate-700 dark:text-amber-200 bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/25 rounded-xl px-3 py-2 leading-snug">
            {activePoint.locationHint}
          </p>
        )}

        {/* 7. Etykiety cech punktu o jednolitej wysokości h-7 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="h-7 px-2.5 rounded-lg bg-slate-100/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 inline-flex items-center">
              {kindLabel}
            </span>
            <span className="h-7 px-2.5 rounded-lg bg-slate-100/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 inline-flex items-center">
              {activePoint.labelFree
                ? 'Bez etykiety'
                : activePoint.canSend
                ? 'Nadanie'
                : 'Odbiór'}
            </span>
            <span className="h-7 px-2.5 rounded-lg bg-slate-100/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 inline-flex items-center">
              {activePoint.cardPayment ? 'Karta / BLIK' : 'W aplikacji'}
            </span>
          </div>

          {isMobileModal && (
            <button
              type="button"
              onClick={handleShare}
              aria-label="Udostępnij punkt"
              className="press-control h-7 px-2 rounded-lg text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
            >
              Udostępnij
            </button>
          )}
        </div>
      </div>

      {/* Modal pełnoekranowego podglądu zdjęcia */}
      {photoModalOpen && pointPhotoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Powiększone zdjęcie punktu ${activePoint.name}`}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-4"
          onClick={() => setPhotoModalOpen(false)}
        >
          <div
            className="point-reveal relative max-w-2xl w-full max-h-[85dvh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPhotoModalOpen(false)}
              aria-label="Zamknij podgląd zdjęcia"
              className="press-control touch-target self-end mb-2 h-9 text-white hover:text-slate-200 px-3 cursor-pointer flex items-center gap-1.5 font-semibold text-xs bg-white/15 rounded-lg hover:bg-white/25"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Zamknij</span>
            </button>
            <img
              src={pointPhotoUrl}
              alt={activePoint.name}
              className="max-h-[72dvh] w-auto max-w-full rounded-xl shadow-2xl object-contain border border-white/20"
            />
            <div className="mt-3 text-center text-white">
              <p className="font-semibold text-sm">{activePoint.name}</p>
              <p className="text-xs text-slate-300 mt-0.5">{formattedAddress}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

PointCard.displayName = 'PointCard';
