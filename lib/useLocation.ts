"use client";
import { useCallback, useEffect, useState } from "react";
import { getPosition, Coords } from "./geo";
import { getSupabase } from "./supabase";

// Customer location: GPS first, then saved profile / shop location. Cached for the session.
export function useLocation() {
  const [coords, setCoords] = useState<Coords | null>(null);
  const [source, setSource] = useState<"gps" | "saved" | null>(null);
  const [loading, setLoading] = useState(true);

  const detect = useCallback(async () => {
    setLoading(true);
    const gps = await getPosition();
    if (gps) {
      setCoords(gps);
      setSource("gps");
      setLoading(false);
      return;
    }
    const sb = getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (session) {
      const { data: p } = await sb.from("profiles").select("lat,lng").eq("id", session.user.id).maybeSingle();
      if (p?.lat != null && p?.lng != null) {
        setCoords({ lat: p.lat, lng: p.lng });
        setSource("saved");
        setLoading(false);
        return;
      }
      const { data: s } = await sb.from("shops").select("lat,lng").eq("owner_id", session.user.id).maybeSingle();
      if (s?.lat != null && s?.lng != null) {
        setCoords({ lat: s.lat, lng: s.lng });
        setSource("saved");
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    detect();
  }, [detect]);

  return { coords, source, loading, retry: detect };
}
