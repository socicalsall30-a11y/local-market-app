import type { NearbyShop } from "./types";

export interface DeliveryQuote {
  fee: number;
  isFree: boolean;
  amountToFree: number; // how much more to add to get free delivery
}

export function quoteDelivery(
  shop: Pick<NearbyShop, "free_delivery_min" | "delivery_fee">,
  subtotal: number
): DeliveryQuote {
  const min = shop.free_delivery_min;
  if (min !== null && min !== undefined && subtotal >= Number(min)) {
    return { fee: 0, isFree: true, amountToFree: 0 };
  }
  return {
    fee: Number(shop.delivery_fee ?? 0),
    isFree: false,
    amountToFree: min !== null && min !== undefined ? Math.max(0, Number(min) - subtotal) : 0,
  };
}

// Short delivery badge text for shop cards / search results.
export function deliveryBadge(
  shop: Pick<NearbyShop, "free_delivery_min" | "delivery_fee" | "allows_pickup">,
  language?: "en" | "hi"
): string {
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
