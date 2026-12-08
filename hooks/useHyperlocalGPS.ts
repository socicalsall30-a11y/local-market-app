"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Coords,
  GeoErrorCode,
  GeoRequestError,
  isCachedPositionFresh,
  readCachedPosition,
  requestPosition,
} from "../lib/geo";

export interface UseHyperlocalGPSOptions {
  auto?: boolean;
}

export interface HyperlocalGPSState {
  coords: Coords | null;
  loading: boolean;
  error: string | null;
  errorCode: GeoErrorCode | null;
  timestamp: number | null;
  source: "gps" | "cache" | null;
  requestLocation: () => Promise<void>;
  retry: () => Promise<void>;
}

function getErrorDetails(error: unknown): { message: string; code: GeoErrorCode } {
  if (error instanceof GeoRequestError) {
    return { message: error.message, code: error.code };
  }
  return {
    message: "Unable to get your location. Check your settings and try again.",
    code: "UNKNOWN",
  };
}

/** Shared best-effort GPS hook; cached coordinates remain visible during retries. */
export function useHyperlocalGPS(
  { auto = true }: UseHyperlocalGPSOptions = {}
): HyperlocalGPSState {
  const [coords, setCoords] = useState<Coords | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<GeoErrorCode | null>(null);
  const [timestamp, setTimestamp] = useState<number | null>(null);
  const [source, setSource] = useState<"gps" | "cache" | null>(null);
  const mounted = useRef(false);

  const requestLocation = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    setErrorCode(null);
    try {
      const result = await requestPosition();
      if (!mounted.current) return;
      setCoords({ lat: result.lat, lng: result.lng });
      setTimestamp(result.timestamp);
      setSource("gps");
    } catch (requestError) {
      if (!mounted.current) return;
      const details = getErrorDetails(requestError);
      setError(details.message);
      setErrorCode(details.code);
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const cached = readCachedPosition();
    if (cached) {
      setCoords({ lat: cached.lat, lng: cached.lng });
      setTimestamp(cached.timestamp);
      setSource("cache");
    }

    if (!auto) {
      setLoading(false);
      return () => {
        mounted.current = false;
      };
    }

    const fresh = cached ? isCachedPositionFresh(cached) : false;
    // Cached data is usable immediately. Its refresh is deliberately silent in
    // the loading state; a stale cache remains visible while GPS is requested.
    setLoading(!fresh);
    setError(null);
    setErrorCode(null);
    void requestPosition().then(
      (result) => {
        if (!mounted.current) return;
        setCoords({ lat: result.lat, lng: result.lng });
        setTimestamp(result.timestamp);
        setSource("gps");
        setLoading(false);
      },
      (requestError) => {
        if (!mounted.current) return;
        const details = getErrorDetails(requestError);
        setError(details.message);
        setErrorCode(details.code);
        setLoading(false);
      }
    );

    return () => {
      mounted.current = false;
    };
  }, [auto]);

  return {
    coords,
    loading,
    error,
    errorCode,
    timestamp,
    source,
    requestLocation,
    retry: requestLocation,
  };
}
