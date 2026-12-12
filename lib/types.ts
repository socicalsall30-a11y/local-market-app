export type Role = "customer" | "shop_owner" | "admin";
export type DeliveryMode = "pickup_only" | "free_conditional" | "paid_distance";

export interface Profile {
  id: string;
  role: Role;
  name: string;
  phone: string | null;
  email: string | null;
  pincode: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
}

export interface Shop {
  id: string;
  owner_id: string;
  owner_name: string;
  name: string;
  phone: string;
  email: string | null;
  pincode: string;
  address: string;
  lat: number | null;
  lng: number | null;
  opening_year: number | null;
  gst_no: string | null;
  owner_photo_url: string | null;
  shop_photo_url: string | null;
  categories: string[];
  experience_years: number | null;
  is_open: boolean;
  verified: boolean;
  free_delivery_min: number | null;
  delivery_fee: number;
  allows_pickup: boolean;
  delivery_minutes: number;
  service_price: number | null;
  service_price_unit: string | null;
  specialization: string | null;
  owner_code?: string | null;
  shop_bio?: string | null;
  opening_date?: string | null;
  profile_photo_updated_at?: string | null;
  whatsapp_number?: string | null;
  delivery_mode?: DeliveryMode | null;
  free_delivery_min_order?: number | null;
  free_delivery_radius_km?: number | null;
  outside_radius_fee?: number | null;
  per_distance_fee?: number | null;
  per_distance_meters?: number | null;
  per_distance_enabled?: boolean | null;
}

export interface NearbyShop {
  id: string;
  name: string;
  owner_name: string;
  phone: string;
  categories: string[];
  experience_years: number | null;
  owner_photo_url: string | null;
  shop_photo_url: string | null;
  is_open: boolean;
  verified: boolean;
  pincode: string;
  address: string;
  distance_km: number;
  free_delivery_min: number | null;
  delivery_fee: number;
  allows_pickup: boolean;
  delivery_minutes: number;
  service_price: number | null;
  service_price_unit: string | null;
  specialization: string | null;
  avg_rating: number;
  rating_count: number;
  shop_bio?: string | null;
  whatsapp_number?: string | null;
  delivery_mode?: DeliveryMode | null;
  free_delivery_min_order?: number | null;
  free_delivery_radius_km?: number | null;
  outside_radius_fee?: number | null;
  per_distance_fee?: number;
  per_distance_meters?: number;
  per_distance_enabled?: boolean;
}

export interface ShopItemRow {
  shop_id: string;
  item_id: string;
  custom_name_en: string | null;
  custom_name_hi: string | null;
  price: number;
  unit: string;
  in_stock: boolean;
  updated_at?: string;
}

export interface OrderLine {
  item_id: string;
  name: string;
  price: number;
  unit: string;
  qty: number;
}

export interface OrderRow {
  id: string;
  customer_id: string;
  shop_id: string;
  items: OrderLine[];
  subtotal: number;
  delivery_type: "delivery" | "pickup";
  delivery_fee: number;
  delivery_address: string | null;
  payment_method: "COD" | "UPI_ON_DELIVERY";
  total: number;
  status: "pending" | "accepted" | "cancelled" | "completed";
  created_at: string;
  customer_phone_snapshot?: string | null;
  customer_distance_km?: number | string | null;
  delivery_eta_minutes?: number | null;
}
