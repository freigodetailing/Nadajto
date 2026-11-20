# PaczkoMapa PL 📦🗺️

> **Ogólnopolska mapa punktów nadania i odbioru paczek 5 przewoźników w Polsce (InPost, DPD, DHL, GLS, Poczta Polska / Pocztex)**.  
> 100% bezpłatny hosting na GitHub Pages, bezserwerowa architektura **Static-First**, renderowanie wektorowe **MapLibre GL JS v6** na kafelkach **OpenFreeMap** oraz kopiowanie kodów punktów **1 kliknięciem**.

---

## 🌟 Główne cechy projektu

1. **Wszystkie 5 sieci na jednej mapie**:
   - **InPost**: Paczkomat® i PaczkoPunkty.
   - **DPD**: automaty DPD Pickup Station i punkty partnerskie.
   - **DHL**: automaty DHL BOX 24/7 oraz punkty DHL POP.
   - **GLS**: Punkty GLS ParcelShop oraz współdzielone automaty ORLEN Paczka.
   - **Poczta Polska / Pocztex**: automaty Pocztex AUTOMAT, placówki pocztowe i punkty partnerskie (Żabka, ABC, Lewiatan itp.).

2. **Kopiowanie 1 kliknięciem pod polskie portale nadawcze**:
   - **Kopiuj kod punktu** (np. `WAW22A`, `PL14509`, 10-cyfrowy ID GLS, PNI Poczty Polskiej) do wklejenia w Allegro, OLX, Vinted, Furgonetce czy Apaczce.
   - **Kopiuj adres** lub **Kopiuj pełne dane** do wysłania w wiadomości e-mail lub SMS.
   - Bezpośrednia nawigacja w **Google Maps** i zapisywanie do **Ulubionych** (`localStorage`).

3. **Multi-Carrier Stack (Punkty współlokalizowane)**:
   - Jeśli ten sam sklep (np. Żabka) obsługuje DPD, DHL i GLS, mapa grupuje je w jeden czytelny znacznik z możliwością wygodnego przełączania przewoźnika w karcie szczegółów.

4. **Architektura Static-First (100% GitHub Pages)**:
   - Zero własnego płatnego serwera backendowego i zero zapytań z przeglądarki bezpośrednio do serwerów przewoźników (brak problemów z CORS).
   - Dane są pakowane do kompaktowej siatki kafelków JSON `public/data/tiles/` (<0.5 MB transferu na sesję) oraz wektorów `points.pmtiles`.
   - Błyskawiczny indeks przestrzenny **KDBush** i wyszukiwanie w pamięci przez **geokdbush** (<2 ms).

5. **Wyszukiwarka bez ryzyka blokad**:
   - Autouzupełnianie adresów przez **Photon API** (`lang=default`, terytorium Polski `countrycode === 'PL'`, debounce 350 ms). Zakaz przeciążania publicznego Nominatim.
   - Błyskawiczne dopasowanie lokalne wpisanych kodów paczkomatów (np. `KAT`, `WAW`) oraz kodów pocztowych `XX-XXX`.

6. **Nowoczesny interfejs i RWD bez ściskania**:
   - Dynamiczna wysokość `100dvh`, obsługa bezpiecznych marginesów `env(safe-area-inset-*)`.
   - Na telefonach poziomo przewijane pigułki kategorii i płynny 3-stanowy **Bottom Sheet** w strefie kciuka.

---

## 🚀 Uruchomienie lokalne

Wymagania: **Node.js LTS (20+)** i **npm**.

```bash
# 1. Klonowanie repozytorium
git clone https://github.com/<twoj-login>/paczkomapa-pl.git
cd paczkomapa-pl

# 2. Instalacja zależności
npm install

# 3. Uruchomienie potoku ETL (pobranie punktów i wygenerowanie kafelków)
npm run etl

# 4. Uruchomienie lokalnego serwera deweloperskiego
npm run dev
```

Strona będzie dostępna pod adresem: `http://localhost:3000`.

---

## 🧪 Testy automatyczne

Projekt objęty jest rygorystycznymi testami jednostkowymi i E2E:

```bash
# Testy jednostkowe parserów i walidacji granic Polski (Vitest)
npm run test

# Testy E2E responsywności w 6 rozdzielczościach (Playwright)
npm run test:e2e
```

---

## 📦 Publikacja na GitHub Pages

1. Wejdź w ustawienia swojego repozytorium na GitHubie:
   **Settings** -> **Pages**.
2. W sekcji **Build and deployment** zmień **Source** na:
   `GitHub Actions`.
3. Wykonaj `git push origin main`.
4. Gotowe! Strona zostanie automatycznie zbudowana i opublikowana pod darmowym adresem:
   `https://<twoj-login>.github.io/<nazwa-repo>/`.

Workflow `.github/workflows/deploy.yml` automatycznie odświeża bazę punktów codziennie o godzinie 03:00 UTC i posiada zabezpieczenie przed usypianiem harmonogramu GitHub po 60 dniach bezczynności.

---

## 🔑 Opcjonalne klucze API w GitHub Secrets

Domyślnie aplikacja działa w trybie **Zero-Config** (InPost i GLS z oficjalnych rejestrów, DPD, DHL i Poczta z OpenStreetMap).  
Jeśli posiadasz komercyjne dostępy partnerskie, możesz dodać je w **Settings** -> **Secrets and variables** -> **Actions**:

- `DHL_API_KEY`: klucz do DHL Location Finder API.
- `DPD_API_KEY`: klucz do DPD PickupServices REST API.
- `POCZTA_FEED_URL`: adres URL do prywatnego feedu punktów Poczty Polskiej.

---

## 📜 Licencje i atrybucja

- Podkład mapowy: © [OpenFreeMap](https://openfreemap.org) (bezpłatne kafelki wektorowe bez kluczy API).
- Dane mapowe i punkty OSM: © [Współtwórcy OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
- Silnik mapowy: [MapLibre GL JS v6](https://maplibre.org) (licencja BSD 3-Clause).
- Kod źródłowy: Licencja MIT.
