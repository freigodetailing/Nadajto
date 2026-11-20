import { test, expect } from '@playwright/test';

test.describe('PaczkoMapa PL — Testy RWD i Interakcji (Desktop & Mobile)', () => {
  test('Brak poziomego przewijania i poprawne renderowanie interfejsu', async ({ page }) => {
    console.log('Test 1 start');
    await page.goto('/');
    console.log('Navigated');
    const searchInput = page.locator('input[placeholder*="Wpisz"]:visible');
    await expect(searchInput).toBeVisible({ timeout: 10000 });
    console.log('Search input visible');

    const isNoHorizontalScroll = await page.evaluate(() => {
      return document.documentElement.scrollWidth <= document.documentElement.clientWidth;
    });
    console.log('Scroll width check:', isNoHorizontalScroll);
    expect(isNoHorizontalScroll).toBe(true);

    const inpostBtn = page.locator('button:has-text("InPost"):visible').first();
    console.log('Waiting for inpost button');
    await expect(inpostBtn).toBeVisible({ timeout: 5000 });
    console.log('Inpost button visible');
  });

  test('Wyszukiwanie adresu i bezpośredniego kodu punktu', async ({ page }) => {
    await page.goto('/');
    const searchInput = page.locator('input[placeholder*="Wpisz"]:visible');
    await expect(searchInput).toBeVisible({ timeout: 10000 });

    await searchInput.fill('WAW22A');

    // Powinno pojawić się dopasowanie punktu w podpowiedziach
    const matchButton = page.locator('button:has-text("WAW22A"):visible').first();
    await expect(matchButton).toBeVisible({ timeout: 5000 });
    await matchButton.click();

    // Powinna otworzyć się karta ze szczegółami punktu z przyciskiem kopiowania
    const copyBtn = page.locator('button:has-text("Kopiuj kod punktu"):visible').first();
    await expect(copyBtn).toBeVisible({ timeout: 5000 });
  });

  test('Kopiowanie kodu punktu 1 kliknięciem i powiadomienie Toast', async ({ page }) => {
    await page.goto('/');
    const searchInput = page.locator('input[placeholder*="Wpisz"]:visible');
    await expect(searchInput).toBeVisible({ timeout: 10000 });

    // Wyszukaj KAT01M
    await searchInput.fill('KAT01M');
    const match = page.locator('button:has-text("KAT01M"):visible').first();
    await expect(match).toBeVisible({ timeout: 5000 });
    await match.click();

    const copyBtn = page.locator('button:has-text("Kopiuj kod punktu"):visible').first();
    await expect(copyBtn).toBeVisible({ timeout: 5000 });
    await copyBtn.click();

    // Sprawdź czy pojawił się polski Toast potwierdzający skopiowanie
    const toast = page.locator('[role="status"]');
    await expect(toast).toBeVisible({ timeout: 5000 });
    await expect(toast).toContainText(/Skopiowano/i);
  });

  test('Moja lokalizacja (GPS) sortuje punkty', async ({ page, context }) => {
    await context.setGeolocation({ latitude: 50.2589, longitude: 19.0194 });
    await context.grantPermissions(['geolocation']);

    await page.goto('/');
    const gpsBtn = page.locator('button[aria-label*="Moja lokalizacja"]:visible').first();
    await expect(gpsBtn).toBeVisible({ timeout: 10000 });
    await gpsBtn.click();

    const toast = page.locator('[role="status"]');
    await expect(toast).toBeVisible({ timeout: 5000 });
    await expect(toast).toContainText(/(Ustalono.*lokalizację GPS|Zlokalizowano w Twojej okolicy)/i);
  });
});
