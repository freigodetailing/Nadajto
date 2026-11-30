import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Crosshair, X, Loader2, Navigation, Copy, Check } from 'lucide-react';
import { searchAddressPhoton, GeocodingResult } from '../services/geocoding';
import { ParcelPoint, CARRIER_CONFIG } from '../types/parcel';
import { copyToClipboard } from '../services/clipboard';
import { CarrierBadge } from './CarrierBadge';

interface SearchBarProps {
  onSelectCoordinates: (lat: number, lng: number, label: string) => void;
  onLocateUser: () => void;
  isLocating: boolean;
  points: ParcelPoint[];
  onSelectPoint: (point: ParcelPoint) => void;
  onNotify?: (msg: string) => void;
  floating?: boolean;
}

const POPULAR_CITIES = [
  { name: 'Warszawa', lat: 52.2297, lng: 21.0122 },
  { name: 'Kraków', lat: 50.0647, lng: 19.9450 },
  { name: 'Katowice', lat: 50.2649, lng: 19.0238 },
  { name: 'Wrocław', lat: 51.1079, lng: 17.0385 },
  { name: 'Poznań', lat: 52.4064, lng: 16.9252 },
  { name: 'Gdańsk', lat: 54.3520, lng: 18.6466 },
  { name: 'Łódź', lat: 51.7592, lng: 19.4560 },
];

export const SearchBar: React.FC<SearchBarProps> = ({
  onSelectCoordinates,
  onLocateUser,
  isLocating,
  points,
  onSelectPoint,
  onNotify,
  floating = false,
}) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodingResult[]>([]);
  const [matchingPoints, setMatchingPoints] = useState<ParcelPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Zamykanie listy podpowiedzi po kliknięciu poza komponent
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Skrót klawiszowy: "/" lub "Ctrl+K" / "Cmd+K" aktywuje wyszukiwarkę
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')
      ) {
        if (inputRef.current && inputRef.current.offsetParent !== null) {
          e.preventDefault();
          inputRef.current.focus();
          inputRef.current.select();
          setIsOpen(true);
        }
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Wyszukiwanie z debounce 350ms
  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setSuggestions([]);
      setMatchingPoints([]);
      setIsLoading(false);
      return;
    }

    // 1. Natychmiastowe dopasowanie lokalne punktów — priorytet dla punktów z nadaniem i dokładnych kodów
    const lower = clean.toLowerCase();
    const localMatches: ParcelPoint[] = [];
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (!p.canSend) continue;
      if (
        p.code.toLowerCase().includes(lower) ||
        p.name.toLowerCase().includes(lower) ||
        (p.postalCode && p.postalCode.includes(clean))
      ) {
        localMatches.push(p);
        if (localMatches.length >= 24) break;
      }
    }
    localMatches.sort((a, b) => {
      const aCode = a.code.toLowerCase();
      const bCode = b.code.toLowerCase();
      const aExact = aCode === lower ? 0 : aCode.startsWith(lower) ? 1 : 2;
      const bExact = bCode === lower ? 0 : bCode.startsWith(lower) ? 1 : 2;
      return aExact - bExact;
    });
    const topMatches = localMatches.slice(0, 5);

    setMatchingPoints(topMatches);
    setIsOpen(true);

    // 2. Wyszukiwanie adresowe Photon PL z debounce
    setIsLoading(true);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const timer = setTimeout(async () => {
      try {
        const results = await searchAddressPhoton(clean, controller.signal);
        setSuggestions(results);
        setIsOpen(results.length > 0 || topMatches.length > 0 || clean.length >= 2);
      } catch {
        // Ignoruj błąd przerwania
      } finally {
        setIsLoading(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, points]);

  const handleSelectSuggestion = (item: GeocodingResult) => {
    const label = item.subtitle ? `${item.title}, ${item.subtitle}` : item.title;
    setQuery(label);
    setIsOpen(false);
    inputRef.current?.blur();
    onSelectCoordinates(item.lat, item.lng, label);
  };

  const handleSelectLocalPoint = (point: ParcelPoint) => {
    setQuery(point.code || point.name);
    setIsOpen(false);
    inputRef.current?.blur();
    onSelectPoint(point);
  };

  const handleCopyCodeDirect = (e: React.MouseEvent, point: ParcelPoint) => {
    e.stopPropagation();
    const code = point.code;
    if (copyToClipboard(code)) {
      setCopiedId(point.id);
      onNotify?.(`Skopiowano kod ${CARRIER_CONFIG[point.carrier].shortName}: ${code}`);
      setTimeout(() => setCopiedId(null), 1500);
    }
  };

  const handleClear = () => {
    setQuery('');
    setSuggestions([]);
    setMatchingPoints([]);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const showQuickMenu = isOpen && query.trim().length < 2;

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={`relative flex items-center bg-white dark:bg-slate-900 rounded-xl border transition-all h-11 ${
          floating
            ? 'border-slate-200/90 dark:border-slate-700/85 shadow-[0_6px_24px_rgba(15,23,42,0.12)] dark:shadow-[0_6px_24px_rgba(0,0,0,0.45)] backdrop-blur-md bg-white/97 dark:bg-slate-900/95'
            : 'border-slate-200/85 dark:border-slate-700/85 shadow-2xs'
        } focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20`}
      >
        <Search
          className="ml-3 w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 pointer-events-none"
          aria-hidden="true"
        />

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          placeholder="Wpisz adres lub kod punktu"
          aria-label="Wpisz adres, kod pocztowy lub nazwę punktu w Polsce"
          className="flex-1 min-w-0 h-full px-2.5 bg-transparent text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus-visible:outline-none"
        />

        <div className="flex items-center gap-1 pr-1.5 shrink-0">
          {query.length === 0 && !isOpen && (
            <kbd
              aria-hidden="true"
              className="hidden md:inline-flex items-center justify-center px-1.5 h-5 text-[11px] font-semibold text-slate-400 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md mr-0.5"
            >
              /
            </kbd>
          )}

          {isLoading && (
            <Loader2 className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-spin mx-1" aria-hidden="true" />
          )}

          {query.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Wyczyść wyszukiwanie"
              className="hit-expand w-8 h-8 flex items-center justify-center text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <span className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onLocateUser();
            }}
            disabled={isLocating}
            aria-label="Moja lokalizacja GPS"
            title="Moja lokalizacja GPS"
            className="hit-expand flex items-center gap-1.5 px-2.5 h-8 text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-500/20 hover:text-blue-700 dark:hover:text-blue-300 text-slate-700 dark:text-slate-200 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
            ) : (
              <Crosshair className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">GPS</span>
          </button>
        </div>
      </div>

      {/* Menu podpowiedzi */}
      {isOpen && (
        <div className="toast-enter absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-slate-900 rounded-xl shadow-[0_14px_36px_rgba(15,23,42,0.14)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.55)] border border-slate-200/90 dark:border-slate-800 overflow-hidden z-50 text-xs text-slate-800 dark:text-slate-200 divide-y divide-slate-100 dark:divide-slate-800 max-h-[min(65dvh,420px)] overflow-y-auto overscroll-contain thin-scrollbar">
          {/* Menu startowe: GPS + miasta */}
          {showQuickMenu && (
            <div className="p-2.5 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  inputRef.current?.blur();
                  onLocateUser();
                }}
                className="press-card w-full h-11 flex items-center gap-2.5 px-3 rounded-xl bg-blue-50/75 dark:bg-blue-500/15 hover:bg-blue-50 dark:hover:bg-blue-500/20 border border-blue-200/70 dark:border-blue-500/30 text-left font-semibold text-blue-800 dark:text-blue-300 cursor-pointer"
              >
                <Navigation className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold">Moja lokalizacja GPS</span>
              </button>

              <div>
                <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 block mb-1.5 px-1">
                  Miasta
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_CITIES.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setQuery(c.name);
                        setIsOpen(false);
                        inputRef.current?.blur();
                        onSelectCoordinates(c.lat, c.lng, c.name);
                      }}
                      className="press-control h-8 px-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Sekcja 1: Dopasowane kody punktów paczkowych */}
          {matchingPoints.length > 0 && (
            <div className="p-2">
              <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                Punkty nadania
              </div>
              <div className="space-y-1">
                {matchingPoints.map((point) => {
                  const isCopied = copiedId === point.id;

                  return (
                    <div
                      key={point.id}
                      className="w-full flex items-center justify-between gap-1.5 p-1 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectLocalPoint(point)}
                        className="press-card flex-1 flex items-center gap-2.5 px-2 py-1.5 text-left min-w-0 cursor-pointer rounded-lg focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
                      >
                        <CarrierBadge carrier={point.carrier} size="sm" className="w-7 h-7 rounded-lg shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-xs shrink-0">
                              {point.code}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 text-xs truncate">
                              {CARRIER_CONFIG[point.carrier].shortName}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                            {point.name} · {point.city}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleCopyCodeDirect(e, point)}
                        aria-label={`Kopiuj kod ${point.code}`}
                        className={`press-control shrink-0 flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          isCopied
                            ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-500/20 hover:text-blue-700 dark:hover:text-blue-300'
                        }`}
                      >
                        {isCopied ? (
                          <span key="copied" className="inline-flex items-center gap-1 copy-check-pop">
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.25]" aria-hidden="true" />
                            <span>Skopiowano</span>
                          </span>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                            <span>Kopiuj</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sekcja 2: Propozycje adresów Photon */}
          {suggestions.length > 0 && (
            <div className="p-2">
              <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                Adresy
              </div>
              <div className="space-y-0.5">
                {suggestions.map((item, idx) => (
                  <button
                    key={`${item.lat}-${item.lng}-${idx}`}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full h-11 flex items-center gap-2.5 px-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer text-left"
                  >
                    <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">{item.title}</div>
                      {item.subtitle && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.subtitle}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isLoading && query.trim().length >= 2 && matchingPoints.length === 0 && suggestions.length === 0 && (
            <div className="p-4 text-center text-slate-500 dark:text-slate-400 text-xs">
              Brak wyników dla „{query.trim()}”
            </div>
          )}
        </div>
      )}
    </div>
  );
};
