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

    // 1. Natychmiastowe dopasowanie lokalne punktów po kodzie lub nazwie
    const lower = clean.toLowerCase();
    const localMatches: ParcelPoint[] = [];
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (
        p.code.toLowerCase().includes(lower) ||
        p.name.toLowerCase().includes(lower) ||
        (p.postalCode && p.postalCode.includes(clean))
      ) {
        localMatches.push(p);
        if (localMatches.length >= 4) break;
      }
    }

    setMatchingPoints(localMatches);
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
        setIsOpen(results.length > 0 || localMatches.length > 0 || clean.length >= 2);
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
    copyToClipboard(point.code);
    setCopiedId(point.id);
    setTimeout(() => setCopiedId(null), 1500);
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
        className={`relative flex items-center bg-white rounded-2xl border transition-all ${
          floating
            ? 'h-12 border-slate-200/90 shadow-[0_8px_28px_rgba(15,23,42,0.14)] backdrop-blur-md bg-white/97'
            : 'h-11 border-slate-200/90 shadow-2xs'
        } focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20`}
      >
        <Search
          className="ml-3.5 w-4.5 h-4.5 text-zinc-400 shrink-0 pointer-events-none"
          aria-hidden="true"
        />

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          placeholder="Wpisz adres, kod punktu lub miasto..."
          aria-label="Wpisz adres, kod pocztowy lub nazwę punktu w Polsce"
          className="flex-1 min-w-0 h-full px-2.5 bg-transparent text-[13px] font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
        />

        <div className="flex items-center gap-1 pr-1.5 shrink-0">
          {query.length === 0 && !isOpen && (
            <kbd
              aria-hidden="true"
              className="hidden md:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold text-zinc-400 bg-slate-100 border border-slate-200 rounded-md mr-0.5"
            >
              /
            </kbd>
          )}

          {isLoading && (
            <Loader2 className="w-4 h-4 text-blue-600 animate-spin mx-1" aria-hidden="true" />
          )}

          {query.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Wyczyść wyszukiwanie"
              className="hit-expand p-1.5 text-zinc-400 hover:text-zinc-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <span className="h-5 w-px bg-slate-200 mx-0.5" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onLocateUser();
            }}
            disabled={isLocating}
            aria-label="Moja lokalizacja GPS"
            title="Użyj mojej lokalizacji GPS"
            className="hit-expand flex items-center gap-1 px-2.5 h-8.5 text-xs font-bold bg-slate-100 hover:bg-blue-50 hover:text-blue-700 active:bg-blue-100 text-zinc-800 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" aria-hidden="true" />
            ) : (
              <Crosshair className="w-4 h-4 text-blue-600" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">GPS</span>
          </button>
        </div>
      </div>

      {/* Menu podpowiedzi */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-[0_16px_40px_rgba(15,23,42,0.16)] border border-slate-200/90 overflow-hidden z-50 text-xs text-zinc-800 divide-y divide-slate-100 max-h-[min(65dvh,420px)] overflow-y-auto overscroll-contain thin-scrollbar">
          {/* Menu startowe: GPS + szybkie miasta */}
          {showQuickMenu && (
            <div className="p-3 space-y-3">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  inputRef.current?.blur();
                  onLocateUser();
                }}
                className="w-full touch-target flex items-center gap-3 p-2.5 rounded-xl bg-blue-50/70 hover:bg-blue-50 border border-blue-100 text-left font-bold text-zinc-900 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Navigation className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-blue-950">Użyj mojej lokalizacji GPS</div>
                  <div className="text-[11px] text-blue-700/80 font-medium">Pokaż najbliższe punkty w okolicy</div>
                </div>
              </button>

              <div>
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block mb-2 px-1">
                  Popularne miasta w Polsce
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
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200/80 active:bg-slate-200 rounded-xl text-xs font-semibold text-zinc-800 transition-colors cursor-pointer"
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
              <div className="px-2 py-1 text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                <span>Punkty i automaty</span>
                <span className="text-zinc-400 font-medium lowercase">kliknij lub kopiuj kod</span>
              </div>
              <div className="space-y-1">
                {matchingPoints.map((point) => {
                  const isCopied = copiedId === point.id;

                  return (
                    <div
                      key={point.id}
                      className="w-full flex items-center justify-between gap-1.5 p-1 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectLocalPoint(point)}
                        className="flex-1 flex items-center gap-2.5 px-2 py-1.5 text-left min-w-0 cursor-pointer rounded-xl focus-visible:bg-slate-100"
                      >
                        <CarrierBadge carrier={point.carrier} size="sm" className="w-7 h-7 rounded-lg shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-extrabold text-zinc-950 text-xs shrink-0">
                              {point.code}
                            </span>
                            <span className="text-zinc-500 text-[11px] truncate">
                              {CARRIER_CONFIG[point.carrier].shortName}
                            </span>
                          </div>
                          <div className="text-[11px] text-zinc-600 truncate">
                            {point.name} • {point.city}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleCopyCodeDirect(e, point)}
                        aria-label={`Kopiuj kod ${point.code}`}
                        className={`shrink-0 flex items-center gap-1 px-2.5 py-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                          isCopied
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-zinc-700 hover:bg-blue-50 hover:text-blue-700'
                        }`}
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                        )}
                        <span>{isCopied ? 'Skopiowano' : 'Kopiuj'}</span>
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
              <div className="px-2 py-1 text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider">
                Adresy i miejscowości
              </div>
              <div className="space-y-0.5">
                {suggestions.map((item, idx) => (
                  <button
                    key={`${item.lat}-${item.lng}-${idx}`}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full touch-target flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer text-left"
                  >
                    <MapPin className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="font-bold text-zinc-900 truncate">{item.title}</div>
                      {item.subtitle && (
                        <div className="text-[11px] text-zinc-500 truncate">{item.subtitle}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isLoading && query.trim().length >= 2 && matchingPoints.length === 0 && suggestions.length === 0 && (
            <div className="p-5 text-center text-zinc-500 text-xs">
              Nie znaleziono adresu ani punktu o nazwie „{query.trim()}”
            </div>
          )}
        </div>
      )}
    </div>
  );
};
