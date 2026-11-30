import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Heart,
  MapPin,
  Clock,
  Copy,
  Check,
  Share2,
  Package,
  Store,
  CreditCard,
  Footprints,
  Layers,
  X,
  Navigation,
  Camera,
  Maximize2,
  QrCode,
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

export const PointCard: React.FC<PointCardProps> = ({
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

  // Pobranie oficjalnego zdjęcia paczkomatu (CDN InPost 1:1 po kodzie)
  const pointPhotoUrl = useMemo(() => {
    if (activePoint.imageUrl) return activePoint.imageUrl;
    if (activePoint.carrier === 'inpost' && activePoint.kind === 'automat' && activePoint.code) {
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
      : 'Punkt odbioru i nadania';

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
          : 'bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-slate-200/90 flex flex-col gap-3.5 text-zinc-900'
      }
    >
      {/* 1. Górny pasek powrotu do listy na desktopie */}
      {!isMobileModal && (
        <div className="flex items-center justify-between gap-2">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-600 hover:text-zinc-900 px-2.5 py-2 -ml-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer min-h-[40px]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Powrót do listy</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              <span>{carrier.shortName}</span>
              <span className="text-zinc-300">•</span>
              <span>{kindLabel}</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Udostępnij punkt"
              title="Udostępnij punkt"
              className="touch-target w-11 h-11 rounded-xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-200/80 text-zinc-600 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleToggleFav}
              aria-label={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
              title={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
              className={`touch-target w-11 h-11 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                isFavorite
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200/80 text-zinc-500 hover:text-rose-600'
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

      {/* Przełącznik wielu przewoźników pod tym samym adresem */}
      {hasMultipleCarriers && (
        <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-700">
            <Layers className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
            <span>Inne punkty pod tym samym adresem ({allPointsAtLocation.length}):</span>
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
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 min-h-[36px] ${
                    isPActive
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-zinc-700 border-slate-200 hover:bg-slate-100'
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

      {/* 2. Sekcja Hero: Badge + Nazwa + Statusy (+ szybkie akcje Ulubione/Udostępnij na mobile) */}
      <div className="flex items-start gap-3">
        <CarrierBadge
          carrier={activePoint.carrier}
          size="xl"
          className="shrink-0 w-12 h-12 sm:w-13 sm:h-13 rounded-2xl"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500 mb-0.5">
                {carrier.shortName} • {kindLabel}
              </div>
              <h3 className="font-extrabold text-[15.5px] sm:text-[17px] text-zinc-950 leading-snug break-words">
                {activePoint.name}
              </h3>
            </div>

            {isMobileModal && (
              <div className="flex items-center gap-1 shrink-0 -mt-0.5">
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Udostępnij punkt"
                  className="touch-target w-11 h-11 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-zinc-600 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleFav}
                  aria-label={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
                  className={`touch-target w-11 h-11 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                    isFavorite
                      ? 'bg-rose-50 border-rose-200 text-rose-600'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200/80 text-zinc-500'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-lg">
              <Clock className="w-3 h-3 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{activePoint.is247 ? '24/7' : activePoint.openingHours || 'Godziny standardowe'}</span>
            </span>

            {distanceKm !== undefined && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-2 py-0.5 rounded-lg tabular-nums">
                <Footprints className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{formatDistance(distanceKm)} • {formatWalkingTime(distanceKm)}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Karta Adresu i Kodu Punktu (na mobile kod jest już w nagłówku i głównym przycisku CTA) */}
      <div className="p-2.5 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-1.5">
        {!isMobileModal && activePoint.code && (
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/70">
            <span className="text-xs font-semibold text-zinc-500">Kod punktu</span>
            <button
              type="button"
              onClick={handleCopyCode}
              title="Kliknij, aby skopiować kod"
              className="inline-flex items-center gap-1.5 font-mono font-black text-sm text-zinc-950 bg-white hover:bg-blue-50 border border-slate-200 px-2.5 py-1 rounded-lg shadow-2xs transition-colors cursor-pointer"
            >
              <span>{activePoint.code}</span>
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              )}
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="text-xs font-semibold text-zinc-800 leading-snug break-words">
              {formattedAddress}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopyAddress}
            aria-label="Kopiuj adres punktu"
            title="Kopiuj adres"
            className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
              copiedAddress
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-white hover:bg-slate-100 text-zinc-700 border-slate-200'
            }`}
          >
            {copiedAddress ? 'Skopiowano' : 'Kopiuj adres'}
          </button>
        </div>
      </div>

      {/* 4. Główne akcje pod kciukiem (Kopiuj kod punktu + Opcjonalne Prowadź) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleCopyCode}
          aria-label="Kopiuj kod punktu"
          className={`flex-1 touch-target min-h-[48px] flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-bold text-sm shadow-md transition-all cursor-pointer active:scale-[0.99] ${
            copiedCode
              ? 'bg-emerald-600 text-white shadow-emerald-600/25'
              : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-blue-600/25'
          }`}
        >
          {copiedCode ? (
            <>
              <Check className="w-4.5 h-4.5 stroke-[2.5]" aria-hidden="true" />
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
          className="touch-target min-h-[48px] px-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-100 text-zinc-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0 shadow-2xs"
        >
          <Navigation className="w-4 h-4 text-blue-600" aria-hidden="true" />
          <span>Prowadź</span>
        </a>
      </div>

      {/* 5. Oficjalne zdjęcie automatu LUB opcjonalna wskazówka lokalizacji */}
      {pointPhotoUrl && !imageError ? (
        <div className="relative w-full h-36 rounded-2xl overflow-hidden bg-zinc-900 border border-slate-200/80 flex items-center justify-center group shadow-2xs">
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
            <div className="absolute inset-0 bg-zinc-200 flex items-center justify-center">
              <Package className="w-8 h-8 text-zinc-400 stroke-[1.5]" aria-hidden="true" />
            </div>
          )}

          <div className="absolute top-2.5 left-2.5 bg-black/65 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1.5 shadow-xs">
            <Camera className="w-3 h-3 text-amber-400" aria-hidden="true" />
            <span>Zdjęcie punktu</span>
          </div>

          <button
            type="button"
            onClick={() => setPhotoModalOpen(true)}
            aria-label="Powiększ zdjęcie automatu"
            className="touch-target absolute top-2 right-2 bg-black/65 hover:bg-black/85 backdrop-blur-md text-white p-2 rounded-xl opacity-95 sm:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer shadow-xs flex items-center justify-center"
          >
            <Maximize2 className="w-4 h-4" aria-hidden="true" />
          </button>

          {activePoint.locationHint && (
            <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-black/75 backdrop-blur-md text-white text-[11px] font-medium px-2.5 py-1.5 rounded-xl truncate">
              {activePoint.locationHint}
            </div>
          )}
        </div>
      ) : activePoint.locationHint ? (
        <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl px-3.5 py-2.5 text-xs text-amber-950 flex items-start gap-2">
          <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="font-medium leading-snug">{activePoint.locationHint}</span>
        </div>
      ) : null}

      {/* 6. Cechy punktu w czytelnych mini-kafelkach */}
      <div className="grid grid-cols-3 gap-2 pt-0.5">
        <div className="flex flex-col items-center justify-center p-2.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 text-center gap-1">
          <Package className="w-4 h-4 text-blue-600" aria-hidden="true" />
          <span className="text-[11px] font-bold text-zinc-700 leading-tight">
            {activePoint.kind === 'automat' ? 'Automat' : activePoint.kind === 'placowka_pocztowa' ? 'Placówka' : 'Punkt partnerski'}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center p-2.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 text-center gap-1">
          {activePoint.labelFree ? (
            <QrCode className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          ) : (
            <Store className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          )}
          <span className="text-[11px] font-bold text-zinc-700 leading-tight">
            {activePoint.labelFree
              ? 'Bez etykiety'
              : activePoint.canSend
              ? 'Nadanie i odbiór'
              : 'Tylko odbiór'}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center p-2.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 text-center gap-1">
          <CreditCard className="w-4 h-4 text-violet-600" aria-hidden="true" />
          <span className="text-[11px] font-bold text-zinc-700 leading-tight">
            {activePoint.cardPayment ? 'Karta / BLIK' : 'W aplikacji'}
          </span>
        </div>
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
};
