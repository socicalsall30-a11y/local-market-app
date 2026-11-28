export type Role = "customer" | "shop_owner" | "admin";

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
}
