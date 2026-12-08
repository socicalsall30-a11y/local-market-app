import { isValidCoords } from "./geo";

type CoordinatePair = { lat: number; lng: number };

/** Haversine distance in kilometres, rounded to one decimal place. */
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const origin: CoordinatePair = { lat: lat1, lng: lon1 };
  const destination: CoordinatePair = { lat: lat2, lng: lon2 };
  if (!isValidCoords(origin) || !isValidCoords(destination)) {
    throw new RangeError("Latitude and longitude must be finite values within their valid ranges.");
  }

  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2;
  const clamped = Math.min(1, Math.max(0, a));
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(clamped), Math.sqrt(1 - clamped)) * 10) / 10;
}

/** Format an RPC or Haversine distance as a compact badge label. */
export function formatDistanceAway(distanceKm: number, language: "en" | "hi" = "en"): string {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) return language === "hi" ? "दूरी उपलब्ध नहीं" : "Distance unavailable";
  if (distanceKm < 1) {
    const metres = Math.max(0, Math.round(distanceKm * 1000));
    return language === "hi" ? `${metres} मी दूर` : `${metres} m away`;
  }
  const km = distanceKm.toFixed(1);
  return language === "hi" ? `${km} किमी दूर` : `${km} km away`;
}
