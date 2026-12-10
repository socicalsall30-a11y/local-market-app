export type Unit = "Kg" | "Gram" | "Litre" | "Packet" | "Piece" | "Plate";

export const UNITS: { value: Unit; hi: string }[] = [
  { value: "Kg", hi: "किलो" },
  { value: "Gram", hi: "ग्राम" },
  { value: "Litre", hi: "लीटर" },
  { value: "Packet", hi: "पैकेट" },
  { value: "Piece", hi: "पीस" },
  { value: "Plate", hi: "प्लेट" },
];

export interface Item {
  id: string;
  hi: string;
  en: string;
  unit: Unit;
  icon: string; // emoji = zero-weight default thumbnail
}

// [id, Hindi, English, default unit, icon]
const RAW: [string, string, string, Unit, string][] = [
  ["atta", "आटा", "Atta / Wheat Flour", "Kg", "🌾"],
  ["gehu", "गेहूं", "Gehu / Whole Wheat", "Kg", "🌾"],
  ["basmati_rice", "बासमती चावल", "Basmati Rice", "Kg", "🍚"],
  ["india_gate_basmati_1kg", "इंडिया गेट बासमती चावल 1 किग्रा", "India Gate Basmati Rice 1 kg", "Packet", "🍚"],
  ["katarni_rice_1kg", "कतरनी चावल 1 किग्रा", "Katarni Rice 1 kg", "Packet", "🍚"],
  ["loose_rice_1kg", "खुला चावल 1 किग्रा", "Loose Rice 1 kg", "Kg", "🍚"],
  ["normal_rice", "सामान्य चावल", "Normal Rice", "Kg", "🍚"],
  ["arhar_dal", "अरहर दाल", "Arhar / Toor Dal", "Kg", "🫘"],
  ["moong_dal", "मूंग दाल", "Moong Dal", "Kg", "🫘"],
  ["masoor_dal", "मसूर दाल", "Masoor Dal", "Kg", "🫘"],
  ["chana_dal", "चना दाल", "Chana Dal", "Kg", "🫘"],
  ["kabuli_chana", "काबुली चना", "Kabuli Chana", "Kg", "🫘"],
  ["rajma", "राजमा", "Rajma", "Kg", "🫘"],
  ["mustard_oil", "सरसों तेल", "Mustard Oil", "Litre", "🛢️"],
  ["fortune_mustard_oil_1l", "फॉर्च्यून सरसों तेल 1 लीटर", "Fortune Mustard Oil 1 L", "Litre", "🛢️"],
  ["saffola_gold_oil_1l", "सफोला गोल्ड तेल 1 लीटर", "Saffola Gold Oil 1 L", "Litre", "🛢️"],
  ["loose_mustard_oil", "खुला सरसों तेल", "Loose Mustard Oil", "Litre", "🛢️"],
  ["refined_oil", "रिफाइंड तेल", "Refined Oil", "Litre", "🛢️"],
  ["desi_ghee", "देसी घी", "Desi Ghee", "Kg", "🧈"],
  ["sugar", "चीनी", "Sugar", "Kg", "🍬"],
  ["jaggery", "गुड़", "Jaggery / Gud", "Kg", "🟤"],
  ["salt", "नमक", "Salt", "Kg", "🧂"],
  ["black_salt", "काला नमक", "Black Salt", "Packet", "🧂"],
  ["tea_leaves", "चाय पत्ती", "Tea Leaves", "Packet", "🍵"],
  ["coffee", "कॉफी पाउडर", "Coffee Powder", "Packet", "☕"],
  ["besan", "बेसन", "Besan / Gram Flour", "Kg", "🌾"],
  ["maida", "मैदा", "Maida", "Kg", "🌾"],
  ["suji", "सूजी", "Suji / Semolina", "Kg", "🌾"],
  ["poha", "पोहा", "Poha", "Kg", "🍚"],
  ["sabudana", "साबूदाना", "Sabudana", "Kg", "⚪"],
  ["soyabean_badi", "सोयाबीन बड़ी", "Soyabean Badi", "Packet", "🟤"],
  ["turmeric", "हल्दी पाउडर", "Turmeric Powder", "Packet", "🟡"],
  ["red_chilli", "लाल मिर्च पाउडर", "Red Chilli Powder", "Packet", "🌶️"],
  ["coriander", "धनिया पाउडर", "Coriander Powder", "Packet", "🌿"],
  ["cumin", "जीरा", "Cumin / Jeera", "Packet", "🌿"],
  ["garam_masala", "गरम मसाला", "Garam Masala", "Packet", "🌶️"],
  ["biscuits", "बिस्किट", "Biscuits", "Packet", "🍪"],
  ["namkeen", "नमकीन", "Namkeen", "Packet", "🥨"],
  ["maggi", "मैगी", "Maggi / Noodles", "Packet", "🍜"],
  ["chips", "चिप्स", "Chips", "Packet", "🥔"],
  ["toast_rusk", "टोस्ट / रस्क", "Toast / Rusk", "Packet", "🍞"],
  ["bread", "ब्रेड", "Bread", "Packet", "🍞"],
  ["milk", "दूध", "Milk", "Litre", "🥛"],
  ["amul_taaza_milk_1l", "अमूल ताज़ा दूध 1 लीटर", "Amul Taaza Milk 1 L", "Litre", "🥛"],
  ["sudha_gold_milk_1l", "सुधा गोल्ड दूध 1 लीटर", "Sudha Gold Milk 1 L", "Litre", "🥛"],
  ["curd", "दही", "Curd / Dahi", "Kg", "🥣"],
  ["tomato_sauce", "टोमैटो सॉस", "Tomato Sauce", "Packet", "🍅"],
  ["pickle", "अचार", "Pickle / Achar", "Packet", "🥒"],
  ["bath_soap", "नहाने का साबुन", "Bath Soap", "Piece", "🧼"],
  ["laundry_soap", "कपड़े धोने का साबुन", "Laundry Soap", "Piece", "🧼"],
  ["detergent", "डिटर्जेंट पाउडर", "Detergent Powder", "Packet", "🧺"],
  ["dishwash", "बर्तन धोने का साबुन", "Dishwash Bar", "Piece", "🧽"],
  ["toothpaste", "टूथपेस्ट", "Toothpaste", "Piece", "🪥"],
  ["toothbrush", "टूथब्रश", "Toothbrush", "Piece", "🪥"],
  ["shampoo", "शैम्पू", "Shampoo", "Packet", "🧴"],
  ["coconut_oil", "नारियल तेल", "Coconut Oil", "Packet", "🥥"],
  ["agarbatti", "अगरबत्ती", "Incense Sticks / Agarbatti", "Packet", "🪔"],
  ["matchbox", "माचिस", "Matchbox", "Packet", "🔥"],
];

export const ITEMS: Item[] = RAW.map(([id, hi, en, unit, icon]) => ({ id, hi, en, unit, icon }));


// ---------- Master lists for the other shop categories ----------
type R = [string, string, string, Unit, string];
const mk = (raw: R[]): Item[] => raw.map(([id, hi, en, unit, icon]) => ({ id, hi, en, unit, icon }));

const SABZI: R[] = [
  ["v_potato", "आलू", "Potato", "Kg", "🥔"], ["v_onion", "प्याज", "Onion", "Kg", "🧅"], ["v_tomato", "टमाटर", "Tomato", "Kg", "🍅"],
  ["v_green_chilli", "हरी मिर्च", "Green Chilli", "Kg", "🌶️"], ["v_ginger", "अदरक", "Ginger", "Kg", "🫚"], ["v_garlic", "लहसुन", "Garlic", "Kg", "🧄"],
  ["v_coriander_leaf", "धनिया पत्ता", "Coriander Leaves", "Kg", "🌿"], ["v_lemon", "नींबू", "Lemon", "Piece", "🍋"],
  ["v_cauliflower", "फूलगोभी", "Cauliflower", "Kg", "🥦"], ["v_cabbage", "पत्ता गोभी", "Cabbage", "Kg", "🥬"],
  ["v_brinjal", "बैंगन", "Brinjal / Baingan", "Kg", "🍆"], ["v_okra", "भिंडी", "Lady Finger / Bhindi", "Kg", "🥒"],
  ["v_bottle_gourd", "लौकी", "Bottle Gourd / Lauki", "Kg", "🥒"], ["v_pumpkin", "कद्दू", "Pumpkin / Kaddu", "Kg", "🎃"],
  ["v_pointed_gourd", "परवल", "Pointed Gourd / Parwal", "Kg", "🥒"], ["v_bitter_gourd", "करेला", "Bitter Gourd / Karela", "Kg", "🥒"],
  ["v_ridge_gourd", "तोरई", "Ridge Gourd / Torai", "Kg", "🥒"], ["v_peas", "मटर", "Green Peas / Matar", "Kg", "🫛"],
  ["v_spinach", "पालक", "Spinach / Palak", "Kg", "🥬"], ["v_radish", "मूली", "Radish / Mooli", "Kg", "🥕"],
  ["v_carrot", "गाजर", "Carrot / Gajar", "Kg", "🥕"], ["v_cucumber", "खीरा", "Cucumber / Kheera", "Kg", "🥒"],
  ["v_capsicum", "शिमला मिर्च", "Capsicum", "Kg", "🫑"], ["v_colocasia", "अरबी", "Colocasia / Arbi", "Kg", "🥔"],
  ["v_sweet_potato", "शकरकंद", "Sweet Potato", "Kg", "🍠"], ["v_banana", "केला", "Banana", "Piece", "🍌"],
  ["v_apple", "सेब", "Apple", "Kg", "🍎"], ["v_orange", "संतरा", "Orange", "Kg", "🍊"], ["v_papaya", "पपीता", "Papaya", "Kg", "🍈"],
  ["v_grapes", "अंगूर", "Grapes", "Kg", "🍇"], ["v_mango", "आम", "Mango", "Kg", "🥭"], ["v_guava", "अमरूद", "Guava", "Kg", "🍐"],
  ["v_pomegranate", "अनार", "Pomegranate", "Kg", "🍎"], ["v_watermelon", "तरबूज", "Watermelon", "Kg", "🍉"],
];

const CHICKEN: R[] = [
  ["c_broiler", "ब्रॉयलर चिकन (खाल सहित)", "Broiler Chicken (with skin)", "Kg", "🍗"],
  ["c_skinless", "चिकन बिना खाल", "Skinless Chicken", "Kg", "🍗"], ["c_boneless", "बोनलेस चिकन", "Boneless Chicken", "Kg", "🍗"],
  ["c_leg", "चिकन लेग", "Chicken Leg", "Kg", "🍗"], ["c_wings", "चिकन विंग्स", "Chicken Wings", "Kg", "🍗"],
  ["c_breast", "चिकन ब्रेस्ट", "Chicken Breast", "Kg", "🍗"], ["c_mince", "चिकन कीमा", "Chicken Mince / Keema", "Kg", "🍗"],
  ["c_liver", "चिकन कलेजी", "Chicken Liver", "Kg", "🍗"], ["c_desi", "देसी मुर्गा", "Desi Chicken", "Kg", "🐓"],
  ["c_egg", "अंडा", "Egg", "Piece", "🥚"],
];

const MUTTON: R[] = [
  ["m_bone", "मटन (हड्डी सहित)", "Mutton with Bone", "Kg", "🥩"], ["m_boneless", "बोनलेस मटन", "Boneless Mutton", "Kg", "🥩"],
  ["m_mince", "मटन कीमा", "Mutton Mince / Keema", "Kg", "🥩"], ["m_chops", "मटन चाप", "Mutton Chops", "Kg", "🥩"],
  ["m_leg", "मटन रान", "Mutton Leg / Raan", "Kg", "🥩"], ["m_liver", "कलेजी", "Mutton Liver / Kaleji", "Kg", "🥩"],
  ["m_paya", "पाया", "Paya (Trotters)", "Kg", "🥩"],
];

const FISH: R[] = [
  ["f_rohu", "रोहू", "Rohu", "Kg", "🐟"], ["f_catla", "कतला", "Catla", "Kg", "🐟"], ["f_hilsa", "हिलसा / इलिश", "Hilsa", "Kg", "🐟"],
  ["f_pangas", "पंगास", "Pangas", "Kg", "🐟"], ["f_tilapia", "तिलापिया", "Tilapia", "Kg", "🐟"], ["f_singhi", "सिंघी", "Singhi", "Kg", "🐟"],
  ["f_magur", "मांगुर", "Magur", "Kg", "🐟"], ["f_prawn", "झींगा", "Prawn / Jhinga", "Kg", "🦐"], ["f_bhetki", "भेटकी", "Bhetki", "Kg", "🐟"],
];

const TEA: R[] = [
  ["t_tea", "चाय", "Tea", "Piece", "🍵"], ["t_kulhad_tea", "कुल्हड़ चाय", "Kulhad Tea", "Piece", "🍵"], ["t_coffee", "कॉफी", "Coffee", "Piece", "☕"],
  ["t_lassi", "लस्सी", "Lassi", "Piece", "🥛"], ["t_cold_drink", "कोल्ड ड्रिंक", "Cold Drink", "Piece", "🥤"],
  ["t_water", "पानी की बोतल", "Water Bottle", "Piece", "💧"], ["t_bread_pakoda", "ब्रेड पकौड़ा", "Bread Pakoda", "Piece", "🍞"],
  ["t_bread_omelette", "ब्रेड ऑमलेट", "Bread Omelette", "Plate", "🍳"], ["t_toast", "चाय-टोस्ट", "Tea Toast", "Plate", "🍞"],
  ["t_maggi", "मैगी", "Maggi (cooked)", "Plate", "🍜"], ["t_biscuit", "बिस्किट", "Biscuit", "Piece", "🍪"],
];

const FASTFOOD: R[] = [
  ["ff_pani_puri", "पानी पूरी", "Pani Puri", "Plate", "🥟"], ["ff_burger", "बर्गर", "Burger", "Piece", "🍔"], ["ff_pizza", "पिज़्ज़ा", "Pizza", "Piece", "🍕"],
  ["ff_chowmein", "चाउमीन", "Chowmein", "Plate", "🍜"], ["ff_samosa", "समोसा", "Samosa", "Piece", "🥟"], ["ff_kachori", "कचौड़ी", "Kachori", "Piece", "🥟"],
  ["ff_momos", "मोमोज़", "Momos", "Plate", "🥟"], ["ff_aloo_tikki", "आलू टिक्की", "Aloo Tikki", "Plate", "🥔"],
  ["ff_chole_bhature", "छोले भटूरे", "Chole Bhature", "Plate", "🍛"], ["ff_vada_pav", "वड़ा पाव", "Vada Pav", "Piece", "🍔"],
  ["ff_roll", "रोल", "Roll (Egg/Veg)", "Piece", "🌯"], ["ff_fries", "फ्रेंच फ्राइज़", "French Fries", "Plate", "🍟"],
  ["ff_sandwich", "सैंडविच", "Sandwich", "Piece", "🥪"], ["ff_chaat", "चाट", "Chaat", "Plate", "🥗"], ["ff_jalebi", "जलेबी", "Jalebi", "Plate", "🍥"],
];

// shop category id -> its preloaded master list
export const CATEGORY_ITEMS: Record<string, Item[]> = {
  general_store: ITEMS,
  sabzi: mk(SABZI),
  chicken: mk(CHICKEN),
  mutton: mk(MUTTON),
  fish: mk(FISH),
  tea_cafe: mk(TEA),
  fast_food: mk(FASTFOOD),
};

// every master item, for name/icon lookups anywhere in the app
export const ALL_ITEM_BY_ID = new Map(Object.values(CATEGORY_ITEMS).flat().map((i) => [i.id, i]));


// Lookup used by all screens (general store + sabzi + chicken + ...)
export const ITEM_BY_ID = ALL_ITEM_BY_ID;
