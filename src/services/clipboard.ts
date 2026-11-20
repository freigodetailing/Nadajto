import { ParcelPoint, CARRIER_CONFIG } from '../types/parcel';

export function formatPointAddress(point: ParcelPoint): string {
  const parts = [
    point.street ? `${point.street} ${point.buildingNumber}`.trim() : '',
    point.postalCode ? `${point.postalCode} ${point.city}`.trim() : point.city,
  ].filter(Boolean);
  return parts.join(', ');
}

export function formatFullPointInfo(point: ParcelPoint): string {
  const carrier = CARRIER_CONFIG[point.carrier]?.name || point.carrier;
  const address = formatPointAddress(point);
  const hint = point.locationHint ? ` | Wskazówka: ${point.locationHint}` : '';
  return `${carrier} ${point.code} | ${address} | Godziny: ${point.openingHours}${hint}`;
}

function fallbackCopy(text: string): boolean {
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.setAttribute('readonly', '');
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch {
    return false;
  }
}

/**
 * Kopiowanie tekstu do schowka:
 * ZGODNIE Z AGENTS.md (Reguła 6):
 * 1. Zapis synchroniczny bez await przed navigator.clipboard.writeText
 * 2. Niezawodny fallback przez <textarea readonly> i document.execCommand('copy')
 */
export function copyToClipboard(text: string): boolean {
  if (!text) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      navigator.clipboard.writeText(text).catch(() => {
        fallbackCopy(text);
      });
      return true;
    } catch {
      return fallbackCopy(text);
    }
  }

  return fallbackCopy(text);
}

export function getGoogleMapsNavigationUrl(pointOrLat: ParcelPoint | number, maybeLng?: number): string {
  if (typeof pointOrLat === 'number') {
    return `https://www.google.com/maps/dir/?api=1&destination=${pointOrLat},${maybeLng}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${pointOrLat.lat},${pointOrLat.lng}`;
}

const FAVORITES_KEY = 'paczkomapa_ulubione';

export function getFavoritePointIds(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function toggleFavoritePoint(id: string): boolean {
  try {
    const favorites = getFavoritePointIds();
    const index = favorites.indexOf(id);
    let isNowFavorite = false;
    if (index >= 0) {
      favorites.splice(index, 1);
      isNowFavorite = false;
    } else {
      favorites.push(id);
      isNowFavorite = true;
    }
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    return isNowFavorite;
  } catch {
    return false;
  }
}
