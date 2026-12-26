export type LocationSource = "gps" | "selected" | "default";

export type ActiveLocation = {
  city: string;
  region: string;
  country: string;
  displayName: string;
  fullLabel: string;
  latitude: number;
  longitude: number;
  timezone: string;
  source: LocationSource;
  updatedAt: number;
};

export type CitySuggestion = {
  id: string;
  name: string;
  region: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  timezone: string;
  population: number;
};

export type ReverseGeocodeResult = {
  city: string;
  region: string;
  country: string;
  provider: "bigdatacloud" | "nominatim" | "photon";
};

export const ACTIVE_LOCATION_KEY = "ww360-active-location";
export const SELECTED_LOCATION_KEY = "ww360-selected-location";
export const LAST_CITY_KEY = "ww360-last-city";
export const AUTO_LOCATION_KEY = "ww360-auto-location";
export const SAVED_CITIES_KEY = "ww360-saved-cities";
export const LOCATION_CHANGE_EVENT = "ww360-location-change";

// Neutral fallback used ONLY when the user has neither granted GPS nor selected a city yet.
export const FALLBACK_LOCATION: ActiveLocation = {
  city: "Havelian",
  region: "Khyber Pakhtunkhwa",
  country: "Pakistan",
  displayName: "Havelian, Khyber Pakhtunkhwa",
  fullLabel: "Havelian, Khyber Pakhtunkhwa, Pakistan",
  latitude: 34.0535,
  longitude: 73.1599,
  timezone: "Asia/Karachi",
  source: "default",
  updatedAt: 0,
};

const INVALID_PLACE_NAMES = new Set([
  "",
  "your location",
  "my current location",
  "current location",
  "nearby area",
  "selected location",
  "unknown",
  "undefined",
  "null",
]);

export function isValidPlaceName(value?: string | null): value is string {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized.length > 0 && !INVALID_PLACE_NAMES.has(normalized);
}

export function cleanPlaceText(value?: string | null): string {
  if (!value) return "";
  return value.trim().replace(/\s+/g, " ");
}

export function formatLocationLabels(city: string, region?: string, country?: string) {
  const cleanCity = cleanPlaceText(city);
  const cleanRegion = cleanPlaceText(region);
  const cleanCountry = cleanPlaceText(country);

  const regionDifferent =
    cleanRegion && cleanRegion.toLowerCase() !== cleanCity.toLowerCase();
  const countryDifferent =
    cleanCountry &&
    cleanCountry.toLowerCase() !== cleanCity.toLowerCase() &&
    cleanCountry.toLowerCase() !== cleanRegion.toLowerCase();

  const displayParts = [cleanCity, regionDifferent ? cleanRegion : ""].filter(Boolean);
  const fullParts = [
    cleanCity,
    regionDifferent ? cleanRegion : "",
    countryDifferent ? cleanCountry : "",
  ].filter(Boolean);

  return {
    city: cleanCity,
    region: regionDifferent ? cleanRegion : "",
    country: cleanCountry,
    displayName: displayParts.join(", "),
    fullLabel: fullParts.join(", "),
  };
}

export function buildActiveLocation(input: {
  city: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  source: LocationSource;
}): ActiveLocation {
  const formatted = formatLocationLabels(input.city, input.region, input.country);
  return {
    city: formatted.city,
    region: formatted.region,
    country: formatted.country,
    displayName: formatted.displayName,
    fullLabel: formatted.fullLabel,
    latitude: input.latitude,
    longitude: input.longitude,
    timezone: input.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    source: input.source,
    updatedAt: Date.now(),
  };
}

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const sinDLat = Math.sin(toRad(lat2 - lat1) / 2);
  const sinDLon = Math.sin(toRad(lon2 - lon1) / 2);
  const a =
    sinDLat * sinDLat +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * sinDLon * sinDLon;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function parseStoredLocation(raw: string | null): ActiveLocation | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ActiveLocation>;
    if (
      !isValidPlaceName(parsed.city) ||
      typeof parsed.latitude !== "number" ||
      !Number.isFinite(parsed.latitude) ||
      typeof parsed.longitude !== "number" ||
      !Number.isFinite(parsed.longitude)
    ) {
      return null;
    }
    const labels = formatLocationLabels(parsed.city, parsed.region, parsed.country);
    return {
      city: labels.city,
      region: labels.region,
      country: labels.country,
      displayName: labels.displayName,
      fullLabel: labels.fullLabel,
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      timezone: parsed.timezone || "UTC",
      source: parsed.source === "gps" || parsed.source === "selected" ? parsed.source : "default",
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function getStoredActiveLocation(): ActiveLocation | null {
  if (typeof window === "undefined") return null;
  try {
    return parseStoredLocation(localStorage.getItem(ACTIVE_LOCATION_KEY));
  } catch {
    return null;
  }
}

export function getStoredSelectedLocation(): ActiveLocation | null {
  if (typeof window === "undefined") return null;
  try {
    return parseStoredLocation(localStorage.getItem(SELECTED_LOCATION_KEY));
  } catch {
    return null;
  }
}

export function getLastSelectedCityName(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const selected = getStoredSelectedLocation();
    if (selected?.fullLabel) return selected.fullLabel;
    const last = localStorage.getItem(LAST_CITY_KEY);
    if (isValidPlaceName(last)) return cleanPlaceText(last);
    return null;
  } catch {
    return null;
  }
}

export function saveActiveLocation(location: ActiveLocation): void {
  if (typeof window === "undefined") return;
  if (!isValidPlaceName(location.city)) return;
  try {
    localStorage.setItem(ACTIVE_LOCATION_KEY, JSON.stringify(location));
    if (location.source === "selected") {
      localStorage.setItem(SELECTED_LOCATION_KEY, JSON.stringify(location));
      localStorage.setItem(LAST_CITY_KEY, location.displayName || location.city);
    }
  } catch {
    // Ignore storage quota or private mode failures
  }
  window.dispatchEvent(new CustomEvent<ActiveLocation>(LOCATION_CHANGE_EVENT, { detail: location }));
}

export function getAutoLocationPreference(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const value = localStorage.getItem(AUTO_LOCATION_KEY);
    if (value === null) return true;
    return value === "true";
  } catch {
    return true;
  }
}

export function setAutoLocationPreference(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUTO_LOCATION_KEY, String(enabled));
  } catch {
    // Ignore storage errors
  }
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      globalThis.clearTimeout(timeoutId);
      throw new DOMException("Aborted", "AbortError");
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    globalThis.clearTimeout(timeoutId);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  }
}

function pickFirstValid(candidates: Array<string | undefined | null>): string {
  for (const candidate of candidates) {
    if (isValidPlaceName(candidate)) {
      return cleanPlaceText(candidate);
    }
  }
  return "";
}

/**
 * Reliable multi-provider reverse geocoding for GPS coordinates.
 * Never returns placeholder labels like "Your location" or a hardcoded city.
 */
export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<ReverseGeocodeResult> {
  // Provider 1: BigDataCloud client reverse geocoder (fast, CORS-safe, rich locality data)
  try {
    type BigDataCloudAdmin = {
      name?: string;
      description?: string;
      adminLevel?: number;
      order?: number;
    };
    type BigDataCloudResponse = {
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
      localityInfo?: {
        administrative?: BigDataCloudAdmin[];
        informative?: BigDataCloudAdmin[];
      };
    };

    const data = await fetchJsonWithTimeout<BigDataCloudResponse>(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
        latitude
      )}&longitude=${encodeURIComponent(longitude)}&localityLanguage=en`,
      6500,
      signal
    );

    const admins = data.localityInfo?.administrative || [];
    // Sort most-specific administrative level first (highest adminLevel / order)
    const specificAdmin = [...admins]
      .filter((a) => isValidPlaceName(a.name) && (a.adminLevel ?? 0) >= 6)
      .sort((a, b) => (b.adminLevel ?? 0) - (a.adminLevel ?? 0))[0]?.name;

    const midAdmin = [...admins]
      .filter((a) => isValidPlaceName(a.name) && (a.adminLevel ?? 0) >= 4)
      .sort((a, b) => (b.adminLevel ?? 0) - (a.adminLevel ?? 0))[0]?.name;

    const city = pickFirstValid([
      data.city,
      data.locality,
      specificAdmin,
      midAdmin,
      data.principalSubdivision,
    ]);

    if (isValidPlaceName(city)) {
      const region = pickFirstValid([data.principalSubdivision, midAdmin]);
      const country = cleanPlaceText(data.countryName);
      return {
        city,
        region: region.toLowerCase() === city.toLowerCase() ? "" : region,
        country,
        provider: "bigdatacloud",
      };
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
  }

  // Provider 2: OpenStreetMap Nominatim reverse geocoding
  try {
    type NominatimResponse = {
      name?: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        municipality?: string;
        hamlet?: string;
        suburb?: string;
        city_district?: string;
        county?: string;
        state_district?: string;
        state?: string;
        region?: string;
        country?: string;
      };
    };

    const data = await fetchJsonWithTimeout<NominatimResponse>(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        latitude
      )}&lon=${encodeURIComponent(longitude)}&accept-language=en&zoom=12`,
      6500,
      signal
    );

    const addr = data.address;
    const city = pickFirstValid([
      addr?.city,
      addr?.town,
      addr?.village,
      addr?.municipality,
      addr?.suburb,
      addr?.city_district,
      addr?.hamlet,
      addr?.county,
      addr?.state_district,
      addr?.state,
      data.name,
    ]);

    if (isValidPlaceName(city)) {
      const region = pickFirstValid([addr?.state, addr?.region, addr?.state_district]);
      const country = cleanPlaceText(addr?.country);
      return {
        city,
        region: region.toLowerCase() === city.toLowerCase() ? "" : region,
        country,
        provider: "nominatim",
      };
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
  }

  // Provider 3: Komoot Photon reverse geocoding
  try {
    type PhotonResponse = {
      features?: Array<{
        properties?: {
          city?: string;
          town?: string;
          village?: string;
          locality?: string;
          district?: string;
          county?: string;
          state?: string;
          country?: string;
          name?: string;
        };
      }>;
    };

    const data = await fetchJsonWithTimeout<PhotonResponse>(
      `https://photon.komoot.io/reverse?lat=${encodeURIComponent(
        latitude
      )}&lon=${encodeURIComponent(longitude)}&lang=en`,
      6500,
      signal
    );

    const props = data.features?.[0]?.properties;
    const city = pickFirstValid([
      props?.city,
      props?.town,
      props?.village,
      props?.locality,
      props?.district,
      props?.county,
      props?.state,
      props?.name,
    ]);

    if (isValidPlaceName(city)) {
      const region = pickFirstValid([props?.state, props?.county]);
      const country = cleanPlaceText(props?.country);
      return {
        city,
        region: region.toLowerCase() === city.toLowerCase() ? "" : region,
        country,
        provider: "photon",
      };
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
  }

  throw new Error(
    "Unable to resolve the city name for your GPS coordinates. Please retry or search for your city manually."
  );
}

type OpenMeteoGeoItem = {
  id?: number;
  name?: string;
  admin1?: string;
  admin2?: string;
  country?: string;
  country_code?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  population?: number;
};

/**
 * Forward city search via Open-Meteo Geocoding API.
 * Deduplicates results while preserving population/relevance ranking.
 */
export async function searchCities(
  query: string,
  count = 10,
  signal?: AbortSignal
): Promise<CitySuggestion[]> {
  const term = query.trim();
  if (!term) return [];

  const data = await fetchJsonWithTimeout<{ results?: OpenMeteoGeoItem[] }>(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      term
    )}&count=${count}&language=en&format=json`,
    7000,
    signal
  );

  const seen = new Set<string>();
  const results: CitySuggestion[] = [];

  for (const item of data.results || []) {
    if (
      !isValidPlaceName(item.name) ||
      typeof item.latitude !== "number" ||
      !Number.isFinite(item.latitude) ||
      typeof item.longitude !== "number" ||
      !Number.isFinite(item.longitude)
    ) {
      continue;
    }

    const name = cleanPlaceText(item.name);
    const region = cleanPlaceText(item.admin1 || item.admin2);
    const country = cleanPlaceText(item.country);
    const dedupKey = `${name}|${region}|${country}`.toLowerCase();
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    results.push({
      id: `${item.id ?? dedupKey}-${item.latitude.toFixed(3)}-${item.longitude.toFixed(3)}`,
      name,
      region: region.toLowerCase() === name.toLowerCase() ? "" : region,
      country,
      countryCode: cleanPlaceText(item.country_code),
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: cleanPlaceText(item.timezone) || "auto",
      population: typeof item.population === "number" ? item.population : 0,
    });
  }

  return results;
}

/**
 * Resolve the current best location for secondary feature pages (forecast, AQI, astronomy, history, maps, prayer calendar).
 * Prefers the persisted active location from the dashboard, then last selected location, then fallback.
 */
export function getInitialPageLocation(): ActiveLocation {
  return getStoredActiveLocation() || getStoredSelectedLocation() || FALLBACK_LOCATION;
}
