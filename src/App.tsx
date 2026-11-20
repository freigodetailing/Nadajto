import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Package,
  Info,
  Moon,
  Sun,
  PanelLeftClose,
  PanelLeftOpen,
  MapPin,
  Loader2,
} from 'lucide-react';
import { ParcelPoint, CarrierId, MetaManifest } from './types/parcel';
import { parcelDataLoader } from './services/dataLoader';
import { getSafeGeolocation } from './services/geolocation';
import { getFavoritePointIds } from './services/clipboard';

import { MapView } from './components/MapView';
import { SearchBar } from './components/SearchBar';
import { CarrierFilterChips } from './components/CarrierFilterChips';
import { FeatureFilterChips, FilterState } from './components/FeatureFilterChips';
import { PointCard } from './components/PointCard';
import { PointListItem } from './components/PointListItem';
import { BottomSheet, SheetState } from './components/BottomSheet';
import { DatabaseInfoModal } from './components/DatabaseInfoModal';
import { Toast } from './components/Toast';

export const App: React.FC = () => {
  const [allPoints, setAllPoints] = useState<ParcelPoint[]>([]);
  const [manifest, setManifest] = useState<MetaManifest | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filtry
  const [selectedCarriers, setSelectedCarriers] = useState<CarrierId[]>([
    'inpost',
    'dpd',
    'dhl',
    'gls',
    'poczta',
  ]);
  const [featureFilters, setFeatureFilters] = useState<FilterState>({
    onlyCanSend: false,
    only247: false,
    onlyAutomaty: false,
    onlyPunkty: false,
    onlyPlacowki: false,
    onlyCard: false,
    onlyLabelFree: false,
    onlyFavorites: false,
  });

  // Stan lokalizacji użytkownika i wybranego punktu
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<ParcelPoint | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  // Interfejs i panele
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [bottomSheetState, setBottomSheetState] = useState<SheetState>('collapsed');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Inicjalizacja danych
  useEffect(() => {
    setFavoriteIds(getFavoritePointIds());
    parcelDataLoader.init().then((pts) => {
      setAllPoints(pts);
      setManifest(parcelDataLoader.getManifest());
      setIsLoading(false);
    });
  }, []);

  // Obsługa przycisku GPS: Moja lokalizacja
  const handleLocateUser = async () => {
    setIsLocating(true);
    try {
      const loc = await getSafeGeolocation();
      setUserLocation({ lat: loc.lat, lng: loc.lng });
      setToastMessage('Ustalono Twoją lokalizację GPS');
      setBottomSheetState('half');
    } catch (err: any) {
      setToastMessage(err.message || 'Nie udało się pobrać lokalizacji GPS');
    } finally {
      setIsLocating(false);
    }
  };

  // Wybór współrzędnych z wyszukiwarki
  const handleSelectCoordinates = (lat: number, lng: number, label: string) => {
    setUserLocation({ lat, lng });
    setToastMessage(`Przeniesiono do: ${label}`);
    setBottomSheetState('half');
  };

  // Przełączanie filtrów przewoźników
  const handleToggleCarrier = (carrier: CarrierId) => {
    setSelectedCarriers((prev) => {
      if (prev.includes(carrier)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== carrier);
      }
      return [...prev, carrier];
    });
  };

  const handleToggleAllCarriers = () => {
    if (selectedCarriers.length === 5) {
      setSelectedCarriers(['inpost']);
    } else {
      setSelectedCarriers(['inpost', 'dpd', 'dhl', 'gls', 'poczta']);
    }
  };

  // Reset filtrów
  const handleResetFilters = () => {
    setSelectedCarriers(['inpost', 'dpd', 'dhl', 'gls', 'poczta']);
    setFeatureFilters({
      onlyCanSend: false,
      only247: false,
      onlyAutomaty: false,
      onlyPunkty: false,
      onlyPlacowki: false,
      onlyCard: false,
      onlyLabelFree: false,
      onlyFavorites: false,
    });
  };

  const hasActiveFilters = useMemo(() => {
    const isCarrierFiltered = selectedCarriers.length < 5;
    const isFeatureFiltered = Object.values(featureFilters).some(Boolean);
    return isCarrierFiltered || isFeatureFiltered;
  }, [selectedCarriers, featureFilters]);

  // Filtrowanie punktów
  const filteredPoints = useMemo<ParcelPoint[]>(() => {
    return allPoints.filter((p) => {
      if (!selectedCarriers.includes(p.carrier)) return false;
      if (featureFilters.onlyCanSend && !p.canSend) return false;
      if (featureFilters.only247 && !p.is247) return false;
      if (featureFilters.onlyAutomaty && p.kind !== 'automat') return false;
      if (featureFilters.onlyPunkty && p.kind !== 'punkt_partnerski') return false;
      if (featureFilters.onlyPlacowki && p.kind !== 'placowka_pocztowa') return false;
      if (featureFilters.onlyCard && !p.cardPayment) return false;
      if (featureFilters.onlyLabelFree && !p.labelFree) return false;
      if (featureFilters.onlyFavorites && !favoriteIds.includes(p.id)) return false;
      return true;
    });
  }, [allPoints, selectedCarriers, featureFilters, favoriteIds]);

  // Sortowanie punktów po odległości
  const sortedPointsWithDistance = useMemo<Array<{ point: ParcelPoint; distanceKm?: number }>>(() => {
    const center = userLocation || (selectedPoint ? { lat: selectedPoint.lat, lng: selectedPoint.lng } : null);
    if (!center) {
      return filteredPoints.map((point) => ({ point, distanceKm: undefined }));
    }

    return filteredPoints
      .map((point) => {
        const R = 6371;
        const dLat = ((point.lat - center.lat) * Math.PI) / 180;
        const dLng = ((point.lng - center.lng) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos((center.lat * Math.PI) / 180) *
            Math.cos((point.lat * Math.PI) / 180) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distanceKm = Math.round(R * c * 100) / 100;

        return { point, distanceKm };
      })
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  }, [filteredPoints, userLocation, selectedPoint]);

  // Wykrywanie punktów współlokalizowanych dla wybranego punktu
  const stackedPointsForSelected = useMemo<ParcelPoint[]>(() => {
    if (!selectedPoint) return [];
    return allPoints.filter((p) => {
      const dLat = (p.lat - selectedPoint.lat) * 111.32;
      const dLng = (p.lng - selectedPoint.lng) * (111.32 * Math.cos((p.lat * Math.PI) / 180));
      return Math.sqrt(dLat * dLat + dLng * dLng) * 1000 <= 15;
    });
  }, [selectedPoint, allPoints]);

  const handleSelectPoint = useCallback((point: ParcelPoint) => {
    setSelectedPoint(point);
    setBottomSheetState('half');
  }, []);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden flex flex-col bg-slate-50 text-slate-900">
      {/* Pływający górny pasek nawigacji i wyszukiwania dla urządzeń mobilnych */}
      <header className="md:hidden absolute top-0 left-0 right-0 z-30 p-3 space-y-2 pointer-events-none safe-top">
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="flex-1">
            <SearchBar
              onSelectCoordinates={handleSelectCoordinates}
              onLocateUser={handleLocateUser}
              isLocating={isLocating}
              points={allPoints}
              onSelectPoint={handleSelectPoint}
            />
          </div>
          <button
            type="button"
            onClick={() => setInfoModalOpen(true)}
            aria-label="Informacje o bazie danych"
            className="p-3 bg-white text-slate-700 rounded-2xl shadow-md border border-slate-200 hover:bg-slate-50 transition-colors touch-target flex items-center justify-center shrink-0"
          >
            <Info className="w-5 h-5 text-amber-600" />
          </button>
        </div>

        {/* Jednowierszowe pigułki przewoźników i filtrów - poziome przewijanie bez ściskania */}
        <div className="pointer-events-auto space-y-1">
          <CarrierFilterChips
            selectedCarriers={selectedCarriers}
            onToggleCarrier={handleToggleCarrier}
            onToggleAll={handleToggleAllCarriers}
            carrierCounts={manifest?.carrierCounts}
          />
          <FeatureFilterChips
            filters={featureFilters}
            onChange={setFeatureFilters}
            onReset={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      </header>

      {/* Główny układ desktopowy: stały panel boczny 400px + mapa */}
      <div className="flex-1 flex overflow-hidden relative">
        <aside
          className={`hidden md:flex flex-col z-20 bg-white border-r border-slate-200/90 shadow-xl transition-all duration-300 ease-in-out ${
            sidebarOpen ? 'w-[400px]' : 'w-0 -translate-x-full'
          }`}
        >
          {/* Nagłówek panelu bocznego */}
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-400 flex items-center justify-center text-slate-950 font-black shadow-md shadow-amber-400/20">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-black tracking-tight text-slate-900 leading-none">
                  PaczkoMapa <span className="text-amber-500">PL</span>
                </h1>
                <p className="text-[11px] text-slate-500 mt-1">
                  Punkty 5 przewoźników w Polsce
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setInfoModalOpen(true)}
                aria-label="O bazie danych"
                title="Informacje o danych i źródłach"
                className="p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <Info className="w-4 h-4 text-amber-600" />
              </button>
              <button
                type="button"
                onClick={() => setIsDarkMode(!isDarkMode)}
                aria-label={isDarkMode ? 'Tryb jasny' : 'Tryb ciemny'}
                title="Zmień motyw mapy"
                className="p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors"
              >
                {isDarkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Zwiń panel boczny"
                className="p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Wyszukiwarka przypięta na górze */}
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 space-y-3">
            <SearchBar
              onSelectCoordinates={handleSelectCoordinates}
              onLocateUser={handleLocateUser}
              isLocating={isLocating}
              points={allPoints}
              onSelectPoint={handleSelectPoint}
            />

            <CarrierFilterChips
              selectedCarriers={selectedCarriers}
              onToggleCarrier={handleToggleCarrier}
              onToggleAll={handleToggleAllCarriers}
              carrierCounts={manifest?.carrierCounts}
            />

            <FeatureFilterChips
              filters={featureFilters}
              onChange={setFeatureFilters}
              onReset={handleResetFilters}
              hasActiveFilters={hasActiveFilters}
            />
          </div>

          {/* Przewijalna lista punktów lub karta szczegółów */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {isLoading ? (
              <div className="text-center py-16 text-slate-400 flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
                <span className="text-xs">Ładowanie bazy punktów...</span>
              </div>
            ) : selectedPoint ? (
              <PointCard
                point={selectedPoint}
                stackedPoints={stackedPointsForSelected}
                onSelectPoint={setSelectedPoint}
                onClose={() => setSelectedPoint(null)}
                onNotify={setToastMessage}
                isFavorite={favoriteIds.includes(selectedPoint.id)}
                onFavoriteChange={() => setFavoriteIds(getFavoritePointIds())}
              />
            ) : (
              <>
                <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
                  <span>
                    Znaleziono: <strong className="text-slate-900">{sortedPointsWithDistance.length}</strong> punktów
                  </span>
                  {userLocation && <span className="text-emerald-700 font-medium">Posortowane wg odległości</span>}
                </div>

                {sortedPointsWithDistance.length === 0 ? (
                  <div className="text-center py-12 px-4 text-slate-500">
                    <MapPin className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-800">Brak punktów spełniających wybrane kryteria</p>
                    <p className="text-xs text-slate-500 mt-1">Spróbuj wyczyścić filtry lub wpisać inny adres.</p>
                    <button
                      onClick={handleResetFilters}
                      className="mt-4 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800"
                    >
                      Wyczyść filtry
                    </button>
                  </div>
                ) : (
                  sortedPointsWithDistance.slice(0, 50).map((item: { point: ParcelPoint; distanceKm?: number }) => (
                    <PointListItem
                      key={item.point.id}
                      point={item.point}
                      isSelected={false}
                      distanceKm={item.distanceKm}
                      onSelect={handleSelectPoint}
                      onNotify={setToastMessage}
                    />
                  ))
                )}
              </>
            )}
          </div>
        </aside>

        {!sidebarOpen && (
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Rozwiń panel boczny"
            className="hidden md:flex absolute top-4 left-4 z-20 p-3 bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <PanelLeftOpen className="w-5 h-5 text-amber-500" />
          </button>
        )}

        <main className="flex-1 w-full h-full relative">
          <MapView
            points={filteredPoints}
            selectedPoint={selectedPoint}
            onSelectPoint={handleSelectPoint}
            userLocation={userLocation}
            isDarkMode={isDarkMode}
            leftPadding={sidebarOpen ? 400 : 0}
            bottomPadding={bottomSheetState === 'half' ? 300 : bottomSheetState === 'full' ? 500 : 80}
          />
        </main>
      </div>

      {/* Dolny wysuwany panel (Bottom Sheet) dla urządzeń mobilnych */}
      <BottomSheet
        state={bottomSheetState}
        onChangeState={setBottomSheetState}
        headerContent={
          <div className="flex items-center justify-between w-full pr-2">
            <span className="font-bold text-slate-900 text-sm">
              {selectedPoint
                ? selectedPoint.name
                : `Znaleziono ${sortedPointsWithDistance.length} punktów`}
            </span>
            {userLocation && (
              <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full">
                Najbliższe punkty
              </span>
            )}
          </div>
        }
      >
        {selectedPoint ? (
          <PointCard
            point={selectedPoint}
            stackedPoints={stackedPointsForSelected}
            onSelectPoint={setSelectedPoint}
            onClose={() => setSelectedPoint(null)}
            onNotify={setToastMessage}
            isFavorite={favoriteIds.includes(selectedPoint.id)}
            onFavoriteChange={() => setFavoriteIds(getFavoritePointIds())}
          />
        ) : (
          <div className="space-y-2 pt-2">
            {sortedPointsWithDistance.slice(0, 40).map((item: { point: ParcelPoint; distanceKm?: number }) => (
              <PointListItem
                key={item.point.id}
                point={item.point}
                isSelected={false}
                distanceKm={item.distanceKm}
                onSelect={handleSelectPoint}
                onNotify={setToastMessage}
              />
            ))}
          </div>
        )}
      </BottomSheet>

      <DatabaseInfoModal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        manifest={manifest}
      />

      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
    </div>
  );
};

export default App;
