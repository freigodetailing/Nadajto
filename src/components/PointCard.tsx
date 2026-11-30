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
import { formatDistance, formatWalkingTime } from '../services/geolocation';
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

  // Pobranie oficjalnego zdjęcia z oficjalnego CDN przewoźnika (InPost automaty + PaczkoPunkty),
  // a dla pozostałych przewoźników bez API zdjęciowego wyświetlenie punktu czysto bez zaślepki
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
      ? 'Automat paczkowy'
      : activePoint.kind === 'placowka_pocztowa'
      ? 'Placówka pocztowa'
      : 'Punkt partnerski';

  const hoursText = activePoint.is247
    ? 'Czynny 24/7'
    : activePoint.openingHours || 'Godziny standardowe';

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
      onNotify('Skopiowano adres punktu do schowka');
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
          title: `PaczkoMapa: ${activePoint.name}`,
          text: shareText,
          url: window.location.href,
        });
        return;
      } catch {
        // Anulowano lub niedostępne — fallback do schowka
      }
    }
    if (copyToClipboard(`${shareText}\n${window.location.href}`)) {
      onNotify('Skopiowano dane punktu do schowka');
    }
  };

  return (
    <div
      className={
        isMobileModal
          ? 'flex flex-col gap-2.5 text-zinc-900 pb-2'
          : 'bg-white rounded-3xl p-5 shadow-sm border border-slate-200/90 flex flex-col gap-4 text-zinc-900'
      }
    >
      {/* 1. Górny pasek powrotu (tylko Desktop) */}
      {!isMobileModal && (
        <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-950 px-2 py-1.5 -ml-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer min-h-[38px]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Powrót do listy</span>
            </button>
          ) : (
            <span className="text-xs font-semibold text-zinc-500">Szczegóły punktu</span>
          )}

          <div className="flex items-center gap-1 ml-auto">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Udostępnij punkt"
              title="Udostępnij punkt"
              className="touch-target w-9 h-9 rounded-full hover:bg-slate-100 text-zinc-500 hover:text-zinc-900 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleToggleFav}
              aria-label={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
              title={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
              className={`touch-target w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isFavorite
                  ? 'bg-rose-50 text-rose-600'
                  : 'hover:bg-slate-100 text-zinc-500 hover:text-rose-600'
              }`}
            >
              <Heart
                className={`w-4.5 h-4.5 transition-transform active:scale-125 ${
                  isFavorite ? 'fill-rose-500 text-rose-500' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      )}

      {/* 2. Przełącznik wielu przewoźników w punkcie zbiorczym */}
      {hasMultipleCarriers && (
        <div className="rounded-2xl bg-slate-50/75 border border-slate-200/60 p-2.5 space-y-2">
          <div className="text-[11px] font-semibold text-slate-600 px-0.5">
            Wspólny punkt ({allPointsAtLocation.length} sieci kurierskich)
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x-row pb-0.5">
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
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 min-h-[38px] ${
                    isPActive
                      ? 'bg-blue-50 text-blue-800 border-blue-300 shadow-2xs'
                      : 'bg-white/90 text-slate-700 border-slate-200/75 hover:bg-white'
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

      {/* 3. Czysta sekcja Hero: logo przewoźnika, nazwa i pojedyncza czytelna linia informacji */}
      <div className="flex items-start gap-3">
        <CarrierBadge carrier={activePoint.carrier} size="xl" />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-extrabold text-[16.5px] sm:text-[17.5px] text-zinc-950 leading-snug break-words">
              {activePoint.name}
            </h3>

            {isMobileModal && (
              <button
                type="button"
                onClick={handleToggleFav}
                aria-label={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
                className={`touch-target w-11 h-11 -mr-1.5 -mt-1.5 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isFavorite
                    ? 'bg-rose-50 text-rose-600'
                    : 'text-zinc-500 hover:bg-slate-100 hover:text-rose-600'
                }`}
              >
                <Heart
                  className={`w-5 h-5 transition-transform active:scale-125 ${
                    isFavorite ? 'fill-rose-500 text-rose-500' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          <p className="text-[12.5px] text-zinc-600 mt-1 leading-snug flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="font-semibold text-zinc-800">{carrier.shortName}</span>
            <span className="text-zinc-300" aria-hidden="true">·</span>
            <span className={activePoint.is247 ? 'text-emerald-700 font-semibold' : 'text-zinc-700 font-medium'}>
              {hoursText}
            </span>
            {distanceKm !== undefined && (
              <>
                <span className="text-zinc-300" aria-hidden="true">·</span>
                <span className="text-blue-700 font-semibold tabular-nums">
                  {formatDistance(distanceKm)} ({formatWalkingTime(distanceKm)})
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* 4. Przejrzysty wiersz adresu */}
      <div className="flex items-center justify-between gap-3 py-1.5 border-y border-slate-100">
        <span className="text-[13.5px] font-medium text-zinc-700 leading-snug break-words min-w-0">
          {formattedAddress}
        </span>
        <button
          type="button"
          onClick={handleCopyAddress}
          aria-label="Kopiuj adres punktu"
          className={`shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            copiedAddress
              ? 'bg-emerald-50 text-emerald-700'
              : 'text-blue-600 hover:bg-blue-50 active:bg-blue-100'
          }`}
        >
          {copiedAddress ? 'Skopiowano' : 'Kopiuj adres'}
        </button>
      </div>

      {/* 5. Główne akcje pod kciukiem */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleCopyCode}
          aria-label="Kopiuj kod punktu"
          className={`flex-1 touch-target min-h-[48px] flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-bold text-sm shadow-sm transition-all cursor-pointer active:scale-[0.99] ${
            copiedCode
              ? 'bg-emerald-600 text-white'
              : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-blue-600/20'
          }`}
        >
          {copiedCode ? (
            <>
              <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>Skopiowano kod!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" aria-hidden="true" />
              <span>Kopiuj kod punktu{activePoint.code ? `: ${activePoint.code}` : ''}</span>
            </>
          )}
        </button>

        <a
          href={getGoogleMapsNavigationUrl(activePoint)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Wyznacz trasę w Mapach Google"
          title="Wyznacz trasę do punktu"
          className="touch-target min-h-[48px] px-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-100 text-zinc-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0"
        >
          <Navigation className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
          <span>Prowadź</span>
        </a>
      </div>

      {/* 6. Zdjęcie automatu bez nakładanych etykiet tekstowych + wskazówka poniżej */}
      {pointPhotoUrl && !imageError && (
        <div className="space-y-1.5">
          <div
            onClick={() => setPhotoModalOpen(true)}
            className={`relative w-full ${
              isMobileModal ? 'h-28' : 'h-40'
            } rounded-2xl overflow-hidden bg-slate-50 border border-slate-200/60 flex items-center justify-center group cursor-pointer`}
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
              <div className="absolute inset-0 bg-slate-50/90 flex items-center justify-center">
                <Package className="w-6 h-6 text-slate-300/80 stroke-[1.5]" aria-hidden="true" />
              </div>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPhotoModalOpen(true);
              }}
              aria-label="Powiększ zdjęcie automatu"
              className="touch-target absolute top-2 right-2 bg-slate-900/45 hover:bg-slate-900/65 backdrop-blur-sm text-white p-2 rounded-xl transition-opacity cursor-pointer flex items-center justify-center"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          {activePoint.locationHint && (
            <p className="text-xs text-zinc-600 leading-snug px-0.5">
              {activePoint.locationHint}
            </p>
          )}
        </div>
      )}

      {(!pointPhotoUrl || imageError) && activePoint.locationHint && (
        <p className="text-xs text-zinc-700 bg-amber-50/70 border border-amber-200/70 rounded-xl px-3 py-2 leading-snug">
          {activePoint.locationHint}
        </p>
      )}

      {/* 7. Czyste tekstowe informacje dodatkowe bez natłoku ikon */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11.5px] font-medium text-zinc-500">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="bg-slate-100 text-zinc-700 px-2.5 py-1 rounded-lg">{kindLabel}</span>
          <span className="bg-slate-100 text-zinc-700 px-2.5 py-1 rounded-lg">
            {activePoint.labelFree
              ? 'Bez etykiety'
              : activePoint.canSend
              ? 'Nadanie i odbiór'
              : 'Tylko odbiór'}
          </span>
          <span className="bg-slate-100 text-zinc-700 px-2.5 py-1 rounded-lg">
            {activePoint.cardPayment ? 'Karta / BLIK' : 'W aplikacji'}
          </span>
        </div>

        {isMobileModal && (
          <button
            type="button"
            onClick={handleShare}
            aria-label="Udostępnij punkt"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 px-2 py-1 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
          >
            Udostępnij
          </button>
        )}
      </div>

      {/* Modal pełnoekranowego podglądu zdjęcia */}
      {photoModalOpen && pointPhotoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Powiększone zdjęcie punktu ${activePoint.name}`}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex flex-col items-center justify-center p-4"
          onClick={() => setPhotoModalOpen(false)}
        >
          <div
            className="relative max-w-2xl w-full max-h-[85dvh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPhotoModalOpen(false)}
              aria-label="Zamknij podgląd zdjęcia"
              className="touch-target self-end mb-2 text-white hover:text-zinc-200 px-3 py-2 cursor-pointer flex items-center gap-1.5 font-bold text-xs bg-white/15 rounded-xl hover:bg-white/25 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Zamknij</span>
            </button>
            <img
              src={pointPhotoUrl}
              alt={activePoint.name}
              className="max-h-[72dvh] w-auto max-w-full rounded-2xl shadow-2xl object-contain border border-white/20"
            />
            <div className="mt-3 text-center text-white">
              <p className="font-bold text-sm">{activePoint.name}</p>
              <p className="text-xs text-zinc-300 mt-0.5">{formattedAddress}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

PointCard.displayName = 'PointCard';
