import React, { useState } from 'react';
import {
  ArrowLeft,
  Heart,
  MapPin,
  Clock,
  Navigation,
  Copy,
  Check,
  Share2,
  Package,
  Store,
  CreditCard,
  Footprints,
  Layers,
  X,
  Car,
  Star,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { ParcelPoint, CARRIER_CONFIG } from '../types/parcel';
import {
  formatPointAddress,
  copyToClipboard,
  getGoogleMapsNavigationUrl,
  toggleFavoritePoint,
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
  const [showMoreInfo, setShowMoreInfo] = useState(true);

  React.useEffect(() => {
    setActivePoint(initialPoint);
  }, [initialPoint]);

  const carrier = CARRIER_CONFIG[activePoint.carrier];
  const allPointsAtLocation = stackedPoints.length > 0 ? stackedPoints : [activePoint];
  const hasMultipleCarriers = allPointsAtLocation.length > 1;

  const handleCopyCode = () => {
    const textToCopy = activePoint.code || formatPointAddress(activePoint);
    if (copyToClipboard(textToCopy)) {
      setCopiedCode(true);
      onNotify(`Skopiowano kod ${carrier.shortName}: ${textToCopy}`);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleToggleFav = () => {
    toggleFavoritePoint(activePoint.id);
    onFavoriteChange();
    onNotify(isFavorite ? 'Usunięto z ulubionych' : 'Dodano do ulubionych');
  };

  const handleShare = async () => {
    const shareText = `${activePoint.name} (${activePoint.code}) - ${formatPointAddress(activePoint)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `PaczkoMapa: ${activePoint.name}`,
          text: shareText,
          url: window.location.href,
        });
        return;
      } catch {}
    }
    if (copyToClipboard(`${shareText}\n${window.location.href}`)) {
      onNotify('Skopiowano informacje o punkcie do schowka');
    }
  };

  return (
    <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-xl border border-zinc-200/90 flex flex-col gap-3.5 text-zinc-900 animate-in fade-in duration-150">
      {/* 1. Górny pasek nawigacyjny: Powrót do listy / Zamknij + Ulubione */}
      <div className="flex items-center justify-between">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 text-xs font-bold text-zinc-600 hover:text-zinc-900 transition-colors py-1 cursor-pointer"
          >
            {isMobileModal ? (
              <>
                <X className="w-4 h-4" />
                <span>Zamknij</span>
              </>
            ) : (
              <>
                <ArrowLeft className="w-4 h-4" />
                <span>Powrót do listy</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={handleToggleFav}
          aria-label={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
          className="p-2 rounded-xl bg-zinc-50 hover:bg-zinc-100 text-zinc-500 hover:text-rose-600 transition-all cursor-pointer ml-auto"
        >
          <Heart
            className={`w-5 h-5 transition-transform active:scale-125 ${
              isFavorite ? 'fill-rose-500 text-rose-500' : 'text-zinc-400'
            }`}
          />
        </button>
      </div>

      {/* Przełącznik wielu przewoźników w tej samej lokalizacji */}
      {hasMultipleCarriers && (
        <div className="p-2 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-700">
            <Layers className="w-3.5 h-3.5 text-blue-600" />
            <span>Dostępni przewoźnicy pod tym adresem ({allPointsAtLocation.length}):</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                    isPActive
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100'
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

      {/* 2. Nagłówek punktu: Kafelek + Nazwa + Adres */}
      <div className="flex items-start gap-3.5">
        <CarrierBadge carrier={activePoint.carrier} size="lg" className="shrink-0 w-13 h-13 rounded-2xl" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-extrabold text-base text-zinc-950 leading-tight truncate">
              {activePoint.name}
            </h3>
            {distanceKm !== undefined && (
              <span className="flex items-center gap-1 text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-lg shrink-0">
                <Footprints className="w-3.5 h-3.5" />
                <span>{formatDistance(distanceKm)}</span>
              </span>
            )}
          </div>

          <p className="text-xs text-zinc-600 flex items-center gap-1 mt-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span className="truncate">{formatPointAddress(activePoint)}</span>
          </p>

          <div className="flex items-center gap-2 mt-1.5">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="text-xs font-bold text-emerald-700">
                {activePoint.is247 ? 'Czynny 24/7' : `Czynny ${activePoint.openingHours || 'standardowo'}`}
              </span>
            </div>
            <span className="text-zinc-300">•</span>
            <span className="text-xs font-mono font-bold text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded-md">
              {activePoint.code}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Estetyczna wizualizacja punktu / automatu paczkowego (zgodnie z makietą) */}
      <div className="relative w-full h-28 sm:h-32 rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-100 to-zinc-200 border border-zinc-200/80 flex items-center justify-center group">
        <div className="absolute inset-0 bg-blue-600/5 group-hover:bg-blue-600/10 transition-colors" />
        <div className="flex flex-col items-center gap-1 text-zinc-500 z-10 select-none">
          <Package className="w-8 h-8 text-zinc-600 stroke-[1.5]" />
          <span className="text-xs font-bold text-zinc-700">
            {activePoint.kind === 'automat'
              ? 'Automat paczkowy samoobsługowy'
              : 'Punkt stacjonarny z obsługą'}
          </span>
        </div>
        {activePoint.locationHint && (
          <div className="absolute bottom-2 left-2 right-2 bg-black/60 backdrop-blur-md text-white text-[10px] font-medium px-2 py-1 rounded-lg truncate">
            {activePoint.locationHint}
          </div>
        )}
      </div>

      {/* 4. Trzy główne przyciski akcji na telefonie (zgodne z Makietą 2): [🚗 Trasa] [⭐ Ulubione] [ℹ️ Więcej info] */}
      <div className="grid grid-cols-3 gap-2">
        <a
          href={getGoogleMapsNavigationUrl(activePoint.lat, activePoint.lng)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl bg-zinc-100 hover:bg-zinc-200 active:bg-zinc-300 text-zinc-800 font-bold text-xs transition-all cursor-pointer touch-target border border-zinc-200/70"
        >
          <Car className="w-4 h-4 text-blue-600" />
          <span>Trasa</span>
        </a>

        <button
          type="button"
          onClick={handleToggleFav}
          className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl font-bold text-xs transition-all cursor-pointer touch-target border ${
            isFavorite
              ? 'bg-rose-50 text-rose-600 border-rose-200'
              : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border-zinc-200/70'
          }`}
        >
          <Star className={`w-4 h-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : 'text-amber-500'}`} />
          <span className="truncate">{isFavorite ? 'W ulubionych' : 'Do ulubionych'}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowMoreInfo(!showMoreInfo)}
          className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl font-bold text-xs transition-all cursor-pointer touch-target border ${
            showMoreInfo
              ? 'bg-blue-50 text-blue-600 border-blue-200'
              : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border-zinc-200/70'
          }`}
        >
          <Info className="w-4 h-4 text-zinc-600" />
          <span>Więcej info</span>
        </button>
      </div>

      {/* 5. Rozwijana sekcja: Szczegółowe informacje (godziny, cechy, kod i udostępnianie) */}
      {showMoreInfo && (
        <div className="space-y-3 pt-1 border-t border-zinc-100 animate-in fade-in duration-150">
          {/* Trzy kafelki kluczowych cech punktu */}
          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col items-center justify-center p-2 rounded-2xl bg-zinc-50 border border-zinc-200/80 text-center gap-1">
              <Package className="w-4 h-4 text-blue-600" />
              <span className="text-[10px] font-bold text-zinc-700 leading-tight">
                {activePoint.kind === 'automat' ? 'Automat' : 'Punkt odbioru'}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center p-2 rounded-2xl bg-zinc-50 border border-zinc-200/80 text-center gap-1">
              <Store className="w-4 h-4 text-emerald-600" />
              <span className="text-[10px] font-bold text-zinc-700 leading-tight">
                {activePoint.canSend ? 'Nadanie i odbiór' : 'Tylko odbiór'}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center p-2 rounded-2xl bg-zinc-50 border border-zinc-200/80 text-center gap-1">
              <CreditCard className="w-4 h-4 text-violet-600" />
              <span className="text-[10px] font-bold text-zinc-700 leading-tight">
                {activePoint.cardPayment ? 'Karta / BLIK' : 'Aplikacja'}
              </span>
            </div>
          </div>

          {/* Godziny otwarcia */}
          <div className="p-3 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900">
              <Clock className="w-3.5 h-3.5 text-zinc-500" />
              <span>Godziny otwarcia</span>
            </div>
            <p className="text-xs font-semibold text-emerald-700">
              {activePoint.is247 ? '● Czynny całodobowo 24/7' : `● ${activePoint.openingHours}`}
            </p>
          </div>

          {/* Przyciski: Wyznacz trasę + Kopiuj kod + Udostępnij */}
          <div className="flex items-center gap-2 pt-1">
            <a
              href={getGoogleMapsNavigationUrl(activePoint.lat, activePoint.lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs shadow-md shadow-blue-600/25 transition-all cursor-pointer touch-target"
            >
              <Navigation className="w-4 h-4 fill-white" />
              <span>Wyznacz trasę</span>
            </a>

            <button
              type="button"
              onClick={handleCopyCode}
              aria-label="Kopiuj kod punktu"
              title="Kopiuj kod punktu"
              className="px-3 py-2.5 rounded-2xl border border-zinc-200/90 bg-white hover:bg-zinc-50 text-zinc-700 transition-colors cursor-pointer touch-target flex items-center gap-1.5 shrink-0"
            >
              {copiedCode ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span className="text-xs font-bold">Kopiuj kod punktu</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Udostępnij punkt"
              title="Udostępnij punkt"
              className="p-2.5 rounded-2xl border border-zinc-200/90 bg-white hover:bg-zinc-50 text-zinc-700 transition-colors cursor-pointer touch-target"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
