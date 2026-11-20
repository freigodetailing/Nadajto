import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Crosshair, X, Loader2, Sparkles } from 'lucide-react';
import { searchAddressPhoton, GeocodingResult } from '../services/geocoding';
import { ParcelPoint, CARRIER_CONFIG } from '../types/parcel';

interface SearchBarProps {
  onSelectCoordinates: (lat: number, lng: number, label: string) => void;
  onLocateUser: () => void;
  isLocating: boolean;
  points: ParcelPoint[];
  onSelectPoint: (point: ParcelPoint) => void;
}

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
      setIsOpen(false);
      return;
    }

    // 1. Natychmiastowe dopasowanie lokalne punktów po kodzie lub nazwie (z przerwaniem po znalezieniu 4)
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
    if (localMatches.length > 0) {
      setIsOpen(true);
    }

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
    onSelectCoordinates(item.lat, item.lng, item.title);
    setQuery(item.title);
    setIsOpen(false);
  };

  const handleSelectPointMatch = (point: ParcelPoint) => {
    onSelectPoint(point);
    setQuery(`${point.code} (${point.name})`);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center bg-white rounded-xl shadow-xs border border-zinc-200/90 hover:border-zinc-300 focus-within:border-zinc-800 focus-within:ring-2 focus-within:ring-zinc-800/10 transition-all">
        <div className="pl-3.5 text-zinc-400 shrink-0">
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-zinc-700" />
          ) : (
            <Search className="w-4 h-4" />
          )}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0 || matchingPoints.length > 0) setIsOpen(true);
          }}
          placeholder="Wpisz adres, miasto lub kod..."
          aria-label="Wyszukaj punkt, adres lub miasto w Polsce"
          className="w-full py-2.5 pl-2.5 pr-12 sm:pr-20 text-sm bg-transparent outline-none text-zinc-900 placeholder:text-zinc-400 font-normal"
        />

        <div className="absolute right-1.5 flex items-center gap-1">
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSuggestions([]);
                setMatchingPoints([]);
                setIsOpen(false);
              }}
              aria-label="Wyczyść zapytanie"
              className="p-1 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100 transition-colors touch-target flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Przycisk GPS: Moja lokalizacja w stylu natywnego systemu nawigacji */}
          <button
            type="button"
            onClick={onLocateUser}
            disabled={isLocating}
            aria-label="Moja lokalizacja (GPS)"
            title="Znajdź punkty w mojej lokalizacji (GPS)"
            className={`p-1.5 px-2 rounded-lg transition-all touch-target flex items-center gap-1 border active:scale-95 ${
              isLocating
                ? 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse'
                : 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-700 border-zinc-200/80 shadow-2xs'
            }`}
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
            ) : (
              <Crosshair className="w-3.5 h-3.5 text-zinc-700" />
            )}
            <span className="text-[11px] font-semibold hidden sm:inline text-zinc-700">GPS</span>
          </button>
        </div>
      </div>

      {/* Menu podpowiedzi wyszukiwania */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-zinc-200/90 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150 max-h-[70dvh] overflow-y-auto">
          {/* Dopasowania bezpośrednie kodów punktów */}
          {matchingPoints.length > 0 && (
            <div className="p-2 border-b border-zinc-100 bg-zinc-50/70">
              <div className="text-[11px] font-bold text-zinc-700 px-3 py-1 flex items-center gap-1.5 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Dopasowane punkty:
              </div>
              {matchingPoints.map((point) => {
                const conf = CARRIER_CONFIG[point.carrier];
                return (
                  <button
                    key={point.id}
                    type="button"
                    onClick={() => handleSelectPointMatch(point)}
                    className="w-full px-3 py-2 text-left rounded-xl hover:bg-white transition-colors flex items-center justify-between gap-2 group border border-transparent hover:border-zinc-200/70"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${conf.badgeBg}`}>
                          {conf.shortName}
                        </span>
                        <span className="font-mono text-xs font-bold text-zinc-900 group-hover:text-amber-600">
                          {point.code}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-600 truncate mt-0.5">
                        {point.name} • {point.city}, {point.street}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Podpowiedzi adresowe z Photona */}
          {suggestions.length > 0 && (
            <div className="p-2">
              <div className="text-[11px] font-bold text-zinc-400 px-3 py-1 uppercase tracking-wider">
                Miejscowości i ulice:
              </div>
              {suggestions.map((item, idx) => (
                <button
                  key={`${item.lat}_${item.lng}_${idx}`}
                  type="button"
                  onClick={() => handleSelectSuggestion(item)}
                  className="w-full px-3 py-2.5 text-left rounded-xl hover:bg-zinc-50 transition-colors flex items-center gap-3 group"
                >
                  <MapPin className="w-4 h-4 text-zinc-400 group-hover:text-rose-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-900 truncate group-hover:text-zinc-950">
                      {item.title}
                    </div>
                    {item.subtitle && (
                      <div className="text-xs text-zinc-500 truncate">
                        {item.subtitle}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
