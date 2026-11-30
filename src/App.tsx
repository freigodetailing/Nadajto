import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  MapPin,
  ChevronDown,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  Loader2,
  ArrowUpDown,
  Check,
  X,
  SlidersHorizontal,
  Clock,
  Package,
  Send,
  Heart,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import { MapView } from './components/MapView';
import { SearchBar } from './components/SearchBar';
import { CarrierFilterChips } from './components/CarrierFilterChips';
import { FeatureFilterChips, FilterState } from './components/FeatureFilterChips';
import { PointCard } from './components/PointCard';
import { PointListItem } from './components/PointListItem';
import { BottomSheet, SheetState } from './components/BottomSheet';
import { BottomNav, MobileTab } from './components/BottomNav';
import { DatabaseInfoModal } from './components/DatabaseInfoModal';
import { Toast } from './components/Toast';

import { ParcelPoint, CarrierId, CARRIER_CONFIG, MetaManifest } from './types/parcel';
import { parcelDataLoader } from './services/dataLoader';
import { buildSpatialPointGroups } from './services/pointGrouping';
import {
  getSafeGeolocation,
  saveCachedUserLocation,
  getCachedUserLocation,
  watchUserLocation,
  calculateDistanceKm,
} from './services/geolocation';
import { getFavoritePointIds } from './services/clipboard';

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

const ALL_CARRIERS: CarrierId[] = ['inpost', 'dhl', 'orlen', 'dpd', 'gls', 'poczta'];

const EMPTY_FEATURE_FILTERS: FilterState = {
  onlyCanSend: false,
  only247: false,
  onlyAutomaty: false,
  onlyPunkty: false,
  onlyPlacowki: false,
  onlyCard: false,
  onlyLabelFree: false,
  onlyFavorites: false,
};

export const App: React.FC = () => {
  // Stan danych punktów
  const [allPoints, setAllPoints] = useState<ParcelPoint[]>([]);
  const [manifest, setManifest] = useState<MetaManifest | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<ParcelPoint | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [cameraTarget, setCameraTarget] = useState<{ lat: number; lng: number; zoom?: number; timestamp: number } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);

  // Wykrywanie breakpointa desktop/mobile dla dokładnego centrowania mapy
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Stan filtrów
  const [selectedCarriers, setSelectedCarriers] = useState<CarrierId[]>(ALL_CARRIERS);
  const [featureFilters, setFeatureFilters] = useState<FilterState>(EMPTY_FEATURE_FILTERS);

  // Ulubione punkty
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  // Interfejs i panele
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileCityModalOpen, setMobileCityModalOpen] = useState(false);
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [desktopSortOpen, setDesktopSortOpen] = useState(false);
  const [mobileSortOpen, setMobileSortOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'distance' | 'name' | 'carrier'>('distance');
  const [bottomSheetState, setBottomSheetState] = useState<SheetState>('collapsed');
  const [mobileTab, setMobileTab] = useState<MobileTab>('map');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const cityDropdownRef = useRef<HTMLDivElement>(null);
  const desktopSortRef = useRef<HTMLDivElement>(null);
  const mobileSortRef = useRef<HTMLDivElement>(null);

  // Zamykanie dropdownów po kliknięciu poza nimi
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(target)) {
        setCityDropdownOpen(false);
      }
      if (desktopSortRef.current && !desktopSortRef.current.contains(target)) {
        setDesktopSortOpen(false);
      }
      if (mobileSortRef.current && !mobileSortRef.current.contains(target)) {
        setMobileSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Inicjalizacja danych i lokalizacji startowej
  useEffect(() => {
    setFavoriteIds(getFavoritePointIds());

    const cached = getCachedUserLocation();
    if (cached) {
      setUserLocation(cached);
      setCameraTarget({ lat: cached.lat, lng: cached.lng, zoom: 16, timestamp: Date.now() });
    }

    parcelDataLoader.init().then((pts) => {
      setAllPoints(pts);
      setManifest(parcelDataLoader.getManifest());
      setIsLoading(false);
    });

    let isMounted = true;
    const autoLocate = async () => {
      if (typeof navigator !== 'undefined' && 'permissions' in navigator && navigator.permissions?.query) {
        try {
          const perm = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
          if (perm.state === 'denied') return;
        } catch {
          // Ignore unsupported permissions API
        }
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
      } catch (err: unknown) {
        console.info('Auto-geolokalizacja w tle:', err);
      } finally {
        if (isMounted) setIsLocating(false);
      }
    };

    autoLocate();

    return () => {
      isMounted = false;
    };
  }, []);

  // Ciągła aktualizacja pozycji GPS podczas przemieszczania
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

  // Obsługa klawisza Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobileFiltersOpen) setMobileFiltersOpen(false);
        else if (mobileCityModalOpen) setMobileCityModalOpen(false);
        else if (infoModalOpen) setInfoModalOpen(false);
        else if (cityDropdownOpen) setCityDropdownOpen(false);
        else if (desktopSortOpen) setDesktopSortOpen(false);
        else if (mobileSortOpen) setMobileSortOpen(false);
        else if (selectedPoint) setSelectedPoint(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedPoint,
    infoModalOpen,
    cityDropdownOpen,
    desktopSortOpen,
    mobileSortOpen,
    mobileFiltersOpen,
    mobileCityModalOpen,
  ]);

  // Obsługa przycisku GPS: Moja lokalizacja
  const handleLocateUser = useCallback(async () => {
    setIsLocating(true);
    try {
      const loc = await getSafeGeolocation({ forceFresh: true });
      setUserLocation(loc);
      saveCachedUserLocation(loc.lat, loc.lng, loc.accuracy);
      setCameraTarget({ lat: loc.lat, lng: loc.lng, zoom: 16, timestamp: Date.now() });
      const accText = loc.accuracy ? ` (dokładność: ±${Math.round(loc.accuracy)} m)` : '';
      setToastMessage(`Ustalono Twoją lokalizację GPS${accText}`);
      if (bottomSheetState === 'full') {
        setBottomSheetState('collapsed');
        setMobileTab('map');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Nie udało się pobrać lokalizacji GPS';
      setToastMessage(msg);
    } finally {
      setIsLocating(false);
    }
  }, [bottomSheetState]);

  // Wybór współrzędnych z wyszukiwarki lub selektora miast
  const handleSelectCoordinates = useCallback((lat: number, lng: number, label: string, zoom = 15) => {
    setUserLocation({ lat, lng, accuracy: 15 });
    saveCachedUserLocation(lat, lng, 15);
    setCameraTarget({ lat, lng, zoom, timestamp: Date.now() });
    setToastMessage(`Przeniesiono do: ${label}`);
    setCityDropdownOpen(false);
    setMobileCityModalOpen(false);
    setSelectedPoint(null);
    setMobileTab('map');
    setBottomSheetState('collapsed');
  }, []);

  // Przełączanie filtrów przewoźników
  const handleToggleCarrier = useCallback((carrier: CarrierId) => {
    setSelectedCarriers((prev) => {
      if (prev.includes(carrier)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== carrier);
      }
      return [...prev, carrier];
    });
  }, []);

  const handleToggleAllCarriers = useCallback(() => {
    setSelectedCarriers((prev) => (prev.length === ALL_CARRIERS.length ? ['inpost'] : ALL_CARRIERS));
  }, []);

  const handleResetFilters = useCallback(() => {
    setSelectedCarriers(ALL_CARRIERS);
    setFeatureFilters(EMPTY_FEATURE_FILTERS);
    setToastMessage('Zresetowano wszystkie filtry');
  }, []);

  const activeFeatureFilterCount = useMemo(
    () => Object.values(featureFilters).filter(Boolean).length,
    [featureFilters]
  );

  const hasAnyActiveFilters =
    activeFeatureFilterCount > 0 || selectedCarriers.length < ALL_CARRIERS.length;

  const favoriteIdSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  // Filtrowanie punktów (typy punktów łączone logicznym LUB przy wyborze kilku)
  const filteredPoints = useMemo(() => {
    const anyKindSelected =
      featureFilters.onlyAutomaty || featureFilters.onlyPunkty || featureFilters.onlyPlacowki;

    return allPoints.filter((point) => {
      if (!selectedCarriers.includes(point.carrier)) return false;

      if (anyKindSelected) {
        const matchesKind =
          (featureFilters.onlyAutomaty && point.kind === 'automat') ||
          (featureFilters.onlyPunkty && point.kind === 'punkt_partnerski') ||
          (featureFilters.onlyPlacowki && point.kind === 'placowka_pocztowa');
        if (!matchesKind) return false;
      }

      if (featureFilters.onlyCanSend && !point.canSend) return false;
      if (featureFilters.only247 && !point.is247) return false;
      if (featureFilters.onlyCard && !point.cardPayment) return false;
      if (featureFilters.onlyLabelFree && !point.labelFree) return false;
      if (featureFilters.onlyFavorites && !favoriteIdSet.has(point.id)) return false;
      return true;
    });
  }, [allPoints, selectedCarriers, featureFilters, favoriteIdSet]);

  const groupedIndex = useMemo(
    () => buildSpatialPointGroups(filteredPoints),
    [filteredPoints]
  );

  const selectedPointDistanceKm = useMemo(() => {
    if (!selectedPoint || !userLocation) return undefined;
    return calculateDistanceKm(userLocation.lat, userLocation.lng, selectedPoint.lat, selectedPoint.lng);
  }, [selectedPoint, userLocation]);

  // Szybkie sortowanie przestrzenne punktów wokół użytkownika/centrum
  const sortedPointsWithDistance = useMemo<{ point: ParcelPoint; distanceKm?: number }[]>(() => {
    const center = userLocation || (selectedPoint ? { lat: selectedPoint.lat, lng: selectedPoint.lng } : null);

    if (!center) {
      const sample = filteredPoints.slice(0, 100).map((point) => ({ point, distanceKm: undefined }));
      if (sortBy === 'name') {
        sample.sort((a, b) => a.point.name.localeCompare(b.point.name, 'pl'));
      } else if (sortBy === 'carrier') {
        sample.sort((a, b) => a.point.carrier.localeCompare(b.point.carrier));
      }
      return sample;
    }

    const latDelta = 0.32;
    const lngDelta = 0.48;
    let candidates: ParcelPoint[] = [];

    for (let i = 0; i < filteredPoints.length; i++) {
      const p = filteredPoints[i];
      if (Math.abs(p.lat - center.lat) <= latDelta && Math.abs(p.lng - center.lng) <= lngDelta) {
        candidates.push(p);
      }
    }

    if (candidates.length < 25) {
      candidates = [];
      const wideLat = 0.9;
      const wideLng = 1.4;
      for (let i = 0; i < filteredPoints.length; i++) {
        const p = filteredPoints[i];
        if (Math.abs(p.lat - center.lat) <= wideLat && Math.abs(p.lng - center.lng) <= wideLng) {
          candidates.push(p);
        }
      }
    }

    if (candidates.length === 0) {
      candidates = filteredPoints.slice(0, 50);
    }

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

  // Lista ulubionych punktów do osobnej zakładki mobilnej
  const favoritePointsWithDistance = useMemo(() => {
    if (favoriteIds.length === 0) return [];
    const favSet = new Set(favoriteIds);
    const matches = allPoints.filter((p) => favSet.has(p.id));
    return matches
      .map((point) => ({
        point,
        distanceKm: userLocation
          ? calculateDistanceKm(userLocation.lat, userLocation.lng, point.lat, point.lng)
          : undefined,
      }))
      .sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
  }, [allPoints, favoriteIds, userLocation]);

  const currentCityName = useMemo(() => {
    if (selectedPoint?.city) return selectedPoint.city;
    if (sortedPointsWithDistance.length > 0 && sortedPointsWithDistance[0]?.point.city) {
      return sortedPointsWithDistance[0].point.city;
    }
    return 'Cała Polska';
  }, [selectedPoint, sortedPointsWithDistance]);

  const stackedPointsForSelected = useMemo(() => {
    if (!selectedPoint) return [];
    return groupedIndex.byPointId.get(selectedPoint.id) ?? [];
  }, [selectedPoint, groupedIndex]);

  const selectedCarrierCount = useMemo(() => {
    if (stackedPointsForSelected.length <= 1) return 1;
    return new Set(stackedPointsForSelected.map((p) => p.carrier)).size;
  }, [stackedPointsForSelected]);

  const handleCloseSelectedPoint = useCallback(() => {
    setSelectedPoint(null);
  }, []);

  const handleRefreshFavorites = useCallback(() => {
    setFavoriteIds(getFavoritePointIds());
  }, []);

  const handleSelectPoint = useCallback((point: ParcelPoint | null) => {
    setSelectedPoint(point);
    if (point) {
      setBottomSheetState('half');
      setMobileTab('map');
    }
  }, []);

  const handleSelectPointFromSearch = useCallback((point: ParcelPoint) => {
    setSelectedPoint(point);
    setCameraTarget({ lat: point.lat, lng: point.lng, zoom: 16, timestamp: Date.now() });
    setBottomSheetState('half');
    setMobileTab('map');
  }, []);

  const handleSheetStateChange = useCallback(
    (nextState: SheetState) => {
      setBottomSheetState(nextState);
      if (nextState === 'full' && !selectedPoint && mobileTab === 'map') {
        setMobileTab('list');
      } else if (nextState !== 'full' && mobileTab === 'list') {
        setMobileTab('map');
      }
    },
    [selectedPoint, mobileTab]
  );

  // Obsługa zakładek dolnej nawigacji mobilnej
  const handleMobileTabChange = (tab: MobileTab) => {
    if (tab === 'info') {
      setInfoModalOpen(true);
      return;
    }
    setMobileTab(tab);
    if (tab === 'map') {
      if (bottomSheetState === 'full') {
        setBottomSheetState(selectedPoint ? 'half' : 'collapsed');
      }
    } else if (tab === 'list') {
      setSelectedPoint(null);
      setBottomSheetState('full');
    } else if (tab === 'favorites') {
      setSelectedPoint(null);
      setBottomSheetState(favoritePointsWithDistance.length > 2 ? 'full' : 'half');
    }
  };

  const sortLabel =
    sortBy === 'distance' ? 'Najbliżej' : sortBy === 'name' ? 'Nazwa A–Z' : 'Przewoźnik';

  // Responsywny padding kamery MapLibre (brak błędnego leftPadding na telefonach!)
  const mapLeftPadding = isDesktop ? (sidebarOpen ? 420 : 24) : 16;
  const mapTopPadding = isDesktop ? 40 : 124;
  const mapBottomPadding = isDesktop
    ? 40
    : bottomSheetState === 'collapsed'
    ? 148
    : bottomSheetState === 'half'
    ? 340
    : 200;

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden flex bg-slate-100 text-zinc-900 font-sans">
      {/* 1. DESKTOP: Stały / zwijany lewy panel boczny */}
      <aside
        aria-label="Panel wyszukiwania i listy punktów"
        className={`hidden md:flex flex-col z-20 bg-white border-r border-slate-200/90 shadow-[4px_0_24px_rgba(15,23,42,0.06)] transition-all duration-300 ease-in-out shrink-0 ${
          sidebarOpen
            ? 'w-[395px] lg:w-[420px] xl:w-[440px]'
            : 'w-0 -translate-x-full overflow-hidden border-r-0'
        }`}
      >
        {/* Górna belka panelu z logo, wyborem miasta i przyciskami narzędzi */}
        <div className="px-4 py-3 border-b border-slate-200/80 flex items-center justify-between gap-2 bg-white shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <MapPin className="w-4.5 h-4.5 stroke-[2.25]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-sm tracking-tight text-zinc-950">PaczkoMapa</span>
                <span className="text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200/70 px-1.5 py-0.2 rounded-md">
                  PL
                </span>
              </div>
              <p className="text-[10.5px] text-zinc-500 font-medium truncate">
                6 sieci przewoźników w Polsce
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Selektor miejscowości (Desktop) */}
            <div ref={cityDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setCityDropdownOpen((prev) => !prev)}
                aria-label={`Wybrana miejscowość: ${currentCityName}`}
                aria-expanded={cityDropdownOpen}
                className="flex items-center gap-1 px-2.5 h-9 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-zinc-800 transition-colors cursor-pointer"
              >
                <span className="max-w-[92px] truncate">{currentCityName}</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
              </button>

              {cityDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-44 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-1.5 z-50 text-xs">
                  <div className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                    Przejdź do miasta
                  </div>
                  {POPULAR_CITIES.map((city) => (
                    <button
                      key={city.name}
                      type="button"
                      onClick={() => handleSelectCoordinates(city.lat, city.lng, city.name, city.zoom)}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 hover:text-blue-700 font-semibold text-zinc-700 transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span>{city.name}</span>
                      {currentCityName === city.name && (
                        <Check className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setInfoModalOpen(true)}
              aria-label="Informacje o danych i źródłach"
              title="Informacje o danych i źródłach"
              className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-zinc-600 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Info className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Zwiń panel boczny"
              title="Zwiń panel boczny"
              className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-zinc-600 flex items-center justify-center transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Zawartość panelu bocznego */}
        {selectedPoint ? (
          <div className="flex-1 overflow-y-auto overscroll-contain thin-scrollbar p-4 bg-slate-50/40">
            <PointCard
              point={selectedPoint}
              stackedPoints={stackedPointsForSelected}
              distanceKm={
                selectedPointDistanceKm ??
                sortedPointsWithDistance.find((item) => item.point.id === selectedPoint.id)?.distanceKm
              }
              onSelectPoint={setSelectedPoint}
              onClose={handleCloseSelectedPoint}
              onNotify={setToastMessage}
              isFavorite={favoriteIdSet.has(selectedPoint.id)}
              onFavoriteChange={handleRefreshFavorites}
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* Wyszukiwarka + filtry przypięte na górze */}
            <div className="p-4 border-b border-slate-200/80 bg-slate-50/60 space-y-3.5 shrink-0">
              <SearchBar
                onSelectCoordinates={handleSelectCoordinates}
                onLocateUser={handleLocateUser}
                isLocating={isLocating}
                points={allPoints}
                onSelectPoint={handleSelectPointFromSearch}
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
                hasActiveFilters={hasAnyActiveFilters}
                favoriteCount={favoriteIds.length}
                variant="pills"
              />
            </div>

            {/* Pasek wyników i sortowania */}
            <div className="px-4 py-2.5 bg-white border-b border-slate-100 flex items-center justify-between text-xs shrink-0">
              <span className="font-extrabold text-zinc-900 tabular-nums">
                Znaleziono {sortedPointsWithDistance.length} punktów
              </span>

              <div ref={desktopSortRef} className="relative">
                <button
                  type="button"
                  onClick={() => setDesktopSortOpen((prev) => !prev)}
                  aria-expanded={desktopSortOpen}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-[11px] font-bold text-zinc-700 transition-colors cursor-pointer"
                >
                  <ArrowUpDown className="w-3 h-3 text-zinc-500" aria-hidden="true" />
                  <span>{sortLabel}</span>
                  <ChevronDown className="w-3 h-3 text-zinc-400" aria-hidden="true" />
                </button>

                {desktopSortOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-36 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-1 z-50 text-xs">
                    {(['distance', 'name', 'carrier'] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setSortBy(option);
                          setDesktopSortOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-blue-50 hover:text-blue-700 font-semibold text-zinc-700 flex items-center justify-between cursor-pointer"
                      >
                        <span>
                          {option === 'distance'
                            ? 'Najbliżej'
                            : option === 'name'
                            ? 'Nazwa A–Z'
                            : 'Przewoźnik'}
                        </span>
                        {sortBy === option && <Check className="w-3.5 h-3.5 text-blue-600" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Lista punktów */}
            <div className="flex-1 overflow-y-auto overscroll-contain thin-scrollbar p-3 space-y-2 bg-slate-50/30">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-zinc-400">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                  <span className="text-xs font-semibold">Ładowanie bazy punktów...</span>
                </div>
              ) : sortedPointsWithDistance.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 gap-2 text-center px-4">
                  <p className="text-sm font-bold text-zinc-800">Brak punktów dla wybranych filtrów</p>
                  <p className="text-xs text-zinc-500">
                    Zmień przewoźników lub wyłącz część ograniczeń, aby zobaczyć punkty w okolicy.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs hover:bg-blue-700 transition-colors cursor-pointer"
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
                    isFavorite={favoriteIdSet.has(item.point.id)}
                  />
                ))
              )}
            </div>
          </div>
        )}
      </aside>

      {/* 2. GŁÓWNY OBSZAR MAPY */}
      <main className="flex-1 w-full h-full relative">
        {/* DESKTOP: Pływający pasek lewy górny, gdy panel boczny jest zwinięty */}
        {!sidebarOpen && (
          <div className="hidden md:flex flex-col gap-2.5 absolute top-3.5 left-3.5 z-20 w-[390px] max-w-[calc(100vw-220px)] pointer-events-none">
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Rozwiń panel boczny"
                title="Rozwiń panel boczny"
                className="w-12 h-12 rounded-2xl bg-white/97 backdrop-blur-md hover:bg-white border border-slate-200/90 shadow-[0_8px_28px_rgba(15,23,42,0.14)] text-zinc-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <PanelLeftOpen className="w-5 h-5 text-blue-600" aria-hidden="true" />
              </button>
              <div className="flex-1 min-w-0">
                <SearchBar
                  floating
                  onSelectCoordinates={handleSelectCoordinates}
                  onLocateUser={handleLocateUser}
                  isLocating={isLocating}
                  points={allPoints}
                  onSelectPoint={handleSelectPointFromSearch}
                />
              </div>
            </div>

            {selectedPoint && (
              <div className="pointer-events-auto max-h-[calc(100dvh-96px)] overflow-y-auto overscroll-contain thin-scrollbar rounded-3xl shadow-2xl">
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
            )}
          </div>
        )}

        {/* MOBILE: Górna pływająca wyspa (Wyszukiwarka + karuzela szybkich filtrów) */}
        <div className="md:hidden fixed top-0 left-0 right-0 z-20 pt-[max(env(safe-area-inset-top,0px),10px)] px-3 space-y-2 pointer-events-none">
          {/* Wiersz 1: Pływająca wyszukiwarka na całą szerokość (0 ścisku przy 320px) */}
          <div className="pointer-events-auto">
            <SearchBar
              floating
              onSelectCoordinates={handleSelectCoordinates}
              onLocateUser={handleLocateUser}
              isLocating={isLocating}
              points={allPoints}
              onSelectPoint={handleSelectPointFromSearch}
            />
          </div>

          {/* Wiersz 2: Pozioma karuzela szybkich chipów (ukrywana w pełnej liście, by oszczędzać miejsce) */}
          {bottomSheetState !== 'full' && (
            <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x-row py-1 px-0.5">
              {/* Przycisk Filtry */}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                aria-label="Otwórz filtry punktów"
                className={`relative flex items-center gap-1.5 h-10 px-3 rounded-2xl text-xs font-bold shrink-0 cursor-pointer border shadow-xs transition-colors ${
                  activeFeatureFilterCount > 0
                    ? 'bg-blue-50/95 text-blue-700 border-blue-200/90'
                    : 'bg-white/95 backdrop-blur-md text-slate-700 border-slate-200/80 hover:bg-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Filtry</span>
                {activeFeatureFilterCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-600 text-white leading-tight">
                    {activeFeatureFilterCount}
                  </span>
                )}
              </button>

              {/* Kompaktowy selektor miasta */}
              <button
                type="button"
                onClick={() => setMobileCityModalOpen(true)}
                aria-label={`Wybrana miejscowość: ${currentCityName}`}
                className="flex items-center gap-1 h-10 px-3 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-xs text-xs font-bold text-slate-700 shrink-0 cursor-pointer hover:bg-white"
              >
                <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" aria-hidden="true" />
                <span className="max-w-[90px] truncate">{currentCityName}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              </button>

              {/* Chipy przewoźników */}
              <CarrierFilterChips
                selectedCarriers={selectedCarriers}
                onToggleCarrier={handleToggleCarrier}
                onToggleAll={handleToggleAllCarriers}
                compact
              />

              {/* Szybkie przełączniki funkcji (łagodne pastelowe stany aktywne) */}
              <button
                type="button"
                onClick={() => setFeatureFilters((prev) => ({ ...prev, only247: !prev.only247 }))}
                aria-pressed={featureFilters.only247}
                className={`flex items-center gap-1.5 h-10 px-3 rounded-2xl text-xs font-bold shrink-0 cursor-pointer border shadow-xs transition-colors ${
                  featureFilters.only247
                    ? 'bg-blue-50/95 text-blue-700 border-blue-200/90'
                    : 'bg-white/95 backdrop-blur-md text-slate-700 border-slate-200/80'
                }`}
              >
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>24/7</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFeatureFilters((prev) => ({ ...prev, onlyAutomaty: !prev.onlyAutomaty }))
                }
                aria-pressed={featureFilters.onlyAutomaty}
                className={`flex items-center gap-1.5 h-10 px-3 rounded-2xl text-xs font-bold shrink-0 cursor-pointer border shadow-xs transition-colors ${
                  featureFilters.onlyAutomaty
                    ? 'bg-blue-50/95 text-blue-700 border-blue-200/90'
                    : 'bg-white/95 backdrop-blur-md text-slate-700 border-slate-200/80'
                }`}
              >
                <Package className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Automaty</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFeatureFilters((prev) => ({ ...prev, onlyCanSend: !prev.onlyCanSend }))
                }
                aria-pressed={featureFilters.onlyCanSend}
                className={`flex items-center gap-1.5 h-10 px-3 rounded-2xl text-xs font-bold shrink-0 cursor-pointer border shadow-xs transition-colors ${
                  featureFilters.onlyCanSend
                    ? 'bg-blue-50/95 text-blue-700 border-blue-200/90'
                    : 'bg-white/95 backdrop-blur-md text-slate-700 border-slate-200/80'
                }`}
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nadanie</span>
              </button>
            </div>
          )}
        </div>

        <MapView
          points={filteredPoints}
          groupedIndex={groupedIndex}
          selectedPoint={selectedPoint}
          onSelectPoint={handleSelectPoint}
          userLocation={userLocation}
          cameraTarget={cameraTarget}
          leftPadding={mapLeftPadding}
          topPadding={mapTopPadding}
          bottomPadding={mapBottomPadding}
          onLocateUser={handleLocateUser}
          isLocating={isLocating}
          mobileSheetState={bottomSheetState}
        />

        {/* Powiadomienia Toast zakotwiczone wewnątrz obszaru mapy (brak kolizji z panelem bocznym lub chipami) */}
        <Toast
          message={toastMessage}
          onClose={() => setToastMessage(null)}
          mobileSheetFull={bottomSheetState === 'full'}
        />
      </main>

      {/* 3. MOBILE: Jedwabisty, rozwijany Bottom Sheet */}
      <BottomSheet
        state={bottomSheetState}
        onChangeState={handleSheetStateChange}
        hasSelectedPoint={Boolean(selectedPoint)}
        headerContent={
          selectedPoint ? (
            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {selectedCarrierCount > 1 ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-700 truncate">
                    <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                    <span>Wspólny punkt · {selectedCarrierCount} sieci</span>
                  </span>
                ) : (
                  <span className="text-xs font-bold text-zinc-600 truncate">
                    {CARRIER_CONFIG[selectedPoint.carrier].shortName}
                    {selectedPoint.code ? ` · ${selectedPoint.code}` : ''}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseSelectedPoint();
                }}
                aria-label="Zamknij szczegóły punktu"
                className="hit-expand p-1.5 rounded-xl text-zinc-500 hover:text-zinc-800 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : mobileTab === 'favorites' ? (
            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Heart className="w-4 h-4 fill-rose-500 text-rose-500 shrink-0" aria-hidden="true" />
                <span className="font-extrabold text-zinc-900 text-sm truncate">
                  Ulubione punkty ({favoritePointsWithDistance.length})
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleMobileTabChange('map');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-zinc-700 cursor-pointer shrink-0"
              >
                Wróć do mapy
              </button>
            </div>
          ) : (
            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="font-extrabold text-zinc-900 text-[13.5px] truncate tabular-nums">
                  {bottomSheetState === 'collapsed'
                    ? `W pobliżu: ${sortedPointsWithDistance.length} pkt`
                    : `Punkty w pobliżu (${sortedPointsWithDistance.length})`}
                </span>
              </div>

              {bottomSheetState === 'collapsed' ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSheetStateChange('half');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-[11px] font-bold cursor-pointer shrink-0"
                >
                  <span>Lista</span>
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {bottomSheetState === 'full' && (
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(true)}
                      aria-label="Otwórz filtry"
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                        hasAnyActiveFilters
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-100 text-zinc-700 border-transparent'
                      }`}
                    >
                      <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                      <span>Filtry</span>
                    </button>
                  )}

                  <div ref={mobileSortRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setMobileSortOpen((prev) => !prev)}
                      aria-expanded={mobileSortOpen}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-[11px] font-bold text-zinc-700 transition-colors cursor-pointer"
                    >
                      <ArrowUpDown className="w-3 h-3 text-zinc-500" aria-hidden="true" />
                      <span>{sortLabel}</span>
                    </button>

                    {mobileSortOpen && (
                      <div className="absolute right-0 top-full mt-1.5 w-36 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-1 z-50 text-xs">
                        {(['distance', 'name', 'carrier'] as const).map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => {
                              setSortBy(option);
                              setMobileSortOpen(false);
                            }}
                            className="w-full text-left px-3 py-2.5 hover:bg-blue-50 font-semibold text-zinc-700 flex items-center justify-between cursor-pointer"
                          >
                            <span>
                              {option === 'distance'
                                ? 'Najbliżej'
                                : option === 'name'
                                ? 'Nazwa A–Z'
                                : 'Przewoźnik'}
                            </span>
                            {sortBy === option && <Check className="w-3.5 h-3.5 text-blue-600" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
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
            onClose={handleCloseSelectedPoint}
            onNotify={setToastMessage}
            isFavorite={favoriteIdSet.has(selectedPoint.id)}
            onFavoriteChange={handleRefreshFavorites}
            isMobileModal={true}
          />
        ) : mobileTab === 'favorites' ? (
          favoritePointsWithDistance.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center gap-2.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
                <Heart className="w-6 h-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-extrabold text-zinc-900">Brak zapisanych punktów</p>
              <p className="text-xs text-zinc-500 max-w-xs leading-relaxed">
                Kliknij ikonę serca przy dowolnym punkcie lub paczkomacie, aby mieć go zawsze pod ręką.
              </p>
              <button
                type="button"
                onClick={() => handleMobileTabChange('map')}
                className="mt-1 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                Przeglądaj mapę
              </button>
            </div>
          ) : (
            <div className="space-y-2 pt-1">
              {favoritePointsWithDistance.map((item) => (
                <PointListItem
                  key={item.point.id}
                  point={item.point}
                  isSelected={false}
                  distanceKm={item.distanceKm}
                  onSelect={handleSelectPointFromSearch}
                  onNotify={setToastMessage}
                  isFavorite={true}
                />
              ))}
            </div>
          )
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-zinc-400">
            <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
            <span className="text-xs font-semibold">Wczytywanie punktów...</span>
          </div>
        ) : sortedPointsWithDistance.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-center px-4">
            <p className="text-sm font-bold text-zinc-800">Brak punktów spełniających kryteria</p>
            <p className="text-xs text-zinc-500">Zmień filtry przewoźników lub ustawienia dostępności.</p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Zresetuj filtry</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2 pt-1">
            {sortedPointsWithDistance.slice(0, 40).map((item) => (
              <PointListItem
                key={item.point.id}
                point={item.point}
                isSelected={false}
                distanceKm={item.distanceKm}
                onSelect={handleSelectPoint}
                onNotify={setToastMessage}
                isFavorite={favoriteIdSet.has(item.point.id)}
              />
            ))}
          </div>
        )}
      </BottomSheet>

      {/* 4. MOBILE: Stała dolna nawigacja */}
      <BottomNav
        activeTab={mobileTab}
        onChangeTab={handleMobileTabChange}
        favoriteCount={favoriteIds.length}
      />

      {/* 5. MOBILE: Modal szczegółowych filtrów */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filtry punktów paczkowych"
          className="md:hidden fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-xs flex items-end"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl max-h-[86dvh] flex flex-col shadow-2xl border-t border-slate-200 pb-[max(1rem,env(safe-area-inset-bottom,0px))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex flex-col items-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-zinc-300 mb-3" />
              <div className="w-full flex items-center justify-between">
                <h2 className="text-base font-extrabold text-zinc-950">Filtry i przewoźnicy</h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Zamknij filtry"
                  className="touch-target w-11 h-11 rounded-xl text-zinc-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-5">
              <CarrierFilterChips
                selectedCarriers={selectedCarriers}
                onToggleCarrier={handleToggleCarrier}
                onToggleAll={handleToggleAllCarriers}
              />

              <FeatureFilterChips
                filters={featureFilters}
                onChange={setFeatureFilters}
                onReset={handleResetFilters}
                hasActiveFilters={hasAnyActiveFilters}
                favoriteCount={favoriteIds.length}
                variant="modal"
              />
            </div>

            <div className="px-5 pt-3 border-t border-slate-100 flex items-center gap-2.5 shrink-0">
              {hasAnyActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="touch-target px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-bold text-zinc-700 cursor-pointer"
                >
                  Wyczyść
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 touch-target py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md shadow-blue-600/25 cursor-pointer"
              >
                Pokaż punkty ({filteredPoints.length.toLocaleString('pl-PL')})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. MOBILE: Modal szybkiego wyboru miasta */}
      {mobileCityModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Wybierz miasto w Polsce"
          className="md:hidden fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-xs flex items-end"
          onClick={() => setMobileCityModalOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl max-h-[75dvh] flex flex-col shadow-2xl border-t border-slate-200 pb-[max(1rem,env(safe-area-inset-bottom,0px))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex flex-col items-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-zinc-300 mb-3" />
              <div className="w-full flex items-center justify-between">
                <h2 className="text-base font-extrabold text-zinc-950">Wybierz miasto</h2>
                <button
                  type="button"
                  onClick={() => setMobileCityModalOpen(false)}
                  aria-label="Zamknij wybór miasta"
                  className="touch-target w-11 h-11 rounded-xl text-zinc-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-3 grid grid-cols-2 gap-2">
              {POPULAR_CITIES.map((city) => {
                const isActive = currentCityName === city.name;
                return (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => handleSelectCoordinates(city.lat, city.lng, city.name, city.zoom)}
                    className={`touch-target px-3.5 py-3 rounded-2xl text-xs font-bold border flex items-center justify-between cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 text-zinc-800 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{city.name}</span>
                    {isActive && <Check className="w-4 h-4" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal informacji o bazie danych */}
      <DatabaseInfoModal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        manifest={manifest}
      />
    </div>
  );
};

export default App;
