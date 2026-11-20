import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  MapPin,
  Loader2,
  Navigation,
  Sparkles,
  Crosshair,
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
import { getFavoritePointIds } from './services/clipboard';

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

  // Filtry
  const [selectedCarriers, setSelectedCarriers] = useState<CarrierId[]>([
    'inpost',
    'dpd',
    'dhl',
    'gls',
    'poczta',
    'orlen',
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
        // Ciche przechwycenie w trybie automatycznym - użytkownik może w każdej chwili kliknąć przycisk GPS ręcznie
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
      // Wymuś najświeższy odczyt GPS z czujnika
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
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== carrier);
      }
      return [...prev, carrier];
    });
  };

  const handleToggleAllCarriers = () => {
    if (selectedCarriers.length === 6) {
      setSelectedCarriers(['inpost']);
    } else {
      setSelectedCarriers(['inpost', 'dpd', 'dhl', 'gls', 'poczta', 'orlen']);
    }
  };

  // Reset filtrów
  const handleResetFilters = () => {
    setSelectedCarriers(['inpost', 'dpd', 'dhl', 'gls', 'poczta', 'orlen']);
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
    const isCarrierFiltered = selectedCarriers.length < 6;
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

  // Sortowanie punktów po odległości z wykorzystaniem szybkiego indeksu przestrzennego
  const sortedPointsWithDistance = useMemo<Array<{ point: ParcelPoint; distanceKm?: number }>>(() => {
    const center = userLocation || (selectedPoint ? { lat: selectedPoint.lat, lng: selectedPoint.lng } : null);
    if (!center) {
      return filteredPoints.map((point) => ({ point, distanceKm: undefined }));
    }

    // Wykorzystaj indeks KDBush dla natychmiastowego znalezienia najbliższych 150 punktów
    const nearest = parcelDataLoader.findNearest(center.lat, center.lng, 150);
    const nearestFiltered = nearest.filter(({ point }) => {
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

    return nearestFiltered;
  }, [filteredPoints, userLocation, selectedPoint, selectedCarriers, featureFilters, favoriteIds]);

  // Wykrywanie punktów współlokalizowanych dla wybranego punktu z indeksu przestrzennego
  const stackedPointsForSelected = useMemo<ParcelPoint[]>(() => {
    if (!selectedPoint) return [];
    // W promieniu 25 metrów (0.025 km)
    const nearby = parcelDataLoader.findNearest(selectedPoint.lat, selectedPoint.lng, 15, 0.025);
    return nearby.map((n) => n.point);
  }, [selectedPoint]);

  const handleSelectPoint = useCallback((point: ParcelPoint | null) => {
    setSelectedPoint(point);
    if (point) {
      setBottomSheetState('half');
    } else {
      setBottomSheetState('collapsed');
    }
  }, []);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden flex flex-col bg-zinc-50 text-zinc-900 font-sans">
      {/* Pływająca wyspa nawigacji i filtrów dla urządzeń mobilnych (Apple Maps / Google Maps) */}
      <header className="md:hidden absolute top-0 left-0 right-0 z-30 p-2.5 pointer-events-none safe-top space-y-1.5">
        {/* Rząd 1: Wyszukiwarka + Przycisk Info */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="flex-1 shadow-md rounded-xl">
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
            className="w-10 h-10 bg-white/95 backdrop-blur-md hover:bg-white text-zinc-700 rounded-xl transition-all touch-target flex items-center justify-center shrink-0 border border-zinc-200/90 shadow-md cursor-pointer"
          >
            <Info className="w-4 h-4 text-zinc-600" />
          </button>
        </div>

        {/* Rząd 2: Pływający, lekki pasek szybkiego filtrowania */}
        <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <CarrierFilterChips
            selectedCarriers={selectedCarriers}
            onToggleCarrier={handleToggleCarrier}
            onToggleAll={handleToggleAllCarriers}
            carrierCounts={manifest?.carrierCounts}
            compact
          />
          <div className="w-px h-5 bg-zinc-300/80 shrink-0 mx-0.5" />
          <FeatureFilterChips
            filters={featureFilters}
            onChange={setFeatureFilters}
            onReset={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
            compact
          />
        </div>
      </header>

      {/* Główny układ desktopowy: stały panel boczny 400px + mapa */}
      <div className="flex-1 flex overflow-hidden relative">
        <aside
          className={`hidden md:flex flex-col z-20 bg-white border-r border-zinc-200/90 shadow-sm transition-all duration-300 ease-in-out ${
            sidebarOpen ? 'w-[400px]' : 'w-0 -translate-x-full'
          }`}
        >
          {/* Nagłówek panelu bocznego z autentyczną tożsamością */}
          <div className="p-3.5 px-4 border-b border-zinc-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center shadow-2xs shrink-0">
                <svg className="w-4 h-4 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14" />
                  <polyline points="3.29 7 12 12 20.71 7" />
                  <line x1="12" y1="22" x2="12" y2="12" />
                  <circle cx="18.5" cy="15.5" r="2.5" fill="#F59E0B" stroke="none" />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm font-bold tracking-tight text-zinc-900 leading-none">
                    PaczkoMapa
                  </h1>
                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-zinc-100 text-zinc-600 border border-zinc-200">PL</span>
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5 leading-none">
                  Wszystkie sieci paczkowe w Polsce
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setInfoModalOpen(true)}
                aria-label="O bazie danych"
                title="Informacje o danych i źródłach"
                className="p-1.5 text-zinc-500 hover:text-zinc-800 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                <Info className="w-4 h-4 text-zinc-600" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Zwiń panel boczny"
                className="p-1.5 text-zinc-500 hover:text-zinc-800 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Wyszukiwarka i filtry przypięte na górze */}
          <div className="p-3.5 px-4 border-b border-zinc-100 bg-zinc-50/60 space-y-3">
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
                <div className="text-center py-16 text-zinc-400 flex flex-col items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-zinc-600" />
                  <span className="text-xs">Wczytywanie bazy 154 190 punktów...</span>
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
                  {/* Inteligentna karta startowa, gdy lokalizacja nie jest jeszcze wybrana */}
                  {!userLocation && (
                    <div className="bg-gradient-to-br from-zinc-900 to-zinc-800 text-white p-3.5 rounded-2xl shadow-md space-y-2.5">
                      <div className="flex items-center gap-1.5 text-amber-400 text-[11px] font-bold uppercase tracking-wider">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Szybkie znajdowanie punktów</span>
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        Wpisz swój adres lub użyj GPS, aby błyskawicznie zobaczyć punkty najbliżej Ciebie i skopiować kod do Allegro / Vinted.
                      </p>
                      <button
                        type="button"
                        onClick={handleLocateUser}
                        disabled={isLocating}
                        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-zinc-950 font-bold text-xs rounded-xl transition-all shadow-xs cursor-pointer"
                      >
                        {isLocating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-950" />
                        ) : (
                          <Navigation className="w-3.5 h-3.5" />
                        )}
                        <span>Znajdź punkty wokół mnie (GPS)</span>
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-zinc-500 pb-0.5 px-0.5">
                    <span>
                      {userLocation ? (
                        <>
                          Najbliższe punkty: <strong className="text-zinc-900">{sortedPointsWithDistance.length}</strong>
                        </>
                      ) : (
                        <>
                          Wszystkie w Polsce: <strong className="text-zinc-900">{manifest ? manifest.totalPoints.toLocaleString('pl-PL') : '154 190'}</strong>
                        </>
                      )}
                    </span>
                    {userLocation && (
                      <span className="text-emerald-700 font-semibold flex items-center gap-1 text-[11px]">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Wg odległości
                      </span>
                    )}
                  </div>

                  {sortedPointsWithDistance.length === 0 ? (
                    <div className="text-center py-12 px-4 text-zinc-500 bg-zinc-50 rounded-2xl border border-zinc-200/70">
                      <MapPin className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                      <p className="font-semibold text-zinc-800 text-sm">Brak punktów spełniających kryteria</p>
                      <p className="text-xs text-zinc-500 mt-1">Zmień filtry lub wyszukaj inny adres.</p>
                      <button
                        onClick={handleResetFilters}
                        className="mt-3 px-3.5 py-1.5 bg-zinc-900 text-white rounded-lg text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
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
            className="hidden md:flex absolute top-4 left-4 z-20 p-2.5 bg-white text-zinc-800 rounded-xl shadow-md border border-zinc-200 hover:bg-zinc-50 transition-colors"
          >
            <PanelLeftOpen className="w-5 h-5 text-zinc-700" />
          </button>
        )}

        <main className="flex-1 w-full h-full relative">
          <MapView
            points={filteredPoints}
            selectedPoint={selectedPoint}
            onSelectPoint={handleSelectPoint}
            userLocation={userLocation}
            cameraTarget={cameraTarget}
            leftPadding={sidebarOpen ? 400 : 0}
            bottomPadding={bottomSheetState === 'half' ? 300 : bottomSheetState === 'full' ? 500 : 80}
          />

          {/* Pływający przycisk GPS na telefonie (wygodny pod kciukiem, powyżej kontrolek zoomu) */}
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
              <Crosshair className={`w-5 h-5 ${userLocation ? 'text-blue-600 fill-blue-600/20' : 'text-zinc-700'}`} />
            )}
          </button>
        </main>
      </div>

      {/* Dolny arkusz na urządzeniach mobilnych */}
      <BottomSheet
        state={bottomSheetState}
        onChangeState={setBottomSheetState}
        headerContent={
          selectedPoint ? (
            <span className="font-semibold text-zinc-900 truncate">
              {selectedPoint.name} ({selectedPoint.code})
            </span>
          ) : userLocation && sortedPointsWithDistance.length > 0 && sortedPointsWithDistance[0].distanceKm !== undefined ? (
            <span className="font-semibold text-zinc-900 flex items-center gap-1.5 truncate">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span>
                Najbliższy: {sortedPointsWithDistance[0].point.code} ({formatDistance(sortedPointsWithDistance[0].distanceKm)})
              </span>
            </span>
          ) : (
            <span className="font-semibold text-zinc-800">
              Punkty w Polsce ({filteredPoints.length.toLocaleString('pl-PL')})
            </span>
          )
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
          <div className="space-y-2">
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

      {/* Modal informacji o bazie danych */}
      <DatabaseInfoModal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        manifest={manifest}
      />

      {/* Powiadomienie Toast po skopiowaniu */}
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
      )}
    </div>
  );
};

export default App;

