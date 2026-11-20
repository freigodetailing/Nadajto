import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  MapPin,
  Loader2,
  Crosshair,
  Package,
  Map as MapIcon,
  List as ListIcon,
  ChevronDown,
  ArrowUpDown,
} from 'lucide-react';
import { ParcelPoint, CarrierId, MetaManifest } from './types/parcel';
import { parcelDataLoader } from './services/dataLoader';
import {
  getSafeGeolocation,
  formatDistance,
  getCachedUserLocation,
  saveCachedUserLocation,
  watchUserLocation,
  GeolocationState,
} from './services/geolocation';
import { getFavoritePointIds, toggleFavoritePoint } from './services/clipboard';

import { MapView, CameraTarget } from './components/MapView';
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

  // Stan filtrów przewoźników (domyślnie wszyscy włączeni)
  const [selectedCarriers, setSelectedCarriers] = useState<CarrierId[]>([
    'inpost',
    'dhl',
    'orlen',
    'dpd',
    'gls',
    'poczta',
  ]);

  // Filtry zaawansowane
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

  // Stan lokalizacji użytkownika, celu kamery i wybranego punktu
  const [userLocation, setUserLocation] = useState<GeolocationState | null>(null);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<ParcelPoint | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  // Interfejs i panele
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [bottomSheetState, setBottomSheetState] = useState<SheetState>('collapsed');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'map' | 'list'>('map');

  // Inicjalizacja danych oraz natychmiastowe zczytywanie głównej lokalizacji użytkownika
  useEffect(() => {
    setFavoriteIds(getFavoritePointIds());

    // 1. Sprawdź zapisaną wcześniej lokalizację dla natychmiastowego startu bez opóźnień
    const cached = getCachedUserLocation();
    if (cached) {
      setUserLocation(cached);
      setCameraTarget({ lat: cached.lat, lng: cached.lng, zoom: 16, timestamp: Date.now() });
    }

    // 2. Załaduj bazę punktów
    parcelDataLoader.init().then((pts) => {
      setAllPoints(pts);
      setManifest(parcelDataLoader.getManifest());
      setIsLoading(false);
    });

    // 3. Automatycznie zczytaj bieżącą lokalizację urządzenia (Auto-GPS na telefonie)
    let isMounted = true;
    const autoLocate = async () => {
      if (typeof navigator !== 'undefined' && 'permissions' in navigator && navigator.permissions?.query) {
        try {
          const perm = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
          if (perm.state === 'denied') return;
        } catch {}
      }

      try {
        setIsLocating(true);
        const loc = await getSafeGeolocation();
        if (!isMounted) return;
        setUserLocation(loc);
        saveCachedUserLocation(loc.lat, loc.lng, loc.accuracy);
        setCameraTarget({ lat: loc.lat, lng: loc.lng, zoom: 16, timestamp: Date.now() });
        const accText = loc.accuracy ? ` (±${Math.round(loc.accuracy)} m)` : '';
        setToastMessage(`Zlokalizowano w Twojej okolicy${accText}`);
      } catch (err: any) {
        console.info('Auto-geolokalizacja w tle oczekuje na decyzję użytkownika:', err?.message || err);
      } finally {
        if (isMounted) setIsLocating(false);
      }
    };

    autoLocate();

    return () => {
      isMounted = false;
    };
  }, []);

  // Ciągła aktualizacja współrzędnych i odległości podczas przemieszczania się
  useEffect(() => {
    if (!userLocation) return;
    const unwatch = watchUserLocation((newLoc) => {
      setUserLocation((prev) => {
        if (!prev) return newLoc;
        const dist = Math.hypot(newLoc.lat - prev.lat, newLoc.lng - prev.lng) * 111000;
        if (dist > 3 || (newLoc.accuracy && (!prev.accuracy || newLoc.accuracy < prev.accuracy))) {
          saveCachedUserLocation(newLoc.lat, newLoc.lng, newLoc.accuracy);
          return newLoc;
        }
        return prev;
      });
    });
    return () => unwatch();
  }, [Boolean(userLocation)]);

  // Globalna obsługa klawisza Escape do zamykania szczegółów lub okien
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedPoint) setSelectedPoint(null);
        if (infoModalOpen) setInfoModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedPoint, infoModalOpen]);

  // Obsługa przycisku GPS: Moja lokalizacja
  const handleLocateUser = async () => {
    setIsLocating(true);
    try {
      const loc = await getSafeGeolocation({ forceFresh: true });
      setUserLocation(loc);
      saveCachedUserLocation(loc.lat, loc.lng, loc.accuracy);
      setCameraTarget({ lat: loc.lat, lng: loc.lng, zoom: 16, timestamp: Date.now() });
      const accText = loc.accuracy ? ` (dokładność: ±${Math.round(loc.accuracy)} m)` : '';
      setToastMessage(`Ustalono Twoją lokalizację GPS${accText}`);
      setBottomSheetState('half');
    } catch (err: any) {
      setToastMessage(err.message || 'Nie udało się pobrać lokalizacji GPS');
    } finally {
      setIsLocating(false);
    }
  };

  // Wybór współrzędnych z wyszukiwarki
  const handleSelectCoordinates = (lat: number, lng: number, label: string) => {
    setUserLocation({ lat, lng, accuracy: 15 });
    saveCachedUserLocation(lat, lng, 15);
    setCameraTarget({ lat, lng, zoom: 16, timestamp: Date.now() });
    setToastMessage(`Przeniesiono do: ${label}`);
    setBottomSheetState('half');
  };

  // Przełączanie filtrów przewoźników
  const handleToggleCarrier = (carrier: CarrierId) => {
    setSelectedCarriers((prev) => {
      if (prev.includes(carrier)) {
        if (prev.length === 1) return prev; // Zostaw przynajmniej jednego
        return prev.filter((c) => c !== carrier);
      } else {
        return [...prev, carrier];
      }
    });
  };

  const handleToggleAllCarriers = () => {
    const all: CarrierId[] = ['inpost', 'dhl', 'orlen', 'dpd', 'gls', 'poczta'];
    if (selectedCarriers.length === all.length) {
      setSelectedCarriers(['inpost']);
    } else {
      setSelectedCarriers(all);
    }
  };

  const handleResetFilters = () => {
    setSelectedCarriers(['inpost', 'dhl', 'orlen', 'dpd', 'gls', 'poczta']);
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
    setToastMessage('Zresetowano wszystkie filtry');
  };

  const hasActiveFilters = useMemo(() => {
    return (
      selectedCarriers.length < 6 ||
      Object.values(featureFilters).some(Boolean)
    );
  }, [selectedCarriers, featureFilters]);

  // Filtrowanie punktów
  const filteredPoints = useMemo(() => {
    return allPoints.filter((point) => {
      if (!selectedCarriers.includes(point.carrier)) return false;
      if (featureFilters.onlyCanSend && !point.canSend) return false;
      if (featureFilters.only247 && !point.is247) return false;
      if (featureFilters.onlyAutomaty && point.kind !== 'automat') return false;
      if (featureFilters.onlyPunkty && point.kind !== 'punkt_partnerski') return false;
      if (featureFilters.onlyPlacowki && point.kind !== 'placowka_pocztowa') return false;
      if (featureFilters.onlyCard && !point.cardPayment) return false;
      if (featureFilters.onlyLabelFree && !point.labelFree) return false;
      if (featureFilters.onlyFavorites && !favoriteIds.includes(point.id)) return false;
      return true;
    });
  }, [allPoints, selectedCarriers, featureFilters, favoriteIds]);

  // Sortowanie punktów według odległości od użytkownika
  const sortedPointsWithDistance = useMemo<{ point: ParcelPoint; distanceKm?: number }[]>(() => {
    const center = userLocation || (selectedPoint ? { lat: selectedPoint.lat, lng: selectedPoint.lng } : null);
    if (!center) {
      return filteredPoints.slice(0, 150).map((point) => ({ point, distanceKm: undefined }));
    }

    const nearest = parcelDataLoader.findNearest(center.lat, center.lng, 150);
    return nearest.filter(({ point }) => {
      if (!selectedCarriers.includes(point.carrier)) return false;
      if (featureFilters.onlyCanSend && !point.canSend) return false;
      if (featureFilters.only247 && !point.is247) return false;
      if (featureFilters.onlyAutomaty && point.kind !== 'automat') return false;
      if (featureFilters.onlyPunkty && point.kind !== 'punkt_partnerski') return false;
      if (featureFilters.onlyPlacowki && point.kind !== 'placowka_pocztowa') return false;
      if (featureFilters.onlyCard && !point.cardPayment) return false;
      if (featureFilters.onlyLabelFree && !point.labelFree) return false;
      if (featureFilters.onlyFavorites && !favoriteIds.includes(point.id)) return false;
      return true;
    });
  }, [filteredPoints, userLocation, selectedPoint, selectedCarriers, featureFilters, favoriteIds]);

  // Wykrywanie punktów współlokalizowanych
  const stackedPointsForSelected = useMemo<ParcelPoint[]>(() => {
    if (!selectedPoint) return [];
    const nearby = parcelDataLoader.findNearest(selectedPoint.lat, selectedPoint.lng, 15, 0.025);
    return nearby.map((n) => n.point);
  }, [selectedPoint]);

  // Wykryte miasto dla prawego górnego kafelka lokalizacji
  const currentCityName = useMemo(() => {
    if (selectedPoint?.city) return selectedPoint.city;
    if (sortedPointsWithDistance.length > 0 && sortedPointsWithDistance[0].point.city) {
      return sortedPointsWithDistance[0].point.city;
    }
    return 'Polska';
  }, [selectedPoint, sortedPointsWithDistance]);

  const handleSelectPoint = useCallback((point: ParcelPoint | null) => {
    setSelectedPoint(point);
    if (point) {
      setBottomSheetState('half');
      if (mobileView === 'list') {
        setMobileView('map');
      }
    } else {
      setBottomSheetState('collapsed');
    }
  }, [mobileView]);

  const handleToggleFavoritePointId = (pointId: string) => {
    toggleFavoritePoint(pointId);
    setFavoriteIds(getFavoritePointIds());
    const isNowFav = getFavoritePointIds().includes(pointId);
    setToastMessage(isNowFav ? 'Dodano do ulubionych' : 'Usunięto z ulubionych');
  };

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden flex flex-col bg-zinc-50 text-zinc-900 font-sans">
      {/* 1. Nowoczesny górny pasek nawigacyjny PaczkoMapa (zgodny z makietą) */}
      <header className="h-14 bg-white border-b border-zinc-200/90 px-4 flex items-center justify-between shrink-0 z-30 shadow-2xs">
        {/* Lewa strona: Logo + Slogan */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/30 shrink-0">
              <Package className="w-5 h-5 text-white" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-zinc-950">
              PaczkoMapa
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2 pl-3 border-l border-zinc-200 text-xs text-zinc-500 font-medium">
            <span>Znajdź najbliższy punkt odbioru lub nadania paczki</span>
          </div>
        </div>

        {/* Prawa strona: Przełącznik widoku na telefonie + Kafelek lokalizacji + Zwijanie panelu */}
        <div className="flex items-center gap-2">
          {/* Przełącznik widoków na telefonie: [Mapa] [Lista] */}
          <div className="md:hidden flex items-center bg-zinc-100 p-0.5 rounded-xl border border-zinc-200/90 text-xs font-bold">
            <button
              type="button"
              onClick={() => setMobileView('map')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                mobileView === 'map'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Mapa</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                mobileView === 'list'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" />
              <span>Lista</span>
            </button>
          </div>

          {/* Kafelek wykrytej lokalizacji / miejscowości */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-bold text-zinc-800 shadow-2xs">
            <MapPin className="w-3.5 h-3.5 text-blue-600" />
            <span>{currentCityName}</span>
            <ChevronDown className="w-3 h-3 text-zinc-400" />
          </div>

          {/* Przycisk informacji o bazie danych */}
          <button
            type="button"
            onClick={() => setInfoModalOpen(true)}
            aria-label="Informacje o danych i źródłach"
            title="Informacje o danych i źródłach"
            className="w-9 h-9 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Info className="w-4 h-4" />
          </button>

          {/* Przycisk zwijania/rozwijania panelu bocznego na desktopie */}
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label={sidebarOpen ? 'Zwiń panel boczny' : 'Rozwiń panel boczny'}
            title={sidebarOpen ? 'Zwiń panel boczny' : 'Rozwiń panel boczny'}
            className="hidden md:flex w-9 h-9 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 items-center justify-center transition-colors cursor-pointer"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* 2. Główny obszar roboczy: Panel boczny + Mapa */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Panel boczny (Desktop & Tablet) */}
        <aside
          className={`hidden md:flex flex-col z-20 bg-white border-r border-zinc-200/90 shadow-sm transition-all duration-300 ease-in-out shrink-0 ${
            sidebarOpen ? 'w-[420px] lg:w-[460px] xl:w-[480px]' : 'w-0 -translate-x-full overflow-hidden'
          }`}
        >
          {selectedPoint ? (
            /* Widok szczegółów wybranego punktu */
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              <PointCard
                point={selectedPoint}
                stackedPoints={stackedPointsForSelected}
                distanceKm={
                  sortedPointsWithDistance.find((item) => item.point.id === selectedPoint.id)?.distanceKm
                }
                onSelectPoint={setSelectedPoint}
                onClose={() => setSelectedPoint(null)}
                onNotify={setToastMessage}
                isFavorite={favoriteIds.includes(selectedPoint.id)}
                onFavoriteChange={() => setFavoriteIds(getFavoritePointIds())}
              />
            </div>
          ) : (
            /* Uporządkowany widok główny panelu z czytelnymi sekcjami */
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              {/* Sekcja filtrów i wyszukiwarki przypięta u góry */}
              <div className="p-4 sm:p-5 border-b border-zinc-100 bg-zinc-50/50 space-y-4 shrink-0">
                {/* Wyszukiwarka */}
                <SearchBar
                  onSelectCoordinates={handleSelectCoordinates}
                  onLocateUser={handleLocateUser}
                  isLocating={isLocating}
                  points={allPoints}
                  onSelectPoint={handleSelectPoint}
                />

                {/* Filtry przewoźników */}
                <CarrierFilterChips
                  selectedCarriers={selectedCarriers}
                  onToggleCarrier={handleToggleCarrier}
                  onToggleAll={handleToggleAllCarriers}
                  carrierCounts={manifest?.carrierCounts}
                />

                {/* Rodzaje punktów */}
                <FeatureFilterChips
                  filters={featureFilters}
                  onChange={setFeatureFilters}
                  onReset={handleResetFilters}
                  hasActiveFilters={hasActiveFilters}
                  favoriteCount={favoriteIds.length}
                />
              </div>

              {/* Pasek zliczenia znalezionych punktów i sortowania */}
              <div className="px-5 py-2.5 bg-white border-b border-zinc-100 flex items-center justify-between text-xs text-zinc-500 shrink-0">
                <span className="font-semibold text-zinc-700">
                  Znaleziono <strong className="text-zinc-950 font-bold">{sortedPointsWithDistance.length}</strong>{' '}
                  {userLocation ? 'punktów w Twojej okolicy' : 'punktów'}
                </span>
                <span className="text-[11px] font-bold text-zinc-500 flex items-center gap-1">
                  <ArrowUpDown className="w-3 h-3 text-zinc-400" />
                  <span>Sortuj: Najbliżej</span>
                </span>
              </div>

              {/* Przewijalna lista kart punktów */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
                {isLoading ? (
                  <div className="text-center py-20 text-zinc-400 flex flex-col items-center gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                    <span className="text-xs font-semibold">Wczytywanie bazy 154 190 punktów...</span>
                  </div>
                ) : sortedPointsWithDistance.length === 0 ? (
                  <div className="text-center py-16 px-4 text-zinc-500 bg-zinc-50 rounded-3xl border border-zinc-200/70">
                    <MapPin className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                    <p className="font-bold text-zinc-900 text-sm">Brak punktów spełniających kryteria</p>
                    <p className="text-xs text-zinc-500 mt-1">Zmień filtry lub wyszukaj inny adres.</p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                      Wyczyść filtry
                    </button>
                  </div>
                ) : (
                  sortedPointsWithDistance.slice(0, 60).map((item) => (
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
              </div>
            </div>
          )}
        </aside>

        {/* Pełnoekranowy widok listy na telefonach (gdy użytkownik kliknie [Lista]) */}
        {mobileView === 'list' && (
          <div className="md:hidden flex-1 w-full h-full bg-white flex flex-col z-20 overflow-hidden">
            <div className="p-3 bg-zinc-50 border-b border-zinc-200/90 space-y-3">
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
                compact
              />
              <FeatureFilterChips
                filters={featureFilters}
                onChange={setFeatureFilters}
                onReset={handleResetFilters}
                hasActiveFilters={hasActiveFilters}
                favoriteCount={favoriteIds.length}
                compact
              />
            </div>

            <div className="px-4 py-2 bg-white border-b border-zinc-100 flex items-center justify-between text-xs text-zinc-600">
              <span className="font-bold">
                Znaleziono {sortedPointsWithDistance.length} punktów
              </span>
              <span className="text-[11px] font-semibold text-blue-600">
                Sortowanie: Najbliżej
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {sortedPointsWithDistance.slice(0, 80).map((item) => (
                <PointListItem
                  key={item.point.id}
                  point={item.point}
                  isSelected={selectedPoint?.id === item.point.id}
                  distanceKm={item.distanceKm}
                  onSelect={handleSelectPoint}
                  onNotify={setToastMessage}
                />
              ))}
            </div>
          </div>
        )}

        {/* Widok Mapy */}
        <main
          className={`flex-1 w-full h-full relative ${
            mobileView === 'list' ? 'hidden md:block' : 'block'
          }`}
        >
          {/* Pływające wyszukiwanie i filtry na telefonie w trybie mapy */}
          <div className="md:hidden absolute top-2.5 left-2.5 right-2.5 z-30 space-y-2 pointer-events-none">
            <div className="pointer-events-auto shadow-md rounded-2xl">
              <SearchBar
                onSelectCoordinates={handleSelectCoordinates}
                onLocateUser={handleLocateUser}
                isLocating={isLocating}
                points={allPoints}
                onSelectPoint={handleSelectPoint}
              />
            </div>
            <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              <CarrierFilterChips
                selectedCarriers={selectedCarriers}
                onToggleCarrier={handleToggleCarrier}
                onToggleAll={handleToggleAllCarriers}
                compact
              />
            </div>
          </div>

          <MapView
            points={filteredPoints}
            selectedPoint={selectedPoint}
            onSelectPoint={handleSelectPoint}
            userLocation={userLocation}
            cameraTarget={cameraTarget}
            leftPadding={sidebarOpen ? 460 : 0}
            bottomPadding={bottomSheetState === 'half' ? 300 : bottomSheetState === 'full' ? 500 : 80}
            isFavorite={selectedPoint ? favoriteIds.includes(selectedPoint.id) : false}
            onToggleFavorite={handleToggleFavoritePointId}
          />

          {/* Pływający przycisk GPS na telefonie */}
          <button
            type="button"
            onClick={handleLocateUser}
            disabled={isLocating}
            aria-label="Moja lokalizacja GPS"
            title="Moja lokalizacja GPS"
            className="md:hidden absolute right-3.5 bottom-36 z-20 w-12 h-12 bg-white/95 backdrop-blur-md active:bg-zinc-100 text-zinc-900 rounded-2xl shadow-xl border border-zinc-200/90 flex items-center justify-center transition-all cursor-pointer touch-target"
          >
            {isLocating ? (
              <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
            ) : (
              <Crosshair
                className={`w-5 h-5 ${
                  userLocation ? 'text-blue-600 fill-blue-600/20' : 'text-zinc-700'
                }`}
              />
            )}
          </button>
        </main>
      </div>

      {/* Dolny arkusz na telefonach (w trybie mapy) */}
      {mobileView === 'map' && (
        <BottomSheet
          state={bottomSheetState}
          onChangeState={setBottomSheetState}
          headerContent={
            selectedPoint ? (
              <span className="font-extrabold text-zinc-900 truncate">
                {selectedPoint.name} ({selectedPoint.code})
              </span>
            ) : userLocation && sortedPointsWithDistance.length > 0 && sortedPointsWithDistance[0].distanceKm !== undefined ? (
              <span className="font-bold text-zinc-900 flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>
                  Najbliższy: {sortedPointsWithDistance[0].point.name} ({formatDistance(sortedPointsWithDistance[0].distanceKm)})
                </span>
              </span>
            ) : (
              <span className="font-bold text-zinc-900">
                Znaleziono {sortedPointsWithDistance.length} punktów w okolicy
              </span>
            )
          }
        >
          {selectedPoint ? (
            <PointCard
              point={selectedPoint}
              stackedPoints={stackedPointsForSelected}
              distanceKm={
                sortedPointsWithDistance.find((item) => item.point.id === selectedPoint.id)?.distanceKm
              }
              onSelectPoint={setSelectedPoint}
              onClose={() => setSelectedPoint(null)}
              onNotify={setToastMessage}
              isFavorite={favoriteIds.includes(selectedPoint.id)}
              onFavoriteChange={() => setFavoriteIds(getFavoritePointIds())}
            />
          ) : (
            <div className="space-y-2 p-1">
              <div className="flex items-center justify-between text-xs text-zinc-500 px-1 pb-1">
                <span className="font-semibold">Najbliższe punkty w Twojej okolicy:</span>
                <span className="text-blue-600 font-bold">Dotknij punkt, aby zobaczyć trasę</span>
              </div>
              {sortedPointsWithDistance.slice(0, 30).map((item) => (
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
      )}

      {/* Modal informacji o bazie danych */}
      <DatabaseInfoModal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        manifest={manifest}
      />

      {/* Toast powiadomień */}
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
      )}
    </div>
  );
};

export default App;
