import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  MapPin,
  ChevronDown,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  Crosshair,
  Loader2,
  ArrowUpDown,
  Check,
  X,
} from 'lucide-react';
import { MapView } from './components/MapView';
import { SearchBar } from './components/SearchBar';
import { CarrierFilterChips } from './components/CarrierFilterChips';
import { FilterState } from './components/FeatureFilterChips';
import { PointCard } from './components/PointCard';
import { PointListItem } from './components/PointListItem';
import { BottomSheet, SheetState } from './components/BottomSheet';
import { BottomNav, MobileTab } from './components/BottomNav';
import { DatabaseInfoModal } from './components/DatabaseInfoModal';
import { Toast } from './components/Toast';

import { ParcelPoint, CarrierId, MetaManifest } from './types/parcel';
import { parcelDataLoader } from './services/dataLoader';
import {
  getSafeGeolocation,
  saveCachedUserLocation,
  getCachedUserLocation,
  watchUserLocation,
  calculateDistanceKm,
} from './services/geolocation';
import { getFavoritePointIds, toggleFavoritePoint } from './services/clipboard';

const POPULAR_CITIES = [
  { name: 'Cała Polska', lat: 52.0693, lng: 19.4803, zoom: 6.2 },
  { name: 'Warszawa', lat: 52.2297, lng: 21.0122, zoom: 13 },
  { name: 'Kraków', lat: 50.0647, lng: 19.9450, zoom: 13 },
  { name: 'Katowice', lat: 50.2649, lng: 19.0238, zoom: 13 },
  { name: 'Gdańsk', lat: 54.3520, lng: 18.6466, zoom: 13 },
  { name: 'Wrocław', lat: 51.1079, lng: 17.0385, zoom: 13 },
  { name: 'Poznań', lat: 52.4064, lng: 16.9252, zoom: 13 },
  { name: 'Łódź', lat: 51.7592, lng: 19.4560, zoom: 13 },
];

export const App: React.FC = () => {
  // Stan danych punktów
  const [allPoints, setAllPoints] = useState<ParcelPoint[]>([]);
  const [manifest, setManifest] = useState<MetaManifest | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<ParcelPoint | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [cameraTarget, setCameraTarget] = useState<{ lat: number; lng: number; zoom?: number; timestamp: number } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);

  // Stan filtrów
  const [selectedCarriers, setSelectedCarriers] = useState<CarrierId[]>([
    'inpost',
    'dhl',
    'orlen',
    'dpd',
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

  // Ulubione punkty
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  // Interfejs i panele
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'distance' | 'name' | 'carrier'>('distance');
  const [bottomSheetState, setBottomSheetState] = useState<SheetState>('half');
  const [mobileTab, setMobileTab] = useState<MobileTab>('map');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const cityDropdownRef = useRef<HTMLDivElement>(null);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  // Zamykanie dropdownów po kliknięciu poza nimi
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target as Node)) {
        setCityDropdownOpen(false);
      }
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(e.target as Node)) {
        setSortDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Inicjalizacja danych i lokalizacji startowej
  useEffect(() => {
    setFavoriteIds(getFavoritePointIds());

    // 1. Sprawdź zapisaną wcześniej lokalizację dla natychmiastowego startu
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

  // Skrót klawisza Escape do zamykania modali i szczegółów
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedPoint) setSelectedPoint(null);
        if (infoModalOpen) setInfoModalOpen(false);
        if (cityDropdownOpen) setCityDropdownOpen(false);
        if (sortDropdownOpen) setSortDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedPoint, infoModalOpen, cityDropdownOpen, sortDropdownOpen]);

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

  // Wybór współrzędnych z wyszukiwarki lub selektora miast
  const handleSelectCoordinates = (lat: number, lng: number, label: string, zoom = 15) => {
    setUserLocation({ lat, lng, accuracy: 15 });
    saveCachedUserLocation(lat, lng, 15);
    setCameraTarget({ lat, lng, zoom, timestamp: Date.now() });
    setToastMessage(`Przeniesiono do: ${label}`);
    setBottomSheetState('half');
    setCityDropdownOpen(false);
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

  // Bezpośrednie, natychmiastowe O(1) obliczenie dystansu dla wybranego punktu
  const selectedPointDistanceKm = useMemo(() => {
    if (!selectedPoint || !userLocation) return undefined;
    return calculateDistanceKm(userLocation.lat, userLocation.lng, selectedPoint.lat, selectedPoint.lng);
  }, [selectedPoint, userLocation]);

  // Błyskawiczne sortowanie przestrzenne punktów najbliżej użytkownika/widoku
  // Wykorzystuje wstępną selekcję Bounding Box (<2ms), co eliminuje blokowanie wątku głównego przy 154 000 punktów
  const sortedPointsWithDistance = useMemo<{ point: ParcelPoint; distanceKm?: number }[]>(() => {
    const center = userLocation || (selectedPoint ? { lat: selectedPoint.lat, lng: selectedPoint.lng } : null);

    if (!center) {
      // Gdy brak określonego centrum, pobieramy reprezentatywną próbkę pierwszych punktów
      const sample = filteredPoints.slice(0, 100).map((point) => ({ point, distanceKm: undefined }));
      if (sortBy === 'name') {
        sample.sort((a, b) => a.point.name.localeCompare(b.point.name, 'pl'));
      } else if (sortBy === 'carrier') {
        sample.sort((a, b) => a.point.carrier.localeCompare(b.point.carrier));
      }
      return sample;
    }

    // Wstępna selekcja przestrzenna (Bounding Box): promień ~35 km
    const latDelta = 0.32;
    const lngDelta = 0.48;
    let candidates: ParcelPoint[] = [];

    for (let i = 0; i < filteredPoints.length; i++) {
      const p = filteredPoints[i];
      if (
        Math.abs(p.lat - center.lat) <= latDelta &&
        Math.abs(p.lng - center.lng) <= lngDelta
      ) {
        candidates.push(p);
      }
    }

    // Jeśli w najbliższym promieniu jest mało punktów (np. tereny wiejskie), rozszerzamy do ~100 km
    if (candidates.length < 25) {
      candidates = [];
      const wideLat = 0.9;
      const wideLng = 1.4;
      for (let i = 0; i < filteredPoints.length; i++) {
        const p = filteredPoints[i];
        if (
          Math.abs(p.lat - center.lat) <= wideLat &&
          Math.abs(p.lng - center.lng) <= wideLng
        ) {
          candidates.push(p);
        }
      }
    }

    // W ostateczności (gdy nadal pusto, np. filtry wykluczyły okolicę)
    if (candidates.length === 0) {
      candidates = filteredPoints.slice(0, 50);
    }

    // Oblicz dokładny dystans Haversine tylko dla wyselekcjonowanych kandydatów
    const list: { point: ParcelPoint; distanceKm?: number }[] = candidates.map((point) => ({
      point,
      distanceKm: calculateDistanceKm(center.lat, center.lng, point.lat, point.lng),
    }));

    if (sortBy === 'distance') {
      list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    } else if (sortBy === 'name') {
      list.sort((a, b) => a.point.name.localeCompare(b.point.name, 'pl'));
    } else if (sortBy === 'carrier') {
      list.sort((a, b) => a.point.carrier.localeCompare(b.point.carrier));
    }

    return list;
  }, [filteredPoints, userLocation, selectedPoint, sortBy]);

  // Zwraca nazwę miejscowości dla nagłówka
  const currentCityName = useMemo(() => {
    if (selectedPoint?.city) return selectedPoint.city;
    if (sortedPointsWithDistance.length > 0 && sortedPointsWithDistance[0]?.point.city) {
      return sortedPointsWithDistance[0].point.city;
    }
    return 'Polska';
  }, [selectedPoint, sortedPointsWithDistance]);

  // Znajdź punkty pod tym samym adresem (dla wybranego punktu)
  const stackedPointsForSelected = useMemo(() => {
    if (!selectedPoint) return [];
    return allPoints.filter(
      (p) =>
        Math.abs(p.lat - selectedPoint.lat) < 0.0001 &&
        Math.abs(p.lng - selectedPoint.lng) < 0.0001
    );
  }, [selectedPoint, allPoints]);

  const handleSelectPoint = useCallback((point: ParcelPoint | null) => {
    setSelectedPoint(point);
    if (point) {
      setBottomSheetState('half');
    }
  }, []);

  const handleToggleFavoritePointId = (pointId: string) => {
    toggleFavoritePoint(pointId);
    setFavoriteIds(getFavoritePointIds());
    const isNowFav = getFavoritePointIds().includes(pointId);
    setToastMessage(isNowFav ? 'Dodano do ulubionych' : 'Usunięto z ulubionych');
  };

  // Obsługa zakładek dolnej nawigacji mobilnej (Mapa, Lista, Ulubione, Ustawienia)
  const handleMobileTabChange = (tab: MobileTab) => {
    setMobileTab(tab);
    if (tab === 'map') {
      if (bottomSheetState === 'full') {
        setBottomSheetState('half');
      }
    } else if (tab === 'list') {
      setSelectedPoint(null);
      setBottomSheetState('full');
    } else if (tab === 'favorites') {
      setSelectedPoint(null);
      setFeatureFilters((prev) => ({ ...prev, onlyFavorites: true }));
      setBottomSheetState('half');
      if (favoriteIds.length === 0) {
        setToastMessage('Brak ulubionych punktów. Zaznacz serce przy wybranym punkcie');
      } else {
        setToastMessage(`Wyświetlono ${favoriteIds.length} ulubionych punktów`);
      }
    } else if (tab === 'settings') {
      setInfoModalOpen(true);
    }
  };

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden flex flex-col bg-zinc-50 text-zinc-900 font-sans">
      {/* 1. Górny pasek nawigacyjny na komputerze (bez zbędnego logo, z zachowaniem selektora i narzędzi) */}
      <header className="hidden md:flex h-13 bg-white border-b border-zinc-200/90 px-4 items-center justify-between shrink-0 z-30 shadow-2xs">
        {/* Lewa strona: Opis bez zbędnego logo */}
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-600">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>Ogólnopolska mapa punktów nadania i odbioru paczek</span>
        </div>

        {/* Prawa strona: Selektor miejscowości (widoczny na telefonie i komputerze) + Ustawienia */}
        <div className="flex items-center gap-2">
          {/* Przycisk wyboru miejscowości z wysuwanym menu */}
          <div ref={cityDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setCityDropdownOpen(!cityDropdownOpen)}
              aria-label={`Wybrana miejscowość: ${currentCityName}`}
              aria-expanded={cityDropdownOpen}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs font-bold text-zinc-800 shadow-2xs transition-colors cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="max-w-[120px] truncate">{currentCityName}</span>
              <ChevronDown className="w-3 h-3 text-zinc-400 shrink-0" />
            </button>

            {/* Menu wyboru polskich miast */}
            {cityDropdownOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-44 bg-white rounded-2xl shadow-xl border border-zinc-200/90 py-1.5 z-50 text-xs animate-in fade-in-50 zoom-in-95 duration-100">
                <div className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                  Wybierz miasto
                </div>
                {POPULAR_CITIES.map((city) => (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => handleSelectCoordinates(city.lat, city.lng, city.name, city.zoom)}
                    className="w-full text-left px-3 py-2 hover:bg-blue-50 hover:text-blue-600 font-semibold text-zinc-700 transition-colors flex items-center justify-between cursor-pointer"
                  >
                    <span>{city.name}</span>
                    {currentCityName === city.name && (
                      <Check className="w-3.5 h-3.5 text-blue-600" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Przycisk informacji o bazie danych (Desktop) */}
          <button
            type="button"
            onClick={() => setInfoModalOpen(true)}
            aria-label="Informacje o danych i źródłach"
            title="Informacje o danych i źródłach"
            className="hidden sm:flex w-9 h-9 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 items-center justify-center transition-colors cursor-pointer"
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

      {/* 2. Główny obszar roboczy: Panel boczny (Desktop) + Mapa */}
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
                  selectedPointDistanceKm ??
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
              </div>

              {/* Pasek statusu wyników wyszukiwania */}
              <div className="px-5 py-2.5 bg-white border-b border-zinc-100 flex items-center justify-between text-xs text-zinc-600 shrink-0">
                <span className="font-extrabold text-zinc-900">
                  Znaleziono {sortedPointsWithDistance.length} punktów
                </span>
                <span className="text-[11px] font-semibold text-blue-600">
                  Sortowanie: Najbliżej
                </span>
              </div>

              {/* Przewijalna lista kart punktów */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-3 text-zinc-400">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                    <span className="text-xs font-semibold">Ładowanie ogólnopolskiej bazy punktów...</span>
                  </div>
                ) : sortedPointsWithDistance.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-2 text-center px-4">
                    <p className="text-sm font-bold text-zinc-800">Brak punktów spełniających wybrane kryteria</p>
                    <p className="text-xs text-zinc-500">Zmień filtry przewoźników lub rodzaj punktu, aby zobaczyć wyniki.</p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-3 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                      Zresetuj filtry
                    </button>
                  </div>
                ) : (
                  sortedPointsWithDistance.slice(0, 80).map((item) => (
                    <PointListItem
                      key={item.point.id}
                      point={item.point}
                      isSelected={false}
                      distanceKm={item.distanceKm}
                      onSelect={handleSelectPoint}
                      onNotify={setToastMessage}
                      showRouteButton={false}
                    />
                  ))
                )}
              </div>
            </div>
          )}
        </aside>

        {/* 3. Główny widok mapy (zawsze obecny w tle na telefonie) */}
        <main className="flex-1 w-full h-full relative">
          {/* Pływające wyszukiwanie u góry na telefonie — jeden wiersz: SearchBar + selektor miasta */}
          <div className="md:hidden absolute top-3 left-3 right-3 z-20 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-2">
              {/* SearchBar rozciągnięty na całą szerokość */}
              <div className="flex-1 min-w-0">
                <SearchBar
                  onSelectCoordinates={handleSelectCoordinates}
                  onLocateUser={handleLocateUser}
                  isLocating={isLocating}
                  points={allPoints}
                  onSelectPoint={handleSelectPoint}
                />
              </div>

              {/* Kompaktowy selektor miejscowości */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setCityDropdownOpen(!cityDropdownOpen)}
                  aria-label={`Wybrana miejscowość: ${currentCityName}`}
                  aria-expanded={cityDropdownOpen}
                  className="h-11 px-3 rounded-2xl bg-white/97 backdrop-blur-md border border-zinc-200/80 shadow-lg text-xs font-bold text-zinc-800 flex items-center gap-1 transition-colors cursor-pointer active:bg-zinc-50"
                >
                  <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="max-w-[62px] truncate">{currentCityName}</span>
                  <ChevronDown className="w-3 h-3 text-zinc-400 shrink-0" />
                </button>

                {/* Menu wyboru polskich miast */}
                {cityDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-44 bg-white rounded-2xl shadow-2xl border border-zinc-200/80 py-1.5 z-50 text-xs">
                    <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-400">
                      Wybierz miasto
                    </div>
                    {POPULAR_CITIES.map((city) => (
                      <button
                        key={city.name}
                        type="button"
                        onClick={() => handleSelectCoordinates(city.lat, city.lng, city.name, city.zoom)}
                        className="w-full text-left px-3 py-2.5 hover:bg-blue-50 hover:text-blue-600 font-semibold text-zinc-700 transition-colors flex items-center justify-between cursor-pointer active:bg-blue-50"
                      >
                        <span>{city.name}</span>
                        {currentCityName === city.name && (
                          <Check className="w-3.5 h-3.5 text-blue-600" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <MapView
            points={filteredPoints}
            selectedPoint={selectedPoint}
            onSelectPoint={handleSelectPoint}
            userLocation={userLocation}
            cameraTarget={cameraTarget}
            leftPadding={sidebarOpen ? 460 : 0}
            bottomPadding={
              bottomSheetState === 'collapsed'
                ? 140
                : bottomSheetState === 'half'
                ? 340
                : 480
            }
            isFavorite={selectedPoint ? favoriteIds.includes(selectedPoint.id) : false}
            onToggleFavorite={handleToggleFavoritePointId}
            onNotify={(msg) => setToastMessage(msg)}
          />

          {/* Pływający przycisk GPS na telefonie — zawsze powyżej bottom sheet */}
          <button
            type="button"
            onClick={handleLocateUser}
            disabled={isLocating}
            aria-label="Moja lokalizacja GPS"
            title="Moja lokalizacja GPS"
            className="md:hidden absolute right-3.5 z-20 w-12 h-12 bg-white/97 backdrop-blur-md active:bg-zinc-50 text-zinc-900 rounded-2xl shadow-xl border border-zinc-200/80 flex items-center justify-center transition-all cursor-pointer touch-target"
            style={{
              bottom: `calc(${
                bottomSheetState === 'collapsed' ? '80px' : bottomSheetState === 'half' ? '52dvh' : 'calc(100dvh - env(safe-area-inset-top, 44px) - 4rem)'
              } + 4rem + env(safe-area-inset-bottom, 0px) + 12px)`,
            }}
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

      {/* 4. Rozwijany dolny panel (Bottom Sheet) na telefonach */}
      <BottomSheet
        state={bottomSheetState}
        onChangeState={setBottomSheetState}
        headerContent={
          selectedPoint ? (
            <div className="w-full flex items-center justify-between gap-2">
              <span className="font-bold text-zinc-900 truncate text-[14px]">
                {selectedPoint.name}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPoint(null);
                }}
                aria-label="Zamknij szczegóły punktu"
                className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="w-full flex flex-col gap-2">
              {/* Wiersz 1: liczba punktów + sortowanie */}
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-900 text-[14px]">
                  Punkty ({sortedPointsWithDistance.length})
                </span>

                {/* Sortowanie */}
                <div ref={sortDropdownRef} className="relative">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSortDropdownOpen(!sortDropdownOpen);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 text-[11px] font-bold text-zinc-700 transition-colors cursor-pointer"
                  >
                    <ArrowUpDown className="w-3 h-3 text-zinc-500" />
                    <span>
                      {sortBy === 'distance'
                        ? 'Odległość'
                        : sortBy === 'name'
                        ? 'Nazwa A-Z'
                        : 'Przewoźnik'}
                    </span>
                    <ChevronDown className="w-3 h-3 text-zinc-400" />
                  </button>

                  {sortDropdownOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-0 bottom-full mb-1.5 w-36 bg-white rounded-xl shadow-xl border border-zinc-200/90 py-1 z-50 text-xs"
                    >
                      <button type="button" onClick={() => { setSortBy('distance'); setSortDropdownOpen(false); }} className="w-full text-left px-3 py-2 hover:bg-zinc-50 font-medium text-zinc-700 flex items-center justify-between cursor-pointer">
                        <span>Odległość</span>{sortBy === 'distance' && <Check className="w-3 h-3 text-blue-600" />}
                      </button>
                      <button type="button" onClick={() => { setSortBy('name'); setSortDropdownOpen(false); }} className="w-full text-left px-3 py-2 hover:bg-zinc-50 font-medium text-zinc-700 flex items-center justify-between cursor-pointer">
                        <span>Nazwa A-Z</span>{sortBy === 'name' && <Check className="w-3 h-3 text-blue-600" />}
                      </button>
                      <button type="button" onClick={() => { setSortBy('carrier'); setSortDropdownOpen(false); }} className="w-full text-left px-3 py-2 hover:bg-zinc-50 font-medium text-zinc-700 flex items-center justify-between cursor-pointer">
                        <span>Przewoźnik</span>{sortBy === 'carrier' && <Check className="w-3 h-3 text-blue-600" />}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Wiersz 2: Filtry przewoźników jako mini chipy (poziomy scroll) */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 pb-0.5" onClick={(e) => e.stopPropagation()}>
                <CarrierFilterChips
                  selectedCarriers={selectedCarriers}
                  onToggleCarrier={handleToggleCarrier}
                  onToggleAll={handleToggleAllCarriers}
                  compact
                />
              </div>
            </div>
          )
        }
      >
        {selectedPoint ? (
          <PointCard
            point={selectedPoint}
            stackedPoints={stackedPointsForSelected}
            distanceKm={
              selectedPointDistanceKm ??
              sortedPointsWithDistance.find((item) => item.point.id === selectedPoint.id)?.distanceKm
            }
            onSelectPoint={setSelectedPoint}
            onClose={() => setSelectedPoint(null)}
            onNotify={setToastMessage}
            isFavorite={favoriteIds.includes(selectedPoint.id)}
            onFavoriteChange={() => setFavoriteIds(getFavoritePointIds())}
            isMobileModal={true}
          />
        ) : (
          <div className="space-y-2.5 pt-1">
            {sortedPointsWithDistance.slice(0, 40).map((item) => (
              <PointListItem
                key={item.point.id}
                point={item.point}
                isSelected={false}
                distanceKm={item.distanceKm}
                onSelect={handleSelectPoint}
                onNotify={setToastMessage}
                showRouteButton={true}
              />
            ))}
          </div>
        )}
      </BottomSheet>

      {/* 5. Stała dolna nawigacja mobilna: Mapa, Lista, Ulubione, Ustawienia (zgodna z makietami) */}
      <BottomNav
        activeTab={mobileTab}
        onChangeTab={handleMobileTabChange}
        favoriteCount={favoriteIds.length}
      />

      {/* Modal informacji o bazie danych i ustawień */}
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
