import type { DeliveryMode } from "./types";

export interface DeliveryQuote {
  fee: number;
  isFree: boolean;
  amountToFree: number;
}

type DeliveryRules = {
  free_delivery_min?: number | null;
  delivery_fee: number | null;
  allows_pickup?: boolean | null;
  delivery_mode?: DeliveryMode | null;
  free_delivery_min_order?: number | null;
  free_delivery_radius_km?: number | null;
  outside_radius_fee?: number | null;
  per_distance_fee?: number | null;
  per_distance_meters?: number | null;
  per_distance_enabled?: boolean | null;
};

export function distanceBetweenKm(
  a: { lat: number; lng: number } | null | undefined,
  b: { lat: number | null; lng: number | null } | null | undefined
): number | null {
  if (!a || !b || b.lat == null || b.lng == null) return null;
  if (![a.lat, a.lng, b.lat, b.lng].every(Number.isFinite)) return null;
  if (Math.abs(a.lat) > 90 || Math.abs(b.lat) > 90 || Math.abs(a.lng) > 180 || Math.abs(b.lng) > 180) return null;
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(b.lat - a.lat);
  const dLng = radians(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}

export function quoteDelivery(shop: DeliveryRules, subtotal: number, distanceKm: number | null = null): DeliveryQuote {
  const mode = shop.delivery_mode;
  if (mode === "pickup_only") return { fee: 0, isFree: false, amountToFree: 0 };

  const baseFee = Number(shop.outside_radius_fee ?? shop.delivery_fee ?? 0);
  if (mode === "free_conditional") {
    const minimum = shop.free_delivery_min_order ?? shop.free_delivery_min ?? null;
    const radius = shop.free_delivery_radius_km ?? 0;
    const isWithinFreeRadius = distanceKm !== null && distanceKm <= radius;
    if (minimum !== null && subtotal >= Number(minimum) && isWithinFreeRadius) {
      return { fee: 0, isFree: true, amountToFree: 0 };
    }
    return {
      fee: baseFee,
      isFree: false,
      amountToFree: minimum !== null && isWithinFreeRadius ? Math.max(0, Number(minimum) - subtotal) : 0,
    };
  }

  if (mode === "paid_distance") {
    const stepMeters = Number(shop.per_distance_meters ?? 0);
    const rate = Number(shop.per_distance_fee ?? 0);
    const distanceFee = shop.per_distance_enabled && distanceKm !== null && stepMeters > 0
      ? Math.ceil((distanceKm * 1000) / stepMeters) * rate
      : 0;
    return { fee: Number((baseFee + distanceFee).toFixed(2)), isFree: false, amountToFree: 0 };
  }

  // Compatibility with shops/RPC results from before the new migration is applied.
  const minimum = shop.free_delivery_min;
  if (minimum !== null && minimum !== undefined && subtotal >= Number(minimum)) {
    return { fee: 0, isFree: true, amountToFree: 0 };
  }
  return {
    fee: Number(shop.delivery_fee ?? 0),
    isFree: false,
    amountToFree: minimum !== null && minimum !== undefined ? Math.max(0, Number(minimum) - subtotal) : 0,
  };
}

export function deliveryBadge(
  shop: {
    free_delivery_min: number | null;
    delivery_fee: number | null;
    allows_pickup: boolean;
    delivery_mode?: DeliveryMode | null;
    free_delivery_min_order?: number | null;
    free_delivery_radius_km?: number | null;
    outside_radius_fee?: number | null;
    per_distance_fee?: number | null;
    per_distance_meters?: number | null;
    per_distance_enabled?: boolean | null;
  },
  language?: "en" | "hi"
): string {
  const mode = shop.delivery_mode;
  if (mode === "pickup_only") return language === "hi" ? "केवल दुकान से लें" : language === "en" ? "Pickup only" : "Pickup only / केवल दुकान से लें";
  if (mode === "free_conditional") {
    const minimum = shop.free_delivery_min_order ?? shop.free_delivery_min;
    const radius = shop.free_delivery_radius_km ?? 0;
    const en = minimum != null ? `Free within ${radius} km above ₹${Number(minimum)}` : `Free delivery within ${radius} km`;
    const hi = minimum != null ? `₹${Number(minimum)} से ऊपर ${radius} किमी में मुफ़्त डिलीवरी` : `${radius} किमी में मुफ़्त डिलीवरी`;
    return language === "hi" ? hi : language === "en" ? en : `${en} / ${hi}`;
  }
  if (mode === "paid_distance") {
    const base = Number(shop.outside_radius_fee ?? shop.delivery_fee ?? 0);
    const rate = Number(shop.per_distance_fee ?? 0);
    const step = Number(shop.per_distance_meters ?? 0);
    const en = shop.per_distance_enabled && step > 0 ? `₹${base} + ₹${rate}/${step} m` : `Delivery ₹${base}`;
    const hi = shop.per_distance_enabled && step > 0 ? `₹${base} + ₹${rate}/${step} मी.` : `डिलीवरी ₹${base}`;
    return language === "hi" ? hi : language === "en" ? en : `${en} / ${hi}`;
  }
  if (shop.free_delivery_min !== null && shop.free_delivery_min !== undefined) {
    if (language === "hi") return `₹${Number(shop.free_delivery_min)} से ऊपर फ्री डिलीवरी`;
    if (language === "en") return `Free delivery above ₹${Number(shop.free_delivery_min)}`;
    return `Free delivery above ₹${Number(shop.free_delivery_min)} / ₹${Number(shop.free_delivery_min)} से ऊपर फ्री डिलीवरी`;
  }
  if (language === "hi") return `डिलीवरी ₹${Number(shop.delivery_fee)}`;
  if (language === "en") return `Delivery ₹${Number(shop.delivery_fee)}`;
  return `Delivery ₹${Number(shop.delivery_fee)} / डिलीवरी ₹${Number(shop.delivery_fee)}`;
}

export function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
}
export const telLink = (phone: string) => `tel:+91${phoneDigits(phone)}`;
export const whatsappLink = (phone: string, text?: string) =>
  `https://wa.me/91${phoneDigits(phone)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
