# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: rwd.spec.ts >> PaczkoMapa PL — Testy RWD i Interakcji (Desktop & Mobile) >> Brak poziomego przewijania i poprawne renderowanie interfejsu
- Location: tests\e2e\rwd.spec.ts:4:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('button:has-text("InPost"):visible').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('button:has-text("InPost"):visible').first() with timeout 5000ms
  - waiting for locator('button:has-text("InPost"):visible').first()

```

```yaml
- main:
  - textbox "Wpisz adres, kod pocztowy lub miejscowość w Polsce":
    - /placeholder: Wpisz adres, kod pocztowy lub miejscowość...
  - button "Moja lokalizacja GPS"
  - 'button "Wybrana miejscowość: Katowice"': Katowice
  - button "Wszyscy przewoźnicy" [pressed]: Wszyscy
  - button "InPost (Paczkomat® / PaczkoPunkt)" [pressed]:
    - img "InPost"
  - button "DHL (POP / BOX 24/7)" [pressed]:
    - img "DHL"
  - button "ORLEN Paczka (Automat / Stacja / Punkt)" [pressed]:
    - img "ORLEN Paczka"
  - button "DPD Pickup (Automat / Punkt)" [pressed]:
    - img "DPD"
  - button "GLS (ParcelShop / Automat)" [pressed]:
    - img "GLS"
  - button "Poczta Polska / Pocztex" [pressed]:
    - img "Poczta Polska"
  - region "Map"
  - text: 50 m
  - group:
    - link "© OpenStreetMap":
      - /url: https://www.openstreetmap.org/copyright
    - text: "|"
    - link "OpenFreeMap":
      - /url: https://openfreemap.org
  - button "Przybliż mapę"
  - button "Oddal mapę"
  - button "Zresetuj obrót na północ"
  - button "Mapa"
  - button "Satelita"
  - button "Moja lokalizacja GPS"
- button "Rozwiń lub zwiń listę najbliższych punktów":
  - text: Najbliższe punkty (13252)
  - button "Odległość"
- button "gls Sklep Zabka 6160159733 150 m Ul. Grazynskiego 2A, 40-126 Katowice Czynny Pn–Pt 09:00–18:00 6160159733 Skopiuj kod punktu 6160159733":
  - img "gls"
  - heading "Sklep Zabka 6160159733" [level=4]
  - text: 150 m
  - paragraph: Ul. Grazynskiego 2A, 40-126 Katowice
  - text: Czynny Pn–Pt 09:00–18:00 6160159733
  - button "Skopiuj kod punktu 6160159733": Skopiuj kod
- button "dhl Punkt DHL POP Zabka 69162 150 m Czynny Pn–Pt 08:00–19:00 69162 Skopiuj kod punktu 69162":
  - img "dhl"
  - heading "Punkt DHL POP Zabka 69162" [level=4]
  - text: 150 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 69162
  - button "Skopiuj kod punktu 69162": Skopiuj kod
- button "dpd Automat DPD Pickup 150 m Czynny 24/7 PL88162 Skopiuj kod punktu PL88162":
  - img "dpd"
  - heading "Automat DPD Pickup" [level=4]
  - text: 150 m
  - paragraph
  - text: Czynny 24/7 PL88162
  - button "Skopiuj kod punktu PL88162": Skopiuj kod
- button "dpd DPD Pickup- \"Sklep Żabka\" 150 m Czynny Pn–Pt 08:00–19:00 PL60863 Skopiuj kod punktu PL60863":
  - img "dpd"
  - heading "DPD Pickup- \"Sklep Żabka\"" [level=4]
  - text: 150 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 PL60863
  - button "Skopiuj kod punktu PL60863": Skopiuj kod
- button "poczta Punkt Pocztex (ZABKA) 798773 150 m Czynny Pn–Pt 08:00–18:00 798773 Skopiuj kod punktu 798773":
  - img "poczta"
  - heading "Punkt Pocztex (ZABKA) 798773" [level=4]
  - text: 150 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–18:00 798773
  - button "Skopiuj kod punktu 798773": Skopiuj kod
- button "inpost Paczkomat® KAT03HP 220 m Wojciecha Korfantego 44, 40-161 Katowice Czynny Pn–Pt 08:00–18:00 KAT03HP Skopiuj kod punktu KAT03HP":
  - img "inpost"
  - heading "Paczkomat® KAT03HP" [level=4]
  - text: 220 m
  - paragraph: Wojciecha Korfantego 44, 40-161 Katowice
  - text: Czynny Pn–Pt 08:00–18:00 KAT03HP
  - button "Skopiuj kod punktu KAT03HP": Skopiuj kod
- button "inpost PaczkoPunkt POP-KAT100 220 m Al. Korfantego 44, 40-161 Katowice Czynny Pn–Pt 08:00–18:00 POP-KAT100 Skopiuj kod punktu POP-KAT100":
  - img "inpost"
  - heading "PaczkoPunkt POP-KAT100" [level=4]
  - text: 220 m
  - paragraph: Al. Korfantego 44, 40-161 Katowice
  - text: Czynny Pn–Pt 08:00–18:00 POP-KAT100
  - button "Skopiuj kod punktu POP-KAT100": Skopiuj kod
- button "dpd DPD Pickup- \"Sklep Duży Ben\" 220 m Czynny Pn–Pt 08:00–19:00 PL58635 Skopiuj kod punktu PL58635":
  - img "dpd"
  - heading "DPD Pickup- \"Sklep Duży Ben\"" [level=4]
  - text: 220 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 PL58635
  - button "Skopiuj kod punktu PL58635": Skopiuj kod
- button "poczta Punkt Pocztex (DUZY_BEN) 377934 220 m Czynny Pn–Pt 08:00–18:00 377934 Skopiuj kod punktu 377934":
  - img "poczta"
  - heading "Punkt Pocztex (DUZY_BEN) 377934" [level=4]
  - text: 220 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–18:00 377934
  - button "Skopiuj kod punktu 377934": Skopiuj kod
- button "dhl DHL BOX 24/7 187456 230 m Czynny 24/7 187456 Skopiuj kod punktu 187456":
  - img "dhl"
  - heading "DHL BOX 24/7 187456" [level=4]
  - text: 230 m
  - paragraph
  - text: Czynny 24/7 187456
  - button "Skopiuj kod punktu 187456": Skopiuj kod
- button "gls Duży Ben 6160149370 250 m Aleja Korfantego Wojciecha 44, 40-161 Katowice Czynny Pn–Pt 09:00–18:00 6160149370 Skopiuj kod punktu 6160149370":
  - img "gls"
  - heading "Duży Ben 6160149370" [level=4]
  - text: 250 m
  - paragraph: Aleja Korfantego Wojciecha 44, 40-161 Katowice
  - text: Czynny Pn–Pt 09:00–18:00 6160149370
  - button "Skopiuj kod punktu 6160149370": Skopiuj kod
- button "gls Sklep Zabka 6160160085 280 m Ul. Chorzowska 9A Lok. Uzyt. I, 40-121 Katowice Czynny Pn–Pt 09:00–18:00 6160160085 Skopiuj kod punktu 6160160085":
  - img "gls"
  - heading "Sklep Zabka 6160160085" [level=4]
  - text: 280 m
  - paragraph: Ul. Chorzowska 9A Lok. Uzyt. I, 40-121 Katowice
  - text: Czynny Pn–Pt 09:00–18:00 6160160085
  - button "Skopiuj kod punktu 6160160085": Skopiuj kod
- button "dhl Punkt DHL POP Zabka 187204 280 m Czynny Pn–Pt 08:00–19:00 187204 Skopiuj kod punktu 187204":
  - img "dhl"
  - heading "Punkt DHL POP Zabka 187204" [level=4]
  - text: 280 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 187204
  - button "Skopiuj kod punktu 187204": Skopiuj kod
- button "dpd DPD Pickup- \"Sklep Żabka\" 280 m Czynny Pn–Pt 08:00–19:00 PL69718 Skopiuj kod punktu PL69718":
  - img "dpd"
  - heading "DPD Pickup- \"Sklep Żabka\"" [level=4]
  - text: 280 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 PL69718
  - button "Skopiuj kod punktu PL69718": Skopiuj kod
- button "poczta Punkt Pocztex (ZABKA) 408758 280 m Czynny Pn–Pt 08:00–18:00 408758 Skopiuj kod punktu 408758":
  - img "poczta"
  - heading "Punkt Pocztex (ZABKA) 408758" [level=4]
  - text: 280 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–18:00 408758
  - button "Skopiuj kod punktu 408758": Skopiuj kod
- button "gls Sklep Zabka 6100031848 290 m Sokolska 31, 40-086 Katowice Czynny Pn–Pt 09:00–18:00 6100031848 Skopiuj kod punktu 6100031848":
  - img "gls"
  - heading "Sklep Zabka 6100031848" [level=4]
  - text: 290 m
  - paragraph: Sokolska 31, 40-086 Katowice
  - text: Czynny Pn–Pt 09:00–18:00 6100031848
  - button "Skopiuj kod punktu 6100031848": Skopiuj kod
- button "dhl Punkt DHL POP Zabka 358381 290 m Czynny Pn–Pt 08:00–19:00 358381 Skopiuj kod punktu 358381":
  - img "dhl"
  - heading "Punkt DHL POP Zabka 358381" [level=4]
  - text: 290 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 358381
  - button "Skopiuj kod punktu 358381": Skopiuj kod
- button "dpd Automat DPD Pickup 290 m Czynny 24/7 PL88173 Skopiuj kod punktu PL88173":
  - img "dpd"
  - heading "Automat DPD Pickup" [level=4]
  - text: 290 m
  - paragraph
  - text: Czynny 24/7 PL88173
  - button "Skopiuj kod punktu PL88173": Skopiuj kod
- button "dpd DPD Pickup- \"Sklep Żabka\" 290 m Czynny Pn–Pt 08:00–19:00 PL73309 Skopiuj kod punktu PL73309":
  - img "dpd"
  - heading "DPD Pickup- \"Sklep Żabka\"" [level=4]
  - text: 290 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 PL73309
  - button "Skopiuj kod punktu PL73309": Skopiuj kod
- button "poczta Placówka Pocztowa PNI 368397 290 m Czynny Pn–Pt 08:00–18:00 368397 Skopiuj kod punktu 368397":
  - img "poczta"
  - heading "Placówka Pocztowa PNI 368397" [level=4]
  - text: 290 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–18:00 368397
  - button "Skopiuj kod punktu 368397": Skopiuj kod
- button "poczta Punkt Pocztex (ZABKA) 202710 290 m Czynny Pn–Pt 08:00–18:00 202710 Skopiuj kod punktu 202710":
  - img "poczta"
  - heading "Punkt Pocztex (ZABKA) 202710" [level=4]
  - text: 290 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–18:00 202710
  - button "Skopiuj kod punktu 202710": Skopiuj kod
- button "inpost Paczkomat® KAT111M 320 m Sokolska 31, 40-086 Katowice Czynny 24/7 KAT111M Skopiuj kod punktu KAT111M":
  - img "inpost"
  - heading "Paczkomat® KAT111M" [level=4]
  - text: 320 m
  - paragraph: Sokolska 31, 40-086 Katowice
  - text: Czynny 24/7 KAT111M
  - button "Skopiuj kod punktu KAT111M": Skopiuj kod
- button "gls Automat Paczkowy ORLEN Paczka 6160169504 340 m Uniwersytecka 13, 40-005 Katowice Czynny 24/7 6160169504 Skopiuj kod punktu 6160169504":
  - img "gls"
  - heading "Automat Paczkowy ORLEN Paczka 6160169504" [level=4]
  - text: 340 m
  - paragraph: Uniwersytecka 13, 40-005 Katowice
  - text: Czynny 24/7 6160169504
  - button "Skopiuj kod punktu 6160169504": Skopiuj kod
- button "dhl DHL BOX 24/7 320173 340 m Czynny 24/7 320173 Skopiuj kod punktu 320173":
  - img "dhl"
  - heading "DHL BOX 24/7 320173" [level=4]
  - text: 340 m
  - paragraph
  - text: Czynny 24/7 320173
  - button "Skopiuj kod punktu 320173": Skopiuj kod
- button "dpd Automat DPD Pickup 340 m Czynny 24/7 PL89130 Skopiuj kod punktu PL89130":
  - img "dpd"
  - heading "Automat DPD Pickup" [level=4]
  - text: 340 m
  - paragraph
  - text: Czynny 24/7 PL89130
  - button "Skopiuj kod punktu PL89130": Skopiuj kod
- button "orlen Automat ORLEN Paczka 674644 340 m Uniwersytecka 13, 40-005 Katowice Czynny 24/7 674644 Skopiuj kod punktu 674644":
  - img "orlen"
  - heading "Automat ORLEN Paczka 674644" [level=4]
  - text: 340 m
  - paragraph: Uniwersytecka 13, 40-005 Katowice
  - text: Czynny 24/7 674644
  - button "Skopiuj kod punktu 674644": Skopiuj kod
- button "orlen Automat ORLEN Paczka 985741 340 m korfantego 51/46, 40-166 Katowice Czynny 24/7 985741 Skopiuj kod punktu 985741":
  - img "orlen"
  - heading "Automat ORLEN Paczka 985741" [level=4]
  - text: 340 m
  - paragraph: korfantego 51/46, 40-166 Katowice
  - text: Czynny 24/7 985741
  - button "Skopiuj kod punktu 985741": Skopiuj kod
- button "dhl DHL BOX 24/7 180086 350 m Czynny 24/7 180086 Skopiuj kod punktu 180086":
  - img "dhl"
  - heading "DHL BOX 24/7 180086" [level=4]
  - text: 350 m
  - paragraph
  - text: Czynny 24/7 180086
  - button "Skopiuj kod punktu 180086": Skopiuj kod
- button "dpd Automat DPD Pickup 350 m Czynny 24/7 PL98595 Skopiuj kod punktu PL98595":
  - img "dpd"
  - heading "Automat DPD Pickup" [level=4]
  - text: 350 m
  - paragraph
  - text: Czynny 24/7 PL98595
  - button "Skopiuj kod punktu PL98595": Skopiuj kod
- button "inpost Paczkomat® KAT86M 360 m al. Wojciecha Korfantego 9, 40-005 Katowice Czynny 24/7 KAT86M Skopiuj kod punktu KAT86M":
  - img "inpost"
  - heading "Paczkomat® KAT86M" [level=4]
  - text: 360 m
  - paragraph: al. Wojciecha Korfantego 9, 40-005 Katowice
  - text: Czynny 24/7 KAT86M
  - button "Skopiuj kod punktu KAT86M": Skopiuj kod
- button "gls Sklep Zabka 6160159599 360 m Sokolska 33, 40-086 Katowice Czynny Pn–Pt 09:00–18:00 6160159599 Skopiuj kod punktu 6160159599":
  - img "gls"
  - heading "Sklep Zabka 6160159599" [level=4]
  - text: 360 m
  - paragraph: Sokolska 33, 40-086 Katowice
  - text: Czynny Pn–Pt 09:00–18:00 6160159599
  - button "Skopiuj kod punktu 6160159599": Skopiuj kod
- button "dpd DPD Pickup- \"Sklep Żabka\" 360 m Czynny Pn–Pt 08:00–19:00 PL60609 Skopiuj kod punktu PL60609":
  - img "dpd"
  - heading "DPD Pickup- \"Sklep Żabka\"" [level=4]
  - text: 360 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 PL60609
  - button "Skopiuj kod punktu PL60609": Skopiuj kod
- button "poczta Punkt Pocztex (ZABKA) 798830 360 m Czynny Pn–Pt 08:00–18:00 798830 Skopiuj kod punktu 798830":
  - img "poczta"
  - heading "Punkt Pocztex (ZABKA) 798830" [level=4]
  - text: 360 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–18:00 798830
  - button "Skopiuj kod punktu 798830": Skopiuj kod
- button "dhl Punkt DHL POP Zabka 68517 380 m Czynny Pn–Pt 08:00–19:00 68517 Skopiuj kod punktu 68517":
  - img "dhl"
  - heading "Punkt DHL POP Zabka 68517" [level=4]
  - text: 380 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 68517
  - button "Skopiuj kod punktu 68517": Skopiuj kod
- button "dpd DPD Pickup - Sklep Szyneczka 390 m Czynny Pn–Pt 08:00–19:00 PL29463 Skopiuj kod punktu PL29463":
  - img "dpd"
  - heading "DPD Pickup - Sklep Szyneczka" [level=4]
  - text: 390 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 PL29463
  - button "Skopiuj kod punktu PL29463": Skopiuj kod
- button "inpost Paczkomat® KAT40M 400 m Skargi 6A, 40-091 Katowice Czynny 24/7 KAT40M Skopiuj kod punktu KAT40M":
  - img "inpost"
  - heading "Paczkomat® KAT40M" [level=4]
  - text: 400 m
  - paragraph: Skargi 6A, 40-091 Katowice
  - text: Czynny 24/7 KAT40M
  - button "Skopiuj kod punktu KAT40M": Skopiuj kod
- button "gls Sklep Zabka 6160159147 420 m Piastowska 1 Lok. 1, 40-005 Katowice Czynny Pn–Pt 09:00–18:00 6160159147 Skopiuj kod punktu 6160159147":
  - img "gls"
  - heading "Sklep Zabka 6160159147" [level=4]
  - text: 420 m
  - paragraph: Piastowska 1 Lok. 1, 40-005 Katowice
  - text: Czynny Pn–Pt 09:00–18:00 6160159147
  - button "Skopiuj kod punktu 6160159147": Skopiuj kod
- button "gls Sklep Zabka 6160159745 420 m Chorzowska 11, 40-121 Katowice Czynny Pn–Pt 09:00–18:00 6160159745 Skopiuj kod punktu 6160159745":
  - img "gls"
  - heading "Sklep Zabka 6160159745" [level=4]
  - text: 420 m
  - paragraph: Chorzowska 11, 40-121 Katowice
  - text: Czynny Pn–Pt 09:00–18:00 6160159745
  - button "Skopiuj kod punktu 6160159745": Skopiuj kod
- button "dhl Punkt DHL POP Zabka 71453 420 m Czynny Pn–Pt 08:00–19:00 71453 Skopiuj kod punktu 71453":
  - img "dhl"
  - heading "Punkt DHL POP Zabka 71453" [level=4]
  - text: 420 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 71453
  - button "Skopiuj kod punktu 71453": Skopiuj kod
- button "dhl Punkt DHL POP Zabka 71735 420 m Czynny Pn–Pt 08:00–19:00 71735 Skopiuj kod punktu 71735":
  - img "dhl"
  - heading "Punkt DHL POP Zabka 71735" [level=4]
  - text: 420 m
  - paragraph
  - text: Czynny Pn–Pt 08:00–19:00 71735
  - button "Skopiuj kod punktu 71735": Skopiuj kod
- navigation "Dolna nawigacja mobilna":
  - button "Mapa"
  - button "Lista"
  - button "Ulubione"
  - button "Ustawienia"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('PaczkoMapa PL — Testy RWD i Interakcji (Desktop & Mobile)', () => {
  4  |   test('Brak poziomego przewijania i poprawne renderowanie interfejsu', async ({ page }) => {
  5  |     console.log('Test 1 start');
  6  |     await page.goto('/');
  7  |     console.log('Navigated');
  8  |     const searchInput = page.locator('input[placeholder*="Wpisz"]:visible');
  9  |     await expect(searchInput).toBeVisible({ timeout: 10000 });
  10 |     console.log('Search input visible');
  11 | 
  12 |     const isNoHorizontalScroll = await page.evaluate(() => {
  13 |       return document.documentElement.scrollWidth <= document.documentElement.clientWidth;
  14 |     });
  15 |     console.log('Scroll width check:', isNoHorizontalScroll);
  16 |     expect(isNoHorizontalScroll).toBe(true);
  17 | 
  18 |     const inpostBtn = page.locator('button:has-text("InPost"):visible').first();
  19 |     console.log('Waiting for inpost button');
> 20 |     await expect(inpostBtn).toBeVisible({ timeout: 5000 });
     |                             ^ Error: expect(locator).toBeVisible() failed
  21 |     console.log('Inpost button visible');
  22 |   });
  23 | 
  24 |   test('Wyszukiwanie adresu i bezpośredniego kodu punktu', async ({ page }) => {
  25 |     await page.goto('/');
  26 |     const searchInput = page.locator('input[placeholder*="Wpisz"]:visible');
  27 |     await expect(searchInput).toBeVisible({ timeout: 10000 });
  28 | 
  29 |     await searchInput.fill('WAW22A');
  30 | 
  31 |     // Powinno pojawić się dopasowanie punktu w podpowiedziach
  32 |     const matchButton = page.locator('button:has-text("WAW22A"):visible').first();
  33 |     await expect(matchButton).toBeVisible({ timeout: 5000 });
  34 |     await matchButton.click();
  35 | 
  36 |     // Powinna otworzyć się karta ze szczegółami punktu z przyciskiem kopiowania
  37 |     const copyBtn = page.locator('button:has-text("Kopiuj kod punktu"):visible').first();
  38 |     await expect(copyBtn).toBeVisible({ timeout: 5000 });
  39 |   });
  40 | 
  41 |   test('Kopiowanie kodu punktu 1 kliknięciem i powiadomienie Toast', async ({ page }) => {
  42 |     await page.goto('/');
  43 |     const searchInput = page.locator('input[placeholder*="Wpisz"]:visible');
  44 |     await expect(searchInput).toBeVisible({ timeout: 10000 });
  45 | 
  46 |     // Wyszukaj KAT01M
  47 |     await searchInput.fill('KAT01M');
  48 |     const match = page.locator('button:has-text("KAT01M"):visible').first();
  49 |     await expect(match).toBeVisible({ timeout: 5000 });
  50 |     await match.click();
  51 | 
  52 |     const copyBtn = page.locator('button:has-text("Kopiuj kod punktu"):visible').first();
  53 |     await expect(copyBtn).toBeVisible({ timeout: 5000 });
  54 |     await copyBtn.click();
  55 | 
  56 |     // Sprawdź czy pojawił się polski Toast potwierdzający skopiowanie
  57 |     const toast = page.locator('[role="status"]');
  58 |     await expect(toast).toBeVisible({ timeout: 5000 });
  59 |     await expect(toast).toContainText(/Skopiowano/i);
  60 |   });
  61 | 
  62 |   test('Moja lokalizacja (GPS) sortuje punkty', async ({ page, context }) => {
  63 |     await context.setGeolocation({ latitude: 50.2589, longitude: 19.0194 });
  64 |     await context.grantPermissions(['geolocation']);
  65 | 
  66 |     await page.goto('/');
  67 |     const gpsBtn = page.locator('button[aria-label*="Moja lokalizacja"]:visible').first();
  68 |     await expect(gpsBtn).toBeVisible({ timeout: 10000 });
  69 |     await gpsBtn.click();
  70 | 
  71 |     const toast = page.locator('[role="status"]');
  72 |     await expect(toast).toBeVisible({ timeout: 5000 });
  73 |     await expect(toast).toContainText(/(Ustalono.*lokalizację GPS|Zlokalizowano w Twojej okolicy)/i);
  74 |   });
  75 | });
  76 | 
```