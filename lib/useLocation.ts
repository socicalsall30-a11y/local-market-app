"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useHyperlocalGPS } from "@/hooks/useHyperlocalGPS";
import { isValidCoords, type Coords } from "./geo";
import { getSupabase } from "./supabase";

/** GPS first, then the signed-in customer's saved profile coordinates. */
export function useLocation() {
  const gps = useHyperlocalGPS();
  const gpsFresh = gps.timestamp != null && Date.now() - gps.timestamp >= 0 && Date.now() - gps.timestamp <= 15 * 60 * 1000;
  const currentGpsCoords = gps.coords && gpsFresh ? gps.coords : null;
  const [savedCoords, setSavedCoords] = useState<Coords | null>(null);
  const [fallbackLoading, setFallbackLoading] = useState(false);
  const fallbackAttempted = useRef(false);

  const loadSavedLocation = useCallback(async () => {
    if (fallbackAttempted.current || currentGpsCoords) return;
    fallbackAttempted.current = true;
    setFallbackLoading(true);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      const { data: profile } = await sb.from("profiles").select("lat,lng").eq("id", session.user.id).maybeSingle();
      if (profile && isValidCoords({ lat: profile.lat, lng: profile.lng })) {
        setSavedCoords({ lat: profile.lat, lng: profile.lng });
      }
    } catch {
      // A saved-location lookup is best-effort; the UI still offers GPS retry.
    } finally {
      setFallbackLoading(false);
    }
  }, [currentGpsCoords]);

  useEffect(() => {
    if (!gps.loading && !currentGpsCoords) void loadSavedLocation();
    if (currentGpsCoords) {
      fallbackAttempted.current = true;
      setSavedCoords(null);
    }
  }, [currentGpsCoords, gps.loading, loadSavedLocation]);

  const retry = useCallback(async () => {
    fallbackAttempted.current = false;
    setSavedCoords(null);
    await gps.retry();
    // The hook updates its state after retry; its effect will then use the saved fallback if needed.
  }, [gps.retry]);

  const coords = currentGpsCoords ?? savedCoords;
  const source = currentGpsCoords ? "gps" : savedCoords ? "saved" : null;
  return {
    coords,
    source,
    loading: gps.loading || fallbackLoading,
    error: gps.error,
    errorCode: gps.errorCode,
    retry,
  };
}
