import { CATEGORY_ITEMS, Item } from "./items";
import { SERVICE_CATEGORIES } from "./categories";

const ITEMS: Item[] = Object.values(CATEGORY_ITEMS).flat();

// Romanised spellings people actually type (chini, aata, jeera ...). Devanagari + English names are matched automatically.
const ALIASES: Record<string, string> = {
  atta: "aata ata flour", gehu: "gehun wheat", basmati_rice: "chawal rice", india_gate_basmati_1kg: "chawal basmati india gate", katarni_rice_1kg: "katarni chawal rice", loose_rice_1kg: "khula chawal rice", normal_rice: "chawal rice",
  arhar_dal: "tur toor daal", moong_dal: "mung daal", masoor_dal: "daal", chana_dal: "daal", kabuli_chana: "chole chhole",
  mustard_oil: "sarson tel oil", fortune_mustard_oil_1l: "fortune sarson tel oil", saffola_gold_oil_1l: "saffola gold oil tel", loose_mustard_oil: "khula sarson tel oil", refined_oil: "tel oil", desi_ghee: "ghee", sugar: "chini cheeni shakkar", jaggery: "gur gud",
  salt: "namak", black_salt: "kala namak", tea_leaves: "chai patti chaay", coffee: "coffee kofi",
  besan: "gram flour", maida: "maida", suji: "sooji rava semolina", poha: "chiwda chura", sabudana: "sago",
  turmeric: "haldi", red_chilli: "mirch lal mirch", coriander: "dhaniya", cumin: "jira jeera",
  garam_masala: "masala", biscuits: "biskut biscuit", chips: "wafers", toast_rusk: "toast rusk", milk: "doodh dudh",
  curd: "dahi", amul_taaza_milk_1l: "amul taaza doodh milk", sudha_gold_milk_1l: "sudha gold doodh milk", tomato_sauce: "ketchup sauce", pickle: "achaar achar", bath_soap: "sabun soap", laundry_soap: "sabun soap",
  detergent: "surf washing powder", dishwash: "vim bartan sabun", toothpaste: "paste colgate", toothbrush: "brush",
  v_potato: "aloo alu", v_onion: "pyaz pyaaz", v_tomato: "tamatar", v_green_chilli: "hari mirch", v_ginger: "adrak", v_garlic: "lahsun lasan", v_lemon: "nimbu", v_cauliflower: "phool gobhi gobi", v_cabbage: "patta gobhi band gobhi", v_brinjal: "baigan", v_okra: "bhindi", v_bottle_gourd: "lauki", v_pumpkin: "kaddu", v_peas: "matar", v_spinach: "palak saag", v_carrot: "gajar", v_banana: "kela", v_apple: "seb", v_orange: "santra", v_mango: "aam", v_guava: "amrood", v_pomegranate: "anar", v_watermelon: "tarbooz",
  c_broiler: "murga murgi chicken", c_desi: "murga", c_egg: "anda ande", m_bone: "bakra goat gosht meat", m_boneless: "gosht", f_prawn: "jhinga machli", f_rohu: "machli", f_catla: "machli", f_hilsa: "ilish machli",
  ff_pani_puri: "golgappa gol gappa puchka", ff_momos: "momo", t_tea: "chai chaay", t_kulhad_tea: "chai chaay",
  coconut_oil: "nariyal tel", agarbatti: "dhoop incense", matchbox: "machis match",
};

const norm = (s: string) => s.toLowerCase().normalize("NFC").trim();

function haystack(i: Item): string {
  return norm(`${i.hi} ${i.en} ${ALIASES[i.id] ?? ""}`);
}

// Returns master-list items that match what the user typed.
export function matchItems(query: string): Item[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const words = q.split(/\s+/);
  return ITEMS.filter((i) => {
    const h = haystack(i);
    return words.every((w) => h.includes(w));
  });
}

// Words that mean "I am looking for a worker/teacher, not a product".
const SERVICE_WORDS = [
  "mistri", "mechanic", "electrician", "bijli", "carpenter", "badhai", "driver", "plumber", "maid", "cleaner",
  "teacher", "tutor", "dance", "cooking", "potter", "kumhar", "decoration", "ac ", "bike", "car ",
  "painter", "cook", "gardener", "security guard", "tailor", "laundry", "packers", "movers", "beauty", "massage", "dog walker", "babysitter", "pest control", "furniture assembly",
  "मिस्त्री", "बढ़ई", "इलेक्ट्रीशियन", "ड्राइवर", "शिक्षक", "टीचर", "ट्यूटर", "कुम्हार", "सजावट", "सफाई", "पेंटर", "माली", "दर्जी", "लॉन्ड्री", "रसोइया", "कीट नियंत्रण",
];

export function looksLikeService(query: string): boolean {
  const q = norm(query) + " ";
  return SERVICE_WORDS.some((w) => q.includes(w));
}

const SERVICE_ALIASES: Record<string, string> = {
  carpenter: "badhai carpenter furniture assembly",
  bijli_mistri: "bijli mistri electrician electrical",
  car_driver: "driver car driver chauffeur",
  raj_mistri: "rajmistri raj mistri mason",
  decoration: "decoration decorator event decor",
  potter: "potter kumhar",
  cleaner: "cleaner cleaning safai",
  maid: "maid housemaid domestic helper",
  ac_mistri: "ac technician ac repair",
  bike_mistri: "bike mechanic two wheeler",
  car_mistri: "car mechanic auto mechanic",
  teacher: "teacher tutor coaching",
  dance_teacher: "dance teacher dance instructor",
  cooking_teacher: "cooking teacher cooking class",
  painter: "painter paint",
  plumber: "plumber plumbing nal mistri",
  cook: "cook chef rasoiya",
  gardener: "gardener garden mali",
  security_guard: "security guard guard chowkidar",
  home_tutor: "home tutor tutor private teacher",
  tailor: "tailor darzi silai",
  laundryman: "laundry dhobi dry clean",
  packers_movers: "packers movers shifting relocation",
  beauty_services: "beauty services salon parlour beautician",
  massage_therapist: "massage therapist masseur",
  dog_walker: "dog walker pet walker",
  babysitter: "babysitter baby sitter nanny",
  pest_control: "pest control insects termite",
  furniture_assembly: "furniture assembly carpenter fitting",
};

export function matchServiceCategories(query: string): string[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return SERVICE_CATEGORIES
    .filter((category) => {
      const text = norm(`${category.en} ${category.hi} ${SERVICE_ALIASES[category.id] ?? ""}`);
      return words.every((word) => text.includes(word));
    })
    .map((category) => category.id);
}
