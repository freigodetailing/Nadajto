# AGENTS.md — Ogólnopolska Mapa Punktów Paczkowych (PL)

## Reguły nienaruszalne projektu

1. **WYŁĄCZNIE JĘZYK POLSKI**:
   Cały interfejs użytkownika, komunikaty błędów, podpowiedzi, etykiety dostępności (`aria-label`), metadane HTML (`lang="pl"`), opisy kategorii oraz plik `README.md` muszą być napisane naturalną, poprawną polszczyzną z polskimi znakami diakrytycznymi. Zakaz mieszania etykiet angielskich w UI.

2. **WYŁĄCZNIE TERYTORIUM POLSKI**:
   Aplikacja prezentuje wyłącznie punkty nadania i odbioru położone w Polsce (`lat 49.00–54.84`, `lng 14.12–24.15`, kraj `PL`, kody pocztowe `XX-XXX`). Wyszukiwarka adresów musi twardo ograniczać wyniki do Polski.

3. **ARCHITEKTURA STATIC-FIRST (100% GITHUB PAGES)**:
   Zero płatnych API i zero własnego serwera backendowego. Pobieranie danych przewoźników odbywa się wyłącznie w potoku ETL (GitHub Actions), nigdy bezpośrednio z przeglądarki użytkownika.

4. **MAPLIBRE GL JS v6 + OPENFREEMAP**:
   Używaj MapLibre GL JS v6 (wyłącznie ES Modules — bez UMD/CommonJS) oraz darmowych kafelków wektorowych OpenFreeMap. Korzystaj ze skilli w `.agents/skills/` (`maplibre-agent-skills`).

5. **ZAKAZ AUTOUZUPEŁNIANIA NA NOMINATIM**:
   Nigdy nie podpinaj publicznego `nominatim.openstreetmap.org` pod wyszukiwanie w trakcie pisania (naruszenie polityki OSMF). Używaj `photon.komoot.io/api` z `lang=default` (NIGDY `lang=pl`, który zwraca HTTP 400!), bbox Polski, filtrem `countrycode === 'PL'` i debounce ≥350 ms.

6. **BEZPIECZNE API PRZEGLĄDARKOWE (SAFARI/iOS)**:
   - W `navigator.geolocation.getCurrentPosition` NIGDY nie ustawiaj `timeout: Infinity`; stosuj dwustopniowy fallback (`enableHighAccuracy: true` -> `false`).
   - W `navigator.clipboard.writeText` zawsze wywołuj zapis synchronicznie wewnątrz obsługi kliknięcia (bez wcześniejszego `await`) i dodaj fallback `<textarea readonly>` + `document.execCommand('copy')`.

7. **ZERO ŚCISKANIA RWD**:
   Używaj `100dvh`, `viewport-fit=cover`, `env(safe-area-inset-*)`, minimalnych stref dotyku `44x44px` oraz dynamicznego padding w MapLibre (`map.easeTo`). Każda zmiana UI musi przejść testy Playwright bez poziomego przewijania (`scrollWidth <= clientWidth`) w rozdzielczościach od `320px` do `1920px`.
