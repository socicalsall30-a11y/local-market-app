import { CATEGORY_ITEMS, Item } from "./items";

const ITEMS: Item[] = Object.values(CATEGORY_ITEMS).flat();

// Romanised spellings people actually type (chini, aata, jeera ...). Devanagari + English names are matched automatically.
const ALIASES: Record<string, string> = {
  atta: "aata ata flour", gehu: "gehun wheat", basmati_rice: "chawal rice", normal_rice: "chawal rice",
  arhar_dal: "tur toor daal", moong_dal: "mung daal", masoor_dal: "daal", chana_dal: "daal", kabuli_chana: "chole chhole",
  mustard_oil: "sarson tel oil", refined_oil: "tel oil", desi_ghee: "ghee", sugar: "chini cheeni shakkar", jaggery: "gur gud",
  salt: "namak", black_salt: "kala namak", tea_leaves: "chai patti chaay", coffee: "coffee kofi",
  besan: "gram flour", maida: "maida", suji: "sooji rava semolina", poha: "chiwda chura", sabudana: "sago",
  turmeric: "haldi", red_chilli: "mirch lal mirch", coriander: "dhaniya", cumin: "jira jeera",
  garam_masala: "masala", biscuits: "biskut biscuit", chips: "wafers", toast_rusk: "toast rusk", milk: "doodh dudh",
  curd: "dahi", tomato_sauce: "ketchup sauce", pickle: "achaar achar", bath_soap: "sabun soap", laundry_soap: "sabun soap",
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
  "मिस्त्री", "बढ़ई", "इलेक्ट्रीशियन", "ड्राइवर", "शिक्षक", "टीचर", "ट्यूटर", "कुम्हार", "सजावट", "सफाई",
];

export function looksLikeService(query: string): boolean {
  const q = norm(query) + " ";
  return SERVICE_WORDS.some((w) => q.includes(w));
}
