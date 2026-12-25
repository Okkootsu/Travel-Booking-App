import { SupportedLocale } from "./currency";

export function foldTurkish(input: string): string {
  return input
    .trim()
    .replace(/İ/g, "i")
    .replace(/I/g, "i")
    .replace(/ı/g, "i")
    .replace(/Ş/g, "s")
    .replace(/ş/g, "s")
    .replace(/Ğ/g, "g")
    .replace(/ğ/g, "g")
    .replace(/Ü/g, "u")
    .replace(/ü/g, "u")
    .replace(/Ö/g, "o")
    .replace(/ö/g, "o")
    .replace(/Ç/g, "c")
    .replace(/ç/g, "c")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const CITY_NAMES_TR: Record<string, string> = {
  istanbul: "İstanbul",
  izmir: "İzmir",
  ankara: "Ankara",
  antalya: "Antalya",
  london: "Londra",
  londra: "Londra",
  rome: "Roma",
  roma: "Roma",
  barcelona: "Barselona",
  barselona: "Barselona",
  paris: "Paris",
  dubai: "Dubai",
  tokyo: "Tokyo",
  "new york": "New York",
  "new-york": "New York",
  amsterdam: "Amsterdam",
  bangkok: "Bangkok",
  prague: "Prag",
  prag: "Prag",
  vienna: "Viyana",
  viyana: "Viyana",
  lisbon: "Lizbon",
  lizbon: "Lizbon",
  sydney: "Sidney",
  sidney: "Sidney",
  singapore: "Singapur",
  singapur: "Singapur",
  frankfurt: "Frankfurt",
  berlin: "Berlin",
  milan: "Milano",
  milano: "Milano",
  madrid: "Madrid",
  toronto: "Toronto",
  zurich: "Zürih",
  zurih: "Zürih",
};

const CITY_NAMES_EN: Record<string, string> = {
  istanbul: "Istanbul",
  izmir: "Izmir",
  ankara: "Ankara",
  antalya: "Antalya",
  london: "London",
  londra: "London",
  rome: "Rome",
  roma: "Rome",
  barcelona: "Barcelona",
  barselona: "Barcelona",
  paris: "Paris",
  dubai: "Dubai",
  tokyo: "Tokyo",
  "new york": "New York",
  "new-york": "New York",
  amsterdam: "Amsterdam",
  bangkok: "Bangkok",
  prague: "Prague",
  prag: "Prague",
  vienna: "Vienna",
  viyana: "Vienna",
  lisbon: "Lisbon",
  lizbon: "Lisbon",
  sydney: "Sydney",
  sidney: "Sydney",
  singapore: "Singapore",
  singapur: "Singapore",
  frankfurt: "Frankfurt",
  berlin: "Berlin",
  milan: "Milan",
  milano: "Milan",
  madrid: "Madrid",
  toronto: "Toronto",
  zurich: "Zurich",
  zurih: "Zurich",
};

const COUNTRY_NAMES_TR: Record<string, string> = {
  turkey: "Türkiye",
  turkiye: "Türkiye",
  "united kingdom": "Birleşik Krallık",
  "birlesik krallik": "Birleşik Krallık",
  ingiltere: "Birleşik Krallık",
  france: "Fransa",
  fransa: "Fransa",
  germany: "Almanya",
  almanya: "Almanya",
  italy: "İtalya",
  italya: "İtalya",
  spain: "İspanya",
  ispanya: "İspanya",
  netherlands: "Hollanda",
  hollanda: "Hollanda",
  "united arab emirates": "Birleşik Arap Emirlikleri",
  "birlesik arap emirlikleri": "Birleşik Arap Emirlikleri",
  bae: "Birleşik Arap Emirlikleri",
  "united states": "Amerika Birleşik Devletleri",
  "amerika birlesik devletleri": "Amerika Birleşik Devletleri",
  amerika: "Amerika Birleşik Devletleri",
  abd: "Amerika Birleşik Devletleri",
  japan: "Japonya",
  japonya: "Japonya",
  singapore: "Singapur",
  singapur: "Singapur",
  thailand: "Tayland",
  tayland: "Tayland",
  australia: "Avustralya",
  avustralya: "Avustralya",
  canada: "Kanada",
  kanada: "Kanada",
  switzerland: "İsviçre",
  isvicre: "İsviçre",
  "czech republic": "Çekya",
  czechia: "Çekya",
  cekya: "Çekya",
  "cek cumhuriyeti": "Çekya",
  austria: "Avusturya",
  avusturya: "Avusturya",
  portugal: "Portekiz",
  portekiz: "Portekiz",
};

const AIRPORT_NAMES_TR: Record<string, string> = {
  "istanbul airport": "İstanbul Havalimanı",
  "sabiha gokcen international airport": "Sabiha Gökçen Uluslararası Havalimanı",
  "esenboga international airport": "Esenboğa Uluslararası Havalimanı",
  "adnan menderes airport": "Adnan Menderes Havalimanı",
  "antalya airport": "Antalya Havalimanı",
  "london heathrow airport": "Londra Heathrow Havalimanı",
  "london gatwick airport": "Londra Gatwick Havalimanı",
  "charles de gaulle airport": "Charles de Gaulle Havalimanı",
  "paris orly airport": "Paris Orly Havalimanı",
  "frankfurt airport": "Frankfurt Havalimanı",
  "berlin brandenburg airport": "Berlin Brandenburg Havalimanı",
  "leonardo da vinci–fiumicino airport": "Leonardo da Vinci–Fiumicino Havalimanı",
  "leonardo da vinci-fiumicino airport": "Leonardo da Vinci–Fiumicino Havalimanı",
  "milan malpensa airport": "Milano Malpensa Havalimanı",
  "milan linate airport": "Milano Linate Havalimanı",
  "adolfo suarez madrid–barajas airport": "Adolfo Suárez Madrid–Barajas Havalimanı",
  "adolfo suarez madrid-barajas airport": "Adolfo Suárez Madrid–Barajas Havalimanı",
  "barcelona–el prat airport": "Barselona–El Prat Havalimanı",
  "barcelona-el prat airport": "Barselona–El Prat Havalimanı",
  "amsterdam airport schiphol": "Amsterdam Schiphol Havalimanı",
  "dubai international airport": "Dubai Uluslararası Havalimanı",
  "john f. kennedy international airport": "John F. Kennedy Uluslararası Havalimanı",
  "newark liberty international airport": "Newark Liberty Uluslararası Havalimanı",
  "haneda airport": "Haneda Havalimanı",
  "narita international airport": "Narita Uluslararası Havalimanı",
  "singapore changi airport": "Singapur Changi Havalimanı",
  "suvarnabhumi airport": "Suvarnabhumi Havalimanı",
  "sydney kingsford smith airport": "Sidney Kingsford Smith Havalimanı",
  "toronto pearson international airport": "Toronto Pearson Uluslararası Havalimanı",
  "zurich airport": "Zürih Havalimanı",
};

interface AmenityMeta {
  en: string;
  tr: string;
  aliases: string[];
}

const AMENITY_CATALOG: Record<string, AmenityMeta> = {
  "swimming-pool": {
    en: "Swimming Pool",
    tr: "Yüzme Havuzu",
    aliases: ["havuz", "yuzme havuzu", "swimming pool", "pool"],
  },
  "spa-wellness": {
    en: "Spa & Wellness Center",
    tr: "Spa ve Sağlık Merkezi",
    aliases: ["spa", "saglik", "wellness", "masaj", "spa & wellness"],
  },
  "fitness-center": {
    en: "Fitness Center",
    tr: "Spor Salonu",
    aliases: ["spor", "spor salonu", "fitness", "gym"],
  },
  restaurant: {
    en: "On-site Restaurant",
    tr: "Restoran",
    aliases: ["restoran", "lokanta", "yemek", "restaurant", "on-site restaurant"],
  },
  "airport-shuttle": {
    en: "Airport Shuttle",
    tr: "Havalimanı Servisi",
    aliases: ["havalimani servisi", "havalimani transfer", "transfer", "servis", "shuttle"],
  },
  "free-parking": {
    en: "Free Parking",
    tr: "Ücretsiz Otopark",
    aliases: ["otopark", "ucretsiz otopark", "park yeri", "parking", "free parking"],
  },
  "24h-front-desk": {
    en: "24-Hour Front Desk",
    tr: "24 Saat Resepsiyon",
    aliases: ["resepsiyon", "24 saat resepsiyon", "front desk", "24-hour front desk"],
  },
  "bar-lounge": {
    en: "Bar & Lounge",
    tr: "Bar ve Dinlenme Alanı",
    aliases: ["bar", "lounge", "dinlenme alani", "bar & lounge"],
  },
  "pet-friendly": {
    en: "Pet Friendly",
    tr: "Evcil Hayvan Dostu",
    aliases: ["evcil hayvan", "hayvan dostu", "pet", "pets", "pet friendly"],
  },
  "business-center": {
    en: "Business Center",
    tr: "İş Merkezi",
    aliases: ["is merkezi", "business", "business center"],
  },
  beachfront: {
    en: "Beachfront Access",
    tr: "Denize Sıfır",
    aliases: ["denize sifir", "plaj", "sahil", "beach", "beachfront"],
  },
  "ev-charging": {
    en: "EV Charging Station",
    tr: "Elektrikli Araç Şarj İstasyonu",
    aliases: ["sarj", "elektrikli arac", "ev charging", "sarj istasyonu"],
  },
  "air-conditioning": {
    en: "Air Conditioning",
    tr: "Klima",
    aliases: ["klima", "air conditioning", "ac"],
  },
  balcony: {
    en: "Private Balcony",
    tr: "Özel Balkon",
    aliases: ["balkon", "ozel balkon", "balcony", "private balcony"],
  },
  minibar: {
    en: "Minibar",
    tr: "Minibar",
    aliases: ["minibar", "mini bar"],
  },
  "coffee-maker": {
    en: "Coffee & Tea Maker",
    tr: "Kahve ve Çay Makinesi",
    aliases: ["kahve", "cay", "kahve makinesi", "coffee", "tea"],
  },
  "in-room-safe": {
    en: "In-Room Safe",
    tr: "Oda Kasası",
    aliases: ["kasa", "oda kasasi", "safe", "in-room safe"],
  },
  "workspace-desk": {
    en: "Workspace Desk",
    tr: "Çalışma Masası",
    aliases: ["calisma masasi", "masa", "workspace", "desk"],
  },
  bathtub: {
    en: "Deep Soaking Bathtub",
    tr: "Küvet",
    aliases: ["kuvet", "banyo kuveti", "bathtub"],
  },
  kitchenette: {
    en: "Kitchenette",
    tr: "Mini Mutfak",
    aliases: ["mutfak", "mini mutfak", "kitchen", "kitchenette"],
  },
  "sea-view": {
    en: "Sea or Waterfront View",
    tr: "Deniz Manzarası",
    aliases: ["deniz manzarasi", "manzara", "sea view", "waterfront"],
  },
  soundproofing: {
    en: "Soundproofed Rooms",
    tr: "Ses Yalıtımlı Odalar",
    aliases: ["ses yalitimi", "ses yalitimli", "soundproof", "soundproofing"],
  },
  "free-wifi": {
    en: "Free High-Speed Wi-Fi",
    tr: "Ücretsiz Yüksek Hızlı Wi-Fi",
    aliases: ["wifi", "wi-fi", "wi fi", "internet", "ucretsiz wifi", "ucretsiz wi-fi", "ucretsiz internet", "free wifi", "free wi-fi"],
  },
  "wheelchair-accessible": {
    en: "Wheelchair Accessible",
    tr: "Tekerlekli Sandalyeye Uygun",
    aliases: ["engelli", "tekerlekli sandalye", "erisebilir", "wheelchair", "accessible"],
  },
};

const RATE_PLANS_TR: Record<string, string> = {
  "STD-NR": "Standart Tarife — İade Edilemez",
  "FLEX-RO": "Esnek Tarife — Ücretsiz İptal",
  "FLEX-BB": "Oda ve Kahvaltı — Ücretsiz İptal",
};

const RATE_PLAN_NAMES_TR: Record<string, string> = {
  "standard rate — non-refundable": "Standart Tarife — İade Edilemez",
  "standard rate - non-refundable": "Standart Tarife — İade Edilemez",
  "flexible rate — free cancellation": "Esnek Tarife — Ücretsiz İptal",
  "flexible rate - free cancellation": "Esnek Tarife — Ücretsiz İptal",
  "bed & breakfast — free cancellation": "Oda ve Kahvaltı — Ücretsiz İptal",
  "bed & breakfast - free cancellation": "Oda ve Kahvaltı — Ücretsiz İptal",
};

const ROOM_NAMES_TR: Record<string, string> = {
  "superior queen room": "Superior Queen Oda",
  "studio city apartment": "Stüdyo Şehir Dairesi",
  "garden courtyard suite": "Bahçe Avlulu Süit",
  "private twin room": "Özel İki Yataklı Oda",
  "deluxe king room": "Deluxe King Oda",
  "one-bedroom residence": "Tek Yatak Odalı Rezidans",
  "panoramic terrace suite": "Panoramik Teraslı Süit",
  "private double room": "Özel Çift Kişilik Oda",
  "executive family suite": "Executive Aile Süiti",
  "two-bedroom family loft": "İki Yatak Odalı Aile Loftu",
  "signature private villa": "Özel İmza Villa",
  "family quad room": "Dört Kişilik Aile Odası",
};

const BED_CONFIGS_TR: Record<string, string> = {
  "1 queen bed": "1 Queen Yatak",
  "1 king bed": "1 King Yatak",
  "2 twin beds": "2 Tek Kişilik Yatak",
  "1 king bed & 2 twin beds": "1 King Yatak ve 2 Tek Kişilik Yatak",
};

function formatFallbackAmenity(code: string): string {
  return code
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

export function localizeCity(name: string, locale: SupportedLocale): string {
  const key = foldTurkish(name);
  if (locale === "tr") {
    return CITY_NAMES_TR[key] ?? name;
  }
  return CITY_NAMES_EN[key] ?? name;
}

export function localizeCountry(name: string, locale: SupportedLocale): string {
  if (locale !== "tr") return name;
  return COUNTRY_NAMES_TR[foldTurkish(name)] ?? name;
}

export function localizeAirportName(name: string, locale: SupportedLocale): string {
  if (locale !== "tr") return name;
  const key = foldTurkish(name);
  if (AIRPORT_NAMES_TR[key]) {
    return AIRPORT_NAMES_TR[key];
  }
  return name
    .replace(/International Airport/gi, "Uluslararası Havalimanı")
    .replace(/Airport/gi, "Havalimanı");
}

export function localizeFlightSublabel(
  sublabel: string | null | undefined,
  locale: SupportedLocale,
): string | null {
  if (!sublabel) return null;
  if (locale !== "tr") return sublabel;
  if (sublabel.startsWith("All airports (")) {
    return sublabel.replace("All airports (", "Tüm havalimanları (");
  }
  if (sublabel.startsWith("City (")) {
    return sublabel.replace("City (", "Şehir (");
  }
  if (sublabel === "City") {
    return "Şehir";
  }
  return sublabel;
}

export function localizeAmenity(
  code: string,
  locale: SupportedLocale,
  fallbackName?: string,
): string {
  const normalizedCode = code.trim().toLowerCase();
  const entry = AMENITY_CATALOG[normalizedCode];
  if (entry) {
    return locale === "tr" ? entry.tr : entry.en;
  }
  if (fallbackName) return fallbackName;
  return formatFallbackAmenity(code);
}

export function resolveAmenityCodeFromInput(input: string): string {
  const folded = foldTurkish(input);
  if (!folded) return "";

  const compactInput = folded.replace(/[\s_-]+/g, "");
  const kebab = folded
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (AMENITY_CATALOG[kebab]) {
    return kebab;
  }

  for (const [code, meta] of Object.entries(AMENITY_CATALOG)) {
    const candidates = [code, meta.en, meta.tr, ...meta.aliases];
    for (const candidate of candidates) {
      const compactCandidate = foldTurkish(candidate).replace(/[\s_-]+/g, "");
      if (compactCandidate === compactInput) {
        return code;
      }
    }
  }

  if (compactInput.length >= 3) {
    for (const [code, meta] of Object.entries(AMENITY_CATALOG)) {
      const candidates = [meta.en, meta.tr, ...meta.aliases];
      for (const candidate of candidates) {
        const compactCandidate = foldTurkish(candidate).replace(/[\s_-]+/g, "");
        if (
          compactCandidate.includes(compactInput) ||
          compactInput.includes(compactCandidate)
        ) {
          return code;
        }
      }
    }
  }

  return kebab;
}

export function localizeRatePlan(
  code: string | null | undefined,
  name: string,
  locale: SupportedLocale,
): string {
  if (locale !== "tr") return name;
  if (code) {
    const upper = code.trim().toUpperCase();
    if (RATE_PLANS_TR[upper]) return RATE_PLANS_TR[upper];
  }
  const byName = RATE_PLAN_NAMES_TR[name.trim().toLowerCase()];
  if (byName) return byName;
  return name;
}

export function localizeRoomName(name: string, locale: SupportedLocale): string {
  if (locale !== "tr") return name;
  return ROOM_NAMES_TR[name.trim().toLowerCase()] ?? name;
}

export function localizeBedConfig(bed: string, locale: SupportedLocale): string {
  if (locale !== "tr") return bed;
  return BED_CONFIGS_TR[bed.trim().toLowerCase()] ?? bed;
}
