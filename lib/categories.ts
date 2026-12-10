// Shop Owner & Mistri categories. Teachers are added at the end of the service group.
export interface Category {
  id: string;
  en: string;
  hi: string;
  group: "shop" | "service";
}

export const SHOP_CATEGORIES: Category[] = [
  { id: "general_store", en: "General Store", hi: "किराना दुकान", group: "shop" },
  { id: "mutton", en: "Mutton Shop", hi: "मटन शॉप", group: "shop" },
  { id: "chicken", en: "Chicken Shop", hi: "चिकन शॉप", group: "shop" },
  { id: "fish", en: "Fish Shop", hi: "मछली दुकान", group: "shop" },
  { id: "sabzi", en: "Sabzi Item", hi: "सब्ज़ी दुकान", group: "shop" },
  { id: "tea_cafe", en: "Tea Shop / Cafe", hi: "चाय/नाश्ता", group: "shop" },
  { id: "fast_food", en: "Fast Food (Pani Puri, Burger, Pizza, Chowmein, Samosa)", hi: "फास्ट फूड", group: "shop" },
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
  { id: "painter", en: "Painter", hi: "पेंटर", group: "service" },
  { id: "plumber", en: "Plumber", hi: "प्लंबर", group: "service" },
  { id: "cook", en: "Cook", hi: "रसोइया", group: "service" },
  { id: "gardener", en: "Gardener", hi: "माली", group: "service" },
  { id: "security_guard", en: "Security Guard", hi: "सिक्योरिटी गार्ड", group: "service" },
  { id: "home_tutor", en: "Home Tutor", hi: "होम ट्यूटर", group: "service" },
  { id: "tailor", en: "Tailor", hi: "दर्जी", group: "service" },
  { id: "laundryman", en: "Laundry", hi: "लॉन्ड्री", group: "service" },
  { id: "packers_movers", en: "Packers & Movers", hi: "पैकर्स और मूवर्स", group: "service" },
  { id: "beauty_services", en: "Beauty Services", hi: "ब्यूटी सर्विस", group: "service" },
  { id: "massage_therapist", en: "Massage Therapist", hi: "मसाज थेरेपिस्ट", group: "service" },
  { id: "dog_walker", en: "Dog Walker", hi: "डॉग वॉकर", group: "service" },
  { id: "babysitter", en: "Babysitter", hi: "बेबीसिटर", group: "service" },
  { id: "pest_control", en: "Pest Control", hi: "कीट नियंत्रण", group: "service" },
  { id: "furniture_assembly", en: "Furniture Assembly", hi: "फर्नीचर असेंबली", group: "service" },
  // Newly added teachers
  { id: "teacher", en: "Teacher / Tutor", hi: "शिक्षक / ट्यूटर", group: "service" },
  { id: "dance_teacher", en: "Dance Teacher", hi: "नृत्य शिक्षक (डांस टीचर)", group: "service" },
  { id: "cooking_teacher", en: "Cooking Teacher", hi: "कुकिंग टीचर (खाना बनाना सिखाएं)", group: "service" },
];

export const ALL_CATEGORIES: Category[] = [...SHOP_CATEGORIES, ...SERVICE_CATEGORIES];

const byId = new Map(ALL_CATEGORIES.map((c) => [c.id, c]));

export function categoryLabel(id: string, language: "en" | "hi" = "en"): string {
  const c = byId.get(id);
  return c ? (language === "hi" ? c.hi : c.en) : id;
}

export function isServiceCategory(id: string): boolean {
  return byId.get(id)?.group === "service";
}
