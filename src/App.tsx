import React, { useState, useEffect, useMemo, useCallback, useRef, useDeferredValue } from 'react';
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
  QrCode,
  Copy,
  Crosshair,
  Heart,
  ChevronUp,
  RotateCcw,
  Sun,
  Moon,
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
  formatDistance,
} from './services/geolocation';
import { copyToClipboard, getFavoritePointIds } from './services/clipboard';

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
  includeCollectOnly: false,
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
  const [gpsPromptError, setGpsPromptError] = useState<string | null>(null);
  const [copiedNearest, setCopiedNearest] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const toggleDarkTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next);
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) metaTheme.setAttribute('content', next ? '#0F172A' : '#2563EB');
      }
      try {
        localStorage.setItem('nadajto_theme', next ? 'dark' : 'light');
      } catch {
        // Ignoruj brak localStorage
      }
      return next;
    });
  }, []);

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
        // Odrzucaj gruby szum sieciowy (np. BTS/Wi-Fi ±400m), gdy mamy już precyzyjny GPS
        if (prev.accuracy && prev.accuracy <= 35 && newLoc.accuracy > 80 && dist < newLoc.accuracy) {
          return prev;
        }
        // Zaktualizuj tylko przy realnym ruchu lub wyraźnie lepszej dokładności
        const betterAccuracy = newLoc.accuracy && (!prev.accuracy || newLoc.accuracy < prev.accuracy * 0.8);
        if (dist > 6 || betterAccuracy) {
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
        if (gpsPromptError) setGpsPromptError(null);
        else if (mobileFiltersOpen) setMobileFiltersOpen(false);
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
    gpsPromptError,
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
    setGpsPromptError(null);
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
      const msg = err instanceof Error ? err.message : 'Nie udało się pobrać lokalizacji GPS.';
      setGpsPromptError(msg);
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

  const defaultSendablePoints = useMemo(() => {
    const res: ParcelPoint[] = [];
    for (let i = 0; i < allPoints.length; i++) {
      if (allPoints[i].canSend) res.push(allPoints[i]);
    }
    return res;
  }, [allPoints]);

  const sendableTotalCount = defaultSendablePoints.length;

  const defaultGroupedIndex = useMemo(
    () => buildSpatialPointGroups(defaultSendablePoints),
    [defaultSendablePoints]
  );

  // Domyślnie wyświetlamy wyłącznie punkty umożliwiające nadanie przesyłki
  const filteredPoints = useMemo(() => {
    if (
      selectedCarriers.length === ALL_CARRIERS.length &&
      activeFeatureFilterCount === 0
    ) {
      return defaultSendablePoints;
    }

    const carrierAllowed: Record<CarrierId, boolean> = {
      inpost: false,
      dhl: false,
      orlen: false,
      dpd: false,
      gls: false,
      poczta: false,
    };
    for (let i = 0; i < selectedCarriers.length; i++) {
      carrierAllowed[selectedCarriers[i]] = true;
    }

    const includeCollectOnly = featureFilters.includeCollectOnly;
    const onlyAutomaty = featureFilters.onlyAutomaty;
    const onlyPunkty = featureFilters.onlyPunkty;
    const onlyPlacowki = featureFilters.onlyPlacowki;
    const anyKindSelected = onlyAutomaty || onlyPunkty || onlyPlacowki;
    const only247 = featureFilters.only247;
    const onlyCard = featureFilters.onlyCard;
    const onlyLabelFree = featureFilters.onlyLabelFree;
    const onlyFavorites = featureFilters.onlyFavorites;

    const result: ParcelPoint[] = [];
    for (let i = 0; i < allPoints.length; i++) {
      const point = allPoints[i];
      if (!carrierAllowed[point.carrier]) continue;
      if (!includeCollectOnly && !point.canSend) continue;

      if (anyKindSelected) {
        const matchesKind =
          (onlyAutomaty && point.kind === 'automat') ||
          (onlyPunkty && point.kind === 'punkt_partnerski') ||
          (onlyPlacowki && point.kind === 'placowka_pocztowa');
        if (!matchesKind) continue;
      }

      if (only247 && !point.is247) continue;
      if (onlyCard && !point.cardPayment) continue;
      if (onlyLabelFree && !point.labelFree) continue;
      if (onlyFavorites && !favoriteIdSet.has(point.id)) continue;
      result.push(point);
    }
    return result;
  }, [
    allPoints,
    defaultSendablePoints,
    selectedCarriers,
    activeFeatureFilterCount,
    featureFilters,
    favoriteIdSet,
  ]);

  // Odkładamy ciężką przebudowę warstw mapy na niski priorytet Reacta,
  // aby przyciski filtrów i animacje reagowały natychmiast (0 ms zacięcia).
  const deferredFilteredPoints = useDeferredValue(filteredPoints);

  const groupedIndex = useMemo(() => {
    if (deferredFilteredPoints === defaultSendablePoints) {
      return defaultGroupedIndex;
    }
    return buildSpatialPointGroups(deferredFilteredPoints);
  }, [deferredFilteredPoints, defaultSendablePoints, defaultGroupedIndex]);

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

    const cosLat = Math.cos((center.lat * Math.PI) / 180);

    if (sortBy === 'distance') {
      const withApprox = candidates.map((point) => {
        const dLat = point.lat - center.lat;
        const dLng = (point.lng - center.lng) * cosLat;
        return { point, distSq: dLat * dLat + dLng * dLng };
      });
      withApprox.sort((a, b) => a.distSq - b.distSq);
      return withApprox.slice(0, 120).map(({ point }) => ({
        point,
        distanceKm: calculateDistanceKm(center.lat, center.lng, point.lat, point.lng),
      }));
    }

    const sortedCandidates = [...candidates];
    if (sortBy === 'name') {
      sortedCandidates.sort((a, b) => a.name.localeCompare(b.name, 'pl'));
    } else if (sortBy === 'carrier') {
      sortedCandidates.sort((a, b) => a.carrier.localeCompare(b.carrier));
    }

    return sortedCandidates.slice(0, 120).map((point) => ({
      point,
      distanceKm: calculateDistanceKm(center.lat, center.lng, point.lat, point.lng),
    }));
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

  const nearestItem = sortedPointsWithDistance[0] ?? null;

  const handleCopyNearestCode = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!nearestItem) return;
      const code = nearestItem.point.code;
      if (copyToClipboard(code)) {
        setCopiedNearest(true);
        setToastMessage(`Skopiowano kod ${CARRIER_CONFIG[nearestItem.point.carrier].shortName}: ${code}`);
        setTimeout(() => setCopiedNearest(false), 1800);
      }
    },
    [nearestItem]
  );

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
    <div className="relative w-full h-[100dvh] overflow-hidden flex bg-slate-100 dark:bg-slate-950 text-zinc-900 dark:text-slate-100 font-sans">
      {/* 1. DESKTOP: Stały / zwijany lewy panel boczny */}
      <aside
        aria-label="Panel wyszukiwania i listy punktów"
        className={`hidden md:flex flex-col z-20 bg-white dark:bg-slate-900 border-r border-slate-200/90 dark:border-slate-800 shadow-[4px_0_24px_rgba(15,23,42,0.06)] dark:shadow-[4px_0_24px_rgba(0,0,0,0.45)] transition-all duration-300 ease-in-out shrink-0 ${
          sidebarOpen
            ? 'w-[395px] lg:w-[420px] xl:w-[440px]'
            : 'w-0 -translate-x-full overflow-hidden border-r-0'
        }`}
      >
        {/* Górna belka panelu z logo, wyborem miasta i przyciskami narzędzi */}
        <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt=""
              aria-hidden="true"
              className="w-9 h-9 rounded-xl shrink-0 select-none"
            />
            <span className="font-bold text-base tracking-tight text-slate-900 dark:text-slate-100 truncate">
              Nadaj<span className="text-blue-600 dark:text-blue-400">.to</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Selektor miejscowości (Desktop) */}
            <div ref={cityDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setCityDropdownOpen((prev) => !prev)}
                aria-label={`Wybrana miejscowość: ${currentCityName}`}
                aria-expanded={cityDropdownOpen}
                className="flex items-center gap-1 px-2.5 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <span className="max-w-[92px] truncate">{currentCityName}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              </button>

              {cityDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-44 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 py-1 z-50 text-xs">
                  {POPULAR_CITIES.map((city) => (
                    <button
                      key={city.name}
                      type="button"
                      onClick={() => handleSelectCoordinates(city.lat, city.lng, city.name, city.zoom)}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-500/15 hover:text-blue-700 dark:hover:text-blue-300 font-medium text-slate-700 dark:text-slate-200 transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span>{city.name}</span>
                      {currentCityName === city.name && (
                        <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleDarkTheme}
              aria-label={isDark ? 'Przełącz na jasny motyw' : 'Przełącz na ciemny motyw'}
              title={isDark ? 'Jasny motyw' : 'Ciemny motyw'}
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setInfoModalOpen(true)}
              aria-label="Informacje o danych i źródłach"
              title="Informacje o danych"
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Info className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Zwiń panel boczny"
              title="Zwiń panel boczny"
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Zawartość panelu bocznego */}
        {selectedPoint ? (
          <div className="flex-1 overflow-y-auto overscroll-contain thin-scrollbar p-4 bg-slate-50/40 dark:bg-slate-950/50">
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
            <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/70 space-y-3.5 shrink-0">
              <SearchBar
                onSelectCoordinates={handleSelectCoordinates}
                onLocateUser={handleLocateUser}
                isLocating={isLocating}
                points={allPoints}
                onSelectPoint={handleSelectPointFromSearch}
                onNotify={setToastMessage}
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
            <div className="px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs shrink-0">
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-[13px] tabular-nums">
                {userLocation ? 'Najbliższe punkty' : 'Punkty nadania'} ({sortedPointsWithDistance.length.toLocaleString('pl-PL')})
              </span>

              <div ref={desktopSortRef} className="relative">
                <button
                  type="button"
                  onClick={() => setDesktopSortOpen((prev) => !prev)}
                  aria-expanded={desktopSortOpen}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  <ArrowUpDown className="w-3 h-3 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                  <span>{sortLabel}</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" aria-hidden="true" />
                </button>

                {desktopSortOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-36 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 py-1 z-50 text-xs">
                    {(['distance', 'name', 'carrier'] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setSortBy(option);
                          setDesktopSortOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-500/15 hover:text-blue-700 dark:hover:text-blue-300 font-medium text-slate-700 dark:text-slate-200 flex items-center justify-between cursor-pointer"
                      >
                        <span>
                          {option === 'distance'
                            ? 'Najbliżej'
                            : option === 'name'
                            ? 'Nazwa A–Z'
                            : 'Przewoźnik'}
                        </span>
                        {sortBy === option && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Lista punktów */}
            <div className="flex-1 overflow-y-auto overscroll-contain thin-scrollbar p-3 space-y-2 bg-slate-50/30 dark:bg-slate-950/40">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-14 gap-2.5 text-slate-400">
                  <Loader2 className="w-7 h-7 animate-spin text-blue-600 dark:text-blue-400" />
                  <span className="text-xs font-medium">Ładowanie punktów...</span>
                </div>
              ) : sortedPointsWithDistance.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 gap-2 text-center px-4">
                  <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">Brak punktów</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Zmień aktywne filtry.</p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-2 h-9 px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Zresetuj filtry
                  </button>
                </div>
              ) : (
                <>
                  {!userLocation && (
                    <div className="px-3 py-2.5 rounded-xl bg-blue-50/75 dark:bg-blue-500/15 border border-blue-200/75 dark:border-blue-500/30 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-200 leading-snug">
                        Pokaż punkty najbliżej Ciebie
                      </span>
                      <button
                        type="button"
                        onClick={handleLocateUser}
                        disabled={isLocating}
                        className="press-control shrink-0 h-8 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Blisko mnie</span>
                      </button>
                    </div>
                  )}
                  {sortedPointsWithDistance.slice(0, 80).map((item) => (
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
                </>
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
                className="w-11 h-11 rounded-xl bg-white/97 dark:bg-slate-900/95 backdrop-blur-md hover:bg-white dark:hover:bg-slate-800 border border-slate-200/90 dark:border-slate-700/85 shadow-md text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <PanelLeftOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              </button>
              <div className="flex-1 min-w-0">
                <SearchBar
                  floating
                  onSelectCoordinates={handleSelectCoordinates}
                  onLocateUser={handleLocateUser}
                  isLocating={isLocating}
                  points={allPoints}
                  onSelectPoint={handleSelectPointFromSearch}
                  onNotify={setToastMessage}
                />
              </div>
            </div>

            {selectedPoint && (
              <div className="pointer-events-auto max-h-[calc(100dvh-96px)] overflow-y-auto overscroll-contain thin-scrollbar rounded-2xl shadow-xl">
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
              onNotify={setToastMessage}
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
                className={`relative flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border shadow-xs transition-colors ${
                  activeFeatureFilterCount > 0
                    ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/40'
                    : 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700/80 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Filtry</span>
                {activeFeatureFilterCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[11px] font-semibold bg-blue-200/70 dark:bg-blue-500/30 text-blue-800 dark:text-blue-200 leading-tight">
                    {activeFeatureFilterCount}
                  </span>
                )}
              </button>

              {/* Kompaktowy selektor miasta */}
              <button
                type="button"
                onClick={() => setMobileCityModalOpen(true)}
                aria-label={`Wybrana miejscowość: ${currentCityName}`}
                className="flex items-center gap-1 h-9 px-3 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-xs text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer hover:bg-white dark:hover:bg-slate-800"
              >
                <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span className="max-w-[90px] truncate">{currentCityName}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              </button>

              {/* Przełącznik ciemnego motywu (Mobile) */}
              <button
                type="button"
                onClick={toggleDarkTheme}
                aria-label={isDark ? 'Przełącz na jasny motyw' : 'Przełącz na ciemny motyw'}
                title={isDark ? 'Jasny motyw' : 'Ciemny motyw'}
                className="flex items-center justify-center w-9 h-9 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-xs text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer hover:bg-white dark:hover:bg-slate-800"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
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
                className={`flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border shadow-xs transition-colors ${
                  featureFilters.only247
                    ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/40'
                    : 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700/80'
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
                className={`flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border shadow-xs transition-colors ${
                  featureFilters.onlyAutomaty
                    ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/40'
                    : 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700/80'
                }`}
              >
                <Package className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Automaty</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFeatureFilters((prev) => ({ ...prev, onlyLabelFree: !prev.onlyLabelFree }))
                }
                aria-pressed={featureFilters.onlyLabelFree}
                className={`flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border shadow-xs transition-colors ${
                  featureFilters.onlyLabelFree
                    ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/40'
                    : 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700/80'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Bez etykiety</span>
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
          isDark={isDark}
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
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                    <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0" />
                    <span>Wspólny punkt · {selectedCarrierCount} sieci</span>
                  </span>
                ) : (
                  <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 truncate">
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
                className="hit-expand w-9 h-9 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : mobileTab === 'favorites' ? (
            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Heart className="w-4 h-4 fill-rose-500 text-rose-500 shrink-0" aria-hidden="true" />
                <span className="font-semibold text-slate-900 dark:text-slate-100 text-[13px] truncate tabular-nums">
                  Ulubione ({favoritePointsWithDistance.length})
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleMobileTabChange('map');
                }}
                className="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
              >
                Wróć do mapy
              </button>
            </div>
          ) : bottomSheetState === 'collapsed' ? (
            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                {userLocation && nearestItem ? (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-[13px] shrink-0">
                      {nearestItem.point.code}
                    </span>
                    {nearestItem.distanceKm !== undefined && (
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate tabular-nums">
                        · {formatDistance(nearestItem.distanceKm)}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="font-semibold text-slate-900 dark:text-slate-100 text-[13px] truncate">
                    Punkty nadania
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                {userLocation && nearestItem ? (
                  <button
                    type="button"
                    onClick={handleCopyNearestCode}
                    aria-label={`Kopiuj kod najbliższego punktu ${nearestItem.point.code}`}
                    className={`press-control inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      copiedNearest
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {copiedNearest ? (
                      <span key="nearest-ok" className="inline-flex items-center gap-1 copy-check-pop">
                        <Check className="w-3.5 h-3.5 stroke-[2.25]" aria-hidden="true" />
                        <span>Gotowe</span>
                      </span>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Kopiuj</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleLocateUser}
                    disabled={isLocating}
                    className="press-control inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Blisko mnie</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleSheetStateChange('half')}
                  className="press-control inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-semibold cursor-pointer"
                >
                  <span>Lista</span>
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="font-semibold text-slate-900 dark:text-slate-100 text-[13px] truncate tabular-nums">
                  {userLocation ? 'W pobliżu' : 'Punkty nadania'} ({sortedPointsWithDistance.length.toLocaleString('pl-PL')})
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                {bottomSheetState === 'full' && (
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(true)}
                    aria-label="Otwórz filtry"
                    className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      hasAnyActiveFilters
                        ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/40'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-transparent hover:bg-slate-200/70 dark:hover:bg-slate-700'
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
                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <ArrowUpDown className="w-3 h-3 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    <span>{sortLabel}</span>
                  </button>

                  {mobileSortOpen && (
                    <div className="absolute right-0 top-full mt-1.5 w-36 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 py-1 z-50 text-xs">
                      {(['distance', 'name', 'carrier'] as const).map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => {
                            setSortBy(option);
                            setMobileSortOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-500/15 hover:text-blue-700 dark:hover:text-blue-300 font-medium text-slate-700 dark:text-slate-200 flex items-center justify-between cursor-pointer"
                        >
                          <span>
                            {option === 'distance'
                              ? 'Najbliżej'
                              : option === 'name'
                              ? 'Nazwa A–Z'
                              : 'Przewoźnik'}
                          </span>
                          {sortBy === option && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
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
            onClose={handleCloseSelectedPoint}
            onNotify={setToastMessage}
            isFavorite={favoriteIdSet.has(selectedPoint.id)}
            onFavoriteChange={handleRefreshFavorites}
            isMobileModal={true}
          />
        ) : mobileTab === 'favorites' ? (
          favoritePointsWithDistance.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center gap-2">
              <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-500 dark:text-rose-400 flex items-center justify-center">
                <Heart className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">Brak ulubionych</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                Zapisuj punkty sercem, aby mieć je pod ręką.
              </p>
              <button
                type="button"
                onClick={() => handleMobileTabChange('map')}
                className="mt-1.5 h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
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
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin text-blue-600 dark:text-blue-400" />
            <span className="text-xs font-medium">Ładowanie punktów...</span>
          </div>
        ) : sortedPointsWithDistance.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-center px-4">
            <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">Brak punktów</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Zmień aktywne filtry.</p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-1.5 inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Zresetuj filtry</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2 pt-1">
            {!userLocation && (
              <div className="px-3 py-2.5 rounded-xl bg-blue-50/75 dark:bg-blue-500/15 border border-blue-200/75 dark:border-blue-500/30 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200 leading-snug">
                  Włącz lokalizację, by znaleźć najbliższe
                </span>
                <button
                  type="button"
                  onClick={handleLocateUser}
                  disabled={isLocating}
                  className="press-control shrink-0 h-8 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Blisko mnie</span>
                </button>
              </div>
            )}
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
          className="md:hidden fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-full bg-white dark:bg-slate-900 rounded-t-2xl max-h-[86dvh] flex flex-col shadow-2xl border-t border-slate-200 dark:border-slate-800 pb-[max(1rem,env(safe-area-inset-bottom,0px))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-2.5 pb-3 border-b border-slate-100 dark:border-slate-800 flex flex-col items-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mb-2.5" />
              <div className="w-full flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Filtry</h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Zamknij filtry"
                  className="touch-target w-11 h-11 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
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

            <div className="px-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2.5 shrink-0">
              {hasAnyActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="touch-target h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[13px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Wyczyść
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 touch-target h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm cursor-pointer tabular-nums"
              >
                Pokaż ({filteredPoints.length.toLocaleString('pl-PL')})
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
          className="md:hidden fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end"
          onClick={() => setMobileCityModalOpen(false)}
        >
          <div
            className="w-full bg-white dark:bg-slate-900 rounded-t-2xl max-h-[75dvh] flex flex-col shadow-2xl border-t border-slate-200 dark:border-slate-800 pb-[max(1rem,env(safe-area-inset-bottom,0px))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-2.5 pb-3 border-b border-slate-100 dark:border-slate-800 flex flex-col items-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mb-2.5" />
              <div className="w-full flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Wybierz miasto</h2>
                <button
                  type="button"
                  onClick={() => setMobileCityModalOpen(false)}
                  aria-label="Zamknij wybór miasta"
                  className="touch-target w-11 h-11 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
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
                    className={`touch-target h-11 px-3.5 rounded-xl text-[13px] border flex items-center justify-between cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-500/40 font-semibold'
                        : 'bg-slate-50/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{city.name}</span>
                    {isActive && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 7. Komunikat na środku ekranu przy problemie z odczytem GPS */}
      {gpsPromptError && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gps-prompt-title"
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setGpsPromptError(null)}
        >
          <div
            className="point-reveal w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 p-5 text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200/80 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Crosshair className="w-6 h-6" aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <h2 id="gps-prompt-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                Włącz GPS w urządzeniu
              </h2>
              <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {gpsPromptError}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Włącz lokalizację (GPS) i zezwól przeglądarce na dostęp, aby szybko znaleźć najbliższy punkt nadania.
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setGpsPromptError(null)}
                className="flex-1 touch-target h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[13px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                Zamknij
              </button>
              <button
                type="button"
                onClick={() => {
                  setGpsPromptError(null);
                  handleLocateUser();
                }}
                className="flex-1 press-control touch-target h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold shadow-sm transition-colors cursor-pointer"
              >
                Spróbuj ponownie
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal informacji o bazie danych */}
      <DatabaseInfoModal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        manifest={manifest}
        sendableCount={sendableTotalCount}
      />
    </div>
  );
};

export default App;
