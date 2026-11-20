import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Crosshair, X, Loader2, Navigation, Copy, Check } from 'lucide-react';
import { searchAddressPhoton, GeocodingResult } from '../services/geocoding';
import { ParcelPoint, CARRIER_CONFIG } from '../types/parcel';
import { copyToClipboard } from '../services/clipboard';

interface SearchBarProps {
  onSelectCoordinates: (lat: number, lng: number, label: string) => void;
  onLocateUser: () => void;
  isLocating: boolean;
  points: ParcelPoint[];
  onSelectPoint: (point: ParcelPoint) => void;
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
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setIsOpen(true);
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
      return;
    }

    // 1. Natychmiastowe dopasowanie lokalne punktów po kodzie lub nazwie (z wczesnym wyjściem)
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

    // 2. Wyszukiwanie adresowe z debounce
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
        setIsOpen(results.length > 0 || localMatches.length > 0);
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
    onSelectCoordinates(item.lat, item.lng, label);
  };

  const handleSelectLocalPoint = (point: ParcelPoint) => {
    setQuery(point.code);
    setIsOpen(false);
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
      <div className="relative flex items-center">
        <Search className="absolute left-3 w-4 h-4 text-zinc-400 pointer-events-none" />

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          placeholder="Wpisz adres, kod pocztowy lub miejscowość..."
          aria-label="Wpisz adres, kod pocztowy lub miejscowość w Polsce"
          className="w-full pl-9 pr-20 py-2.5 bg-white border border-zinc-200/90 rounded-xl text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-zinc-900 transition-all shadow-2xs"
        />

        <div className="absolute right-2 flex items-center gap-1">
          {query.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Wyczyść wyszukiwanie"
              className="p-1 text-zinc-400 hover:text-zinc-600 rounded-md transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {isLoading && (
            <Loader2 className="w-3.5 h-3.5 text-zinc-400 animate-spin mr-1" />
          )}

          <button
            type="button"
            onClick={onLocateUser}
            disabled={isLocating}
            aria-label="Moja lokalizacja GPS"
            title="Użyj mojej lokalizacji GPS"
            className="flex items-center gap-1 px-2 py-1 text-[11px] font-bold bg-zinc-100 hover:bg-zinc-200/80 active:bg-zinc-300 text-zinc-800 rounded-lg transition-colors disabled:opacity-50 cursor-pointer shadow-2xs"
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-700" />
            ) : (
              <Crosshair className="w-3.5 h-3.5 text-zinc-700" />
            )}
            <span className="hidden sm:inline">GPS</span>
          </button>
        </div>
      </div>

      {/* Menu podpowiedzi */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-zinc-200/90 overflow-hidden z-50 text-xs text-zinc-800 divide-y divide-zinc-100 animate-in fade-in-50 duration-150 max-h-[70vh] overflow-y-auto">
          {/* Menu startowe: GPS + szybkie miasta gdy brak wpisanego tekstu */}
          {showQuickMenu && (
            <div className="p-3 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onLocateUser();
                }}
                className="w-full flex items-center gap-2.5 p-2 rounded-lg bg-zinc-50 hover:bg-zinc-100 text-left font-semibold text-zinc-900 transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-md bg-zinc-900 text-white flex items-center justify-center shrink-0">
                  <Navigation className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-xs">Użyj mojej lokalizacji GPS</div>
                  <div className="text-[10px] text-zinc-500 font-normal">Wyświetl punkty paczkowe w promieniu kilku minut</div>
                </div>
              </button>

              <div>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1 px-1">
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
                        onSelectCoordinates(c.lat, c.lng, c.name);
                      }}
                      className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200/80 rounded-lg text-xs font-medium text-zinc-700 transition-colors cursor-pointer"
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
              <div className="px-2 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                <span>Punkty i Paczkomaty</span>
                <span className="text-zinc-400 font-normal">1-kliknięcie kopiuje</span>
              </div>
              <div className="space-y-1">
                {matchingPoints.map((point) => {
                  const carrier = CARRIER_CONFIG[point.carrier];
                  const isCopied = copiedId === point.id;

                  return (
                    <div
                      key={point.id}
                      className="w-full flex items-center justify-between gap-1.5 p-1 rounded-lg hover:bg-zinc-50 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectLocalPoint(point)}
                        className="flex-1 flex items-center gap-2 px-1.5 py-1 text-left min-w-0 cursor-pointer rounded-md focus:outline-none focus:bg-zinc-100"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: carrier.brandColor }}
                        />
                        <span className="font-mono font-bold text-zinc-900 shrink-0">
                          {point.code}
                        </span>
                        <span className="text-zinc-500 truncate text-[11px]">
                          {point.name}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleCopyCodeDirect(e, point)}
                        aria-label={`Kopiuj kod ${point.code}`}
                        className={`shrink-0 flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                          isCopied
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                        }`}
                      >
                        {isCopied ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <Copy className="w-2.5 h-2.5 text-zinc-400" />}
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
              <div className="px-2 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                Adresy i lokalizacje
              </div>
              <div className="space-y-0.5">
                {suggestions.map((item, idx) => (
                  <button
                    key={`${item.lat}-${item.lng}-${idx}`}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-zinc-50 transition-colors cursor-pointer text-left"
                  >
                    <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-zinc-900 truncate">{item.title}</div>
                      {item.subtitle && <div className="text-[11px] text-zinc-500 truncate">{item.subtitle}</div>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isLoading && query.trim().length >= 2 && matchingPoints.length === 0 && suggestions.length === 0 && (
            <div className="p-4 text-center text-zinc-400 text-xs">
              Nie znaleziono adresu ani punktu o podanej nazwie
            </div>
          )}
        </div>
      )}
    </div>
  );
};
