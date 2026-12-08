// Shop Owner & Mistri categories. Teachers are added at the end of the service group.
export interface Category {
  id: string;
  en: string;
  hi: string;
  group: "shop" | "service";
}

export const SHOP_CATEGORIES: Category[] = [
  { id: "shop", en: "Shop / General Store", hi: "दुकान / जनरल स्टोर", group: "shop" },
  { id: "general_store", en: "General Store", hi: "किराना दुकान", group: "shop" },
  { id: "mutton", en: "Mutton Shop", hi: "मटन शॉप", group: "shop" },
  { id: "chicken", en: "Chicken Shop", hi: "चिकन शॉप", group: "shop" },
  { id: "fish", en: "Fish Shop", hi: "मछली दुकान", group: "shop" },
  { id: "sabzi", en: "Sabzi Item", hi: "सब्ज़ी दुकान", group: "shop" },
  { id: "tea_cafe", en: "Tea Shop / Cafe", hi: "चाय/नाश्ता", group: "shop" },
  { id: "fast_food", en: "Fast Food (Pani Puri, Burger, Pizza, Chowmein, Samosa)", hi: "फास्ट फूड", group: "shop" },
  { id: "pani_puri", en: "Pani Puri", hi: "पानी पूरी", group: "shop" },
  { id: "fruit_shop", en: "Fruit Shop", hi: "फल की दुकान", group: "shop" },
];

export const SERVICE_CATEGORIES: Category[] = [
  { id: "carpenter", en: "Carpenter", hi: "बढ़ई", group: "service" },
  { id: "bijli_mistri", en: "Bijli Mistri (Electrician)", hi: "इलेक्ट्रीशियन", group: "service" },
  { id: "car_driver", en: "Car Driver", hi: "कार ड्राइवर", group: "service" },
  { id: "raj_mistri", en: "Raj Mistri", hi: "राजमिस्त्री", group: "service" },
  { id: "decoration", en: "Decoration", hi: "सजावट", group: "service" },
  { id: "potter", en: "Potter", hi: "कुम्हार", group: "service" },
  { id: "cleaner", en: "Cleaner", hi: "सफाईकर्मी", group: "service" },
  { id: "maid", en: "Maid - Male/Female", hi: "घरेलू कामगार", group: "service" },
  { id: "ac_mistri", en: "AC Mistri", hi: "एसी मिस्त्री", group: "service" },
  { id: "bike_mistri", en: "Bike Mistri", hi: "बाइक मिस्त्री", group: "service" },
  { id: "car_mistri", en: "Car Mistri", hi: "कार मिस्त्री", group: "service" },
  { id: "plumber", en: "Plumber", hi: "प्लंबर", group: "service" },
  { id: "delivery_boy", en: "Delivery Boy", hi: "डिलीवरी बॉय", group: "service" },
  { id: "laundryman", en: "Laundry / Dry Clean", hi: "लॉन्ड्री / ड्राई क्लीन", group: "service" },
  { id: "bike_ride", en: "Bike Ride", hi: "बाइक राइड", group: "service" },
  { id: "car_ride", en: "Car Ride", hi: "कार राइड", group: "service" },
  // Newly added teachers
  { id: "teacher", en: "Teacher / Tutor", hi: "शिक्षक / ट्यूटर", group: "service" },
  { id: "dance_teacher", en: "Dance Teacher", hi: "नृत्य शिक्षक (डांस टीचर)", group: "service" },
  { id: "cooking_teacher", en: "Cooking Teacher", hi: "कुकिंग टीचर (खाना बनाना सिखाएं)", group: "service" },
];

export const ALL_CATEGORIES: Category[] = [...SHOP_CATEGORIES, ...SERVICE_CATEGORIES];

const byId = new Map(ALL_CATEGORIES.map((c) => [c.id, c]));

export function categoryLabel(id: string, language?: "en" | "hi"): string {
  const c = byId.get(id);
  if (!c) return id;
  if (language === "hi") return c.hi;
  if (language === "en") return c.en;
  return `${c.en} (${c.hi})`;
}

export function isServiceCategory(id: string): boolean {
  return byId.get(id)?.group === "service";
}
