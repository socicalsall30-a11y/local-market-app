export interface Coords {
  lat: number;
  lng: number;
}

export interface CachedCoords extends Coords {
  timestamp: number;
}

export interface PositionRequestOptions {
  timeoutMs?: number;
  fallbackTimeoutMs?: number;
}

export type GeoErrorCode =
  | 1
  | 2
  | 3
  | "INSECURE_CONTEXT"
  | "UNSUPPORTED"
  | "UNKNOWN";

export class GeoRequestError extends Error {
  readonly code: GeoErrorCode;

  constructor(code: GeoErrorCode, message: string) {
    super(message);
    this.name = "GeoRequestError";
    this.code = code;
  }
}

const CACHE_KEY = "lm_user_coords";
const CACHE_MAX_AGE_MS = 15 * 60 * 1000;

export function isValidCoords(value: unknown): value is Coords {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.lat === "number" &&
    Number.isFinite(candidate.lat) &&
    candidate.lat >= -90 &&
    candidate.lat <= 90 &&
    typeof candidate.lng === "number" &&
    Number.isFinite(candidate.lng) &&
    candidate.lng >= -180 &&
    candidate.lng <= 180
  );
}

/** Read a valid cached coordinate; stale values remain available to the UI. */
export function readCachedPosition(): CachedCoords | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      removeCachedPosition();
      return null;
    }
    const candidate = parsed as Record<string, unknown>;
    if (
      !isValidCoords(candidate) ||
      typeof candidate.timestamp !== "number" ||
      !Number.isFinite(candidate.timestamp) ||
      candidate.timestamp <= 0
    ) {
      removeCachedPosition();
      return null;
    }
    return {
      lat: candidate.lat as number,
      lng: candidate.lng as number,
      timestamp: candidate.timestamp,
    };
  } catch {
    // Storage can be disabled (or JSON corrupted); GPS should still be attempted.
    removeCachedPosition();
    return null;
  }
}

export function isCachedPositionFresh(
  cached: CachedCoords,
  now = Date.now()
): boolean {
  const age = now - cached.timestamp;
  return age >= 0 && age <= CACHE_MAX_AGE_MS;
}

function removeCachedPosition(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CACHE_KEY);
  } catch {
    // Ignore storage failures; cache is only an optimization.
  }
}

function persistPosition(coords: Coords, timestamp: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ lat: coords.lat, lng: coords.lng, timestamp })
    );
  } catch {
    // A successful GPS fix remains useful even if it cannot be persisted.
  }
}

function environmentError(): GeoRequestError | null {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return new GeoRequestError(
      "UNSUPPORTED",
      "Location is unavailable in this environment."
    );
  }
  if (window.isSecureContext === false) {
    return new GeoRequestError(
      "INSECURE_CONTEXT",
      "Location requires a secure connection (HTTPS). Open this site over HTTPS and try again."
    );
  }
  if (!navigator.geolocation) {
    return new GeoRequestError(
      "UNSUPPORTED",
      "This browser does not support location. Try a browser with geolocation enabled."
    );
  }
  return null;
}

function positionError(error: GeolocationPositionError): GeoRequestError {
  switch (error.code) {
    case 1:
      return new GeoRequestError(
        1,
        "Location permission was denied. Allow location access in your browser settings, then retry."
      );
    case 2:
      return new GeoRequestError(
        2,
        "Your current location could not be determined. Check device location services and try again."
      );
    case 3:
      return new GeoRequestError(
        3,
        "Getting your location took too long. Move to an area with better reception and retry."
      );
    default:
      return new GeoRequestError("UNKNOWN", "Unable to get your location. Please try again.");
  }
}

function requestOnePosition(
  options: PositionOptions
): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    try {
      navigator.geolocation.getCurrentPosition(
        resolve,
        (error) => reject(positionError(error)),
        options
      );
    } catch {
      reject(new GeoRequestError("UNKNOWN", "Unable to start a location request. Please try again."));
    }
  });
}

let inFlightRequest: Promise<CachedCoords> | null = null;

/** Request a fresh location, deduplicating concurrent callers across the app. */
export function requestPosition(options: PositionRequestOptions = {}): Promise<CachedCoords> {
  if (inFlightRequest) return inFlightRequest;

  const environmentIssue = environmentError();
  if (environmentIssue) return Promise.reject(environmentIssue);

  const timeoutMs = options.timeoutMs ?? 7000;
  const fallbackTimeoutMs = options.fallbackTimeoutMs ?? 10000;

  const request = (async (): Promise<CachedCoords> => {
    let position: GeolocationPosition;
    try {
      position = await requestOnePosition({
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 30000,
      });
    } catch (error) {
      const geoError =
        error instanceof GeoRequestError
          ? error
          : new GeoRequestError("UNKNOWN", "Unable to get your location. Please try again.");
      if (geoError.code !== 2 && geoError.code !== 3) throw geoError;

      // Retry only transient POSITION_UNAVAILABLE and TIMEOUT failures.
      position = await requestOnePosition({
        enableHighAccuracy: false,
        timeout: fallbackTimeoutMs,
        maximumAge: 60000,
      });
    }

    const coords: Coords = {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
    };
    if (!isValidCoords(coords)) {
      throw new GeoRequestError("UNKNOWN", "The device returned invalid coordinates. Please retry.");
    }

    const timestamp = Date.now();
    persistPosition(coords, timestamp);
    return { ...coords, timestamp };
  })();

  inFlightRequest = request;
  void request.then(
    () => {
      if (inFlightRequest === request) inFlightRequest = null;
    },
    () => {
      if (inFlightRequest === request) inFlightRequest = null;
    }
  );
  return request;
}

/**
 * Legacy API: a fresh cache is returned immediately and refreshed in the
 * background; otherwise it resolves with a GPS fix or null.
 */
export function getPosition(options: PositionRequestOptions = {}): Promise<Coords | null> {
  const cached = readCachedPosition();
  if (cached && isCachedPositionFresh(cached)) {
    void requestPosition(options).catch(() => undefined);
    return Promise.resolve({ lat: cached.lat, lng: cached.lng });
  }
  return requestPosition(options)
    .then(({ lat, lng }) => ({ lat, lng }))
    .catch(() => null);
}
