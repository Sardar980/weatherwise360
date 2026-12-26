export const KAABA_LAT = 21.422487;
export const KAABA_LON = 39.826206;

/**
 * Compute exact Great-Circle Qibla bearing in degrees clockwise from True North (0°–360°)
 * and Great-Circle distance to the Kaaba in kilometers.
 */
export function computeQibla(latitude: number, longitude: number): {
  bearing: number;
  distanceKm: number;
  cardinal: string;
} {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const lat1 = toRad(latitude);
  const lon1 = toRad(longitude);
  const lat2 = toRad(KAABA_LAT);
  const lon2 = toRad(KAABA_LON);
  const dLon = lon2 - lon1;

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;

  // Haversine distance
  const dLat = lat2 - lat1;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const distanceKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const cardinals = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const cardinal = cardinals[Math.round(bearing / 45) % 8];

  return {
    bearing: Number(bearing.toFixed(1)),
    distanceKm: Math.round(distanceKm),
    cardinal,
  };
}

export type AdhanTrack = {
  id: string;
  title: string;
  urduTitle: string;
  reciter: string;
  location: string;
  region: "Haramain Archive" | "Saudi & Gulf" | "South Asian / Pakistani Style" | "International";
  type: "Standard" | "Fajr" | "Dua";
  src: string;
  license: string;
  sourceUrl: string;
};

export const ADHAN_LIBRARY: AdhanTrack[] = [
  {
    id: "makkah-pd",
    title: "Makkah Style Adhan",
    urduTitle: "مکہ مکرمہ اندازِ اذان",
    reciter: "Makkah Archive Muezzin",
    location: "Makkah, Saudi Arabia (Public Domain Archive)",
    region: "Haramain Archive",
    type: "Standard",
    src: "/audio/adhan-makkah.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/MakkahAzan_201711",
  },
  {
    id: "nasser-qatami",
    title: "Sheikh Nasser Al-Qatami Adhan",
    urduTitle: "شیخ ناصر القطامی اذان",
    reciter: "Nasser Al-Qatami",
    location: "Riyadh, Saudi Arabia",
    region: "Saudi & Gulf",
    type: "Standard",
    src: "/audio/adhan-qatami.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/adhan.notifications",
  },
  {
    id: "alafasy-fajr",
    title: "Sheikh Mishary Alafasy (Fajr)",
    urduTitle: "شیخ مشاری العفاسی (فجر اذان)",
    reciter: "Mishary Rashid Alafasy",
    location: "Grand Mosque Style, Kuwait",
    region: "Saudi & Gulf",
    type: "Fajr",
    src: "/audio/adhan-fajr-alafasy.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/adhan.notifications",
  },
  {
    id: "asim-javed",
    title: "Asim Javed — Jumu'ah Adhan",
    urduTitle: "عاصم جاوید (پاکستانی / جنوبی ایشیائی انداز)",
    reciter: "Asim Javed",
    location: "South Asian / Pakistani Style · ICR Mosque",
    region: "South Asian / Pakistani Style",
    type: "Standard",
    src: "/audio/adhan-asim-javed.mp3",
    license: "CC0 1.0 Universal",
    sourceUrl:
      "https://archive.org/details/icr-friday-prayer-1st-adhan-17th-may-2024-9th-dhul-qadah-1445-by-asim-javed",
  },
  {
    id: "ahmed-imadi",
    title: "Sheikh Ahmed Al-Imadi Adhan",
    urduTitle: "شیخ احمد العمادی اذان",
    reciter: "Ahmed Al-Imadi",
    location: "Doha, Qatar",
    region: "Saudi & Gulf",
    type: "Standard",
    src: "/audio/adhan-ahmed-imadi.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/adhan.notifications",
  },
  {
    id: "majed-hamathani",
    title: "Sheikh Majed Al-Hamathani Adhan",
    urduTitle: "شیخ ماجد الحمثانی اذان",
    reciter: "Majed Al-Hamathani",
    location: "Saudi Arabia",
    region: "Saudi & Gulf",
    type: "Standard",
    src: "/audio/adhan-majed-hamathani.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/adhan.notifications",
  },
  {
    id: "mokhtar-slimane",
    title: "Mokhtar Hadj Slimane Adhan",
    urduTitle: "مختار حاج سلیمان اذان",
    reciter: "Mokhtar Hadj Slimane",
    location: "North Africa / Maghreb",
    region: "International",
    type: "Standard",
    src: "/audio/adhan-mokhtar-slimane.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/adhan.notifications",
  },
  {
    id: "doha-fajr",
    title: "Doha Mosque Fajr Adhan",
    urduTitle: "دوحہ مسجد فجر اذان",
    reciter: "Doha Mosque Muezzin",
    location: "Doha, Qatar",
    region: "Saudi & Gulf",
    type: "Fajr",
    src: "/audio/adhan-doha-fajr.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/adhan.recordings.from.doha.qatar",
  },
  {
    id: "doha-maghrib",
    title: "Doha Mosque Maghrib Adhan",
    urduTitle: "دوحہ مسجد مغرب اذان",
    reciter: "Doha Mosque Muezzin",
    location: "Doha, Qatar",
    region: "Saudi & Gulf",
    type: "Standard",
    src: "/audio/adhan-doha-maghrib.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/adhan.recordings.from.doha.qatar",
  },
  {
    id: "fouad-fajr",
    title: "Fouad Fajr Adhan",
    urduTitle: "فواد فجر اذان",
    reciter: "Fouad Adan",
    location: "Traditional Arab Mosque Style",
    region: "International",
    type: "Fajr",
    src: "/audio/adhan-fouad-fajr.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/AdanAlfajrFouadAdan",
  },
  {
    id: "classical-cc0",
    title: "Traditional Classical Adhan",
    urduTitle: "روایتی کلاسیکل اذان",
    reciter: "Wikimedia Commons Muezzin",
    location: "International Community Archive",
    region: "International",
    type: "Standard",
    src: "/audio/adhan.mp3",
    license: "CC0 1.0 Public Domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg",
  },
  {
    id: "dua-after-adhan",
    title: "Dua After Adhan",
    urduTitle: "اذان کے بعد کی دعا",
    reciter: "Islamic Archive Audio",
    location: "Universal Sunnah Supplication",
    region: "International",
    type: "Dua",
    src: "/audio/dua-after-adhan.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/adhan.notifications",
  },
];

export type AdhanSelectionPrefs = {
  regularTrackId: string;
  fajrTrackId: string;
};

export const ADHAN_PREFS_KEY = "ww360-adhan-prefs-v3";
export const ADHAN_PREFS_EVENT = "ww360-adhan-prefs-change";

export const DEFAULT_ADHAN_PREFS: AdhanSelectionPrefs = {
  regularTrackId: "makkah-pd",
  fajrTrackId: "alafasy-fajr",
};

export function loadAdhanPrefs(): AdhanSelectionPrefs {
  if (typeof window === "undefined") return DEFAULT_ADHAN_PREFS;
  try {
    const raw = window.localStorage.getItem(ADHAN_PREFS_KEY);
    if (!raw) return DEFAULT_ADHAN_PREFS;
    const parsed = JSON.parse(raw);
    return {
      regularTrackId: ADHAN_LIBRARY.some((t) => t.id === parsed.regularTrackId)
        ? parsed.regularTrackId
        : DEFAULT_ADHAN_PREFS.regularTrackId,
      fajrTrackId: ADHAN_LIBRARY.some((t) => t.id === parsed.fajrTrackId)
        ? parsed.fajrTrackId
        : DEFAULT_ADHAN_PREFS.fajrTrackId,
    };
  } catch {
    return DEFAULT_ADHAN_PREFS;
  }
}

export function saveAdhanPrefs(next: AdhanSelectionPrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ADHAN_PREFS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent<AdhanSelectionPrefs>(ADHAN_PREFS_EVENT, { detail: next }));
  } catch {
    // ignore storage errors
  }
}

export function getAdhanTrackById(id: string): AdhanTrack {
  return ADHAN_LIBRARY.find((t) => t.id === id) || ADHAN_LIBRARY[0];
}

export type QuranReciter = {
  id: string;
  name: string;
  style: string;
};

export const QURAN_RECITERS: QuranReciter[] = [
  { id: "ar.alafasy", name: "Mishary Rashid Alafasy", style: "Murattal" },
  { id: "ar.husary", name: "Mahmoud Khalil Al-Husary", style: "Murattal" },
  { id: "ar.abdulbasitmurattal", name: "Abdul Basit Abdus Samad", style: "Murattal" },
  { id: "ar.minshawi", name: "Mohamed Siddiq Al-Minshawi", style: "Murattal" },
  { id: "ar.mahermuaiqly", name: "Maher Al-Muaiqly", style: "Murattal" },
];

export type DuaEntry = {
  id: string;
  category: "morning" | "evening" | "quranic" | "travel" | "adhan";
  titleEn: string;
  titleUr: string;
  arabic: string;
  urdu: string;
  english: string;
  source: string;
};

export const AUTHENTIC_DUAS: DuaEntry[] = [
  {
    id: "rabbana-hasanah",
    category: "quranic",
    titleEn: "Goodness in Both Worlds",
    titleUr: "دنیا و آخرت کی بھلائی کی دعا",
    arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    urdu: "اے ہمارے رب! ہمیں دنیا میں بھلائی عطا فرما اور آخرت میں بھی بھلائی عطا فرما اور ہمیں آگ کے عذاب سے بچا۔",
    english:
      "Our Lord, give us in this world that which is good and in the Hereafter that which is good, and protect us from the punishment of the Fire.",
    source: "Surah Al-Baqarah 2:201",
  },
  {
    id: "rabbi-zidni",
    category: "quranic",
    titleEn: "Increase in Knowledge",
    titleUr: "علم میں اضافے کی دعا",
    arabic: "رَبِّ زِدْنِي عِلْمًا",
    urdu: "اے میرے رب! میرے علم میں اضافہ فرما۔",
    english: "My Lord, increase me in knowledge.",
    source: "Surah Ta-Ha 20:114",
  },
  {
    id: "morning-asbahna",
    category: "morning",
    titleEn: "Morning Remembrance (Asbahna)",
    titleUr: "صبح کا ذکر",
    arabic: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ",
    urdu: "ہم نے صبح کی اور تمام بادشاہت اللہ ہی کے لیے ہے، اور تمام تعریف اللہ کے لیے ہے، اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے اس کا کوئی شریک نہیں۔",
    english:
      "We have reached the morning and at this very time all sovereignty belongs to Allah. All praise is for Allah. None has the right to be worshipped except Allah, alone, without partner.",
    source: "Sahih Muslim 2723",
  },
  {
    id: "morning-bismillah",
    category: "morning",
    titleEn: "Protection in the Morning & Evening",
    titleUr: "صبح و شام حفاظت کی دعا",
    arabic: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    urdu: "اللہ کے نام کے ساتھ جس کے نام کے ہوتے ہوئے زمین اور آسمان میں کوئی چیز نقصان نہیں پہنچا سکتی اور وہ سننے والا جاننے والا ہے۔",
    english:
      "In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing.",
    source: "Sunan Abi Dawud 5088 / Jami` at-Tirmidhi 3388",
  },
  {
    id: "evening-amsayna",
    category: "evening",
    titleEn: "Evening Remembrance (Amsayna)",
    titleUr: "شام کا ذکر",
    arabic: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ",
    urdu: "ہم نے شام کی اور تمام بادشاہت اللہ ہی کے لیے ہے، اور تمام تعریف اللہ کے لیے ہے، اللہ کے سوا کوئی معبود نہیں۔",
    english:
      "We have reached the evening and at this very time all sovereignty belongs to Allah. All praise is for Allah. None has the right to be worshipped except Allah alone.",
    source: "Sahih Muslim 2723",
  },
  {
    id: "evening-sayyid-istighfar",
    category: "evening",
    titleEn: "Master Supplication of Forgiveness",
    titleUr: "سید الاستغفار",
    arabic: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ",
    urdu: "اے اللہ! تو میرا رب ہے، تیرے سوا کوئی معبود نہیں، تو نے مجھے پیدا کیا اور میں تیرا بندہ ہوں اور میں اپنی استطاعت کے مطابق تیرے عہد اور وعدے پر قائم ہوں۔",
    english:
      "O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can.",
    source: "Sahih al-Bukhari 6306",
  },
  {
    id: "after-adhan",
    category: "adhan",
    titleEn: "Dua After Hearing the Adhan",
    titleUr: "اذان کے بعد کی مسنون دعا",
    arabic: "اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ",
    urdu: "اے اللہ! اس کامل پکار اور قائم ہونے والی نماز کے رب، محمد ﷺ کو وسیلہ اور فضیلت عطا فرما اور انہیں مقامِ محمود پر فائز فرما جس کا تو نے ان سے وعدہ فرمایا ہے۔",
    english:
      "O Allah, Lord of this perfect call and established prayer, grant Muhammad the intercession and favor, and raise him to the honored station You have promised him.",
    source: "Sahih al-Bukhari 614",
  },
  {
    id: "travel-dua",
    category: "travel",
    titleEn: "Supplication for Travel",
    titleUr: "سفر کی دعا",
    arabic: "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنْقَلِبُونَ",
    urdu: "پاک ہے وہ ذات جس نے اسے ہمارے تابع کر دیا حالانکہ ہم اسے قابو میں لانے والے نہ تھے، اور بے شک ہمیں اپنے رب کی طرف لوٹ کر جانا ہے۔",
    english:
      "Glory is to Him who has subjected this to us, and we could never have had it by our efforts. Verily, to our Lord we indeed are to return.",
    source: "Surah Az-Zukhruf 43:13–14 / Sahih Muslim 1342",
  },
  {
    id: "rain-dua",
    category: "morning",
    titleEn: "Dua When It Rains",
    titleUr: "بارش کے وقت کی دعا",
    arabic: "اللَّهُمَّ صَيِّبًا نَافِعًا",
    urdu: "اے اللہ! نفع بخش بارش برسا۔",
    english: "O Allah, make it a beneficial rain.",
    source: "Sahih al-Bukhari 1032",
  },
  {
    id: "wind-dua",
    category: "evening",
    titleEn: "Dua During Strong Wind",
    titleUr: "تیز ہوا کے وقت کی دعا",
    arabic: "اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَهَا وَأَعُوذُ بِكَ مِنْ شَرِّهَا",
    urdu: "اے اللہ! میں تجھ سے اس ہوا کی بھلائی مانگتا ہوں اور اس کے شر سے تیری پناہ چاہتا ہوں۔",
    english: "O Allah, I ask You for its good and seek refuge in You from its evil.",
    source: "Sunan Abi Dawud 5097",
  },
];

export type TasbeehPreset = {
  id: string;
  arabic: string;
  transliteration: string;
  translation: string;
  urdu: string;
  defaultTarget: number;
};

export const TASBEEH_PRESETS: TasbeehPreset[] = [
  { id: "subhanallah", arabic: "سُبْحَانَ اللَّهِ", transliteration: "SubhanAllah", translation: "Glory be to Allah", urdu: "اللہ پاک ہے", defaultTarget: 33 },
  { id: "alhamdulillah", arabic: "الْحَمْدُ لِلَّهِ", transliteration: "Alhamdulillah", translation: "All praise is for Allah", urdu: "تمام تعریفیں اللہ کے لیے ہیں", defaultTarget: 33 },
  { id: "allahuakbar", arabic: "اللَّهُ أَكْبَرُ", transliteration: "Allahu Akbar", translation: "Allah is the Greatest", urdu: "اللہ سب سے بڑا ہے", defaultTarget: 34 },
  { id: "astaghfirullah", arabic: "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ", transliteration: "Astaghfirullah al-'Azim", translation: "I seek forgiveness from Allah the Almighty", urdu: "میں عظمت والے اللہ سے معافی مانگتا ہوں", defaultTarget: 100 },
  { id: "lailaha", arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ", transliteration: "La ilaha illallah", translation: "There is no deity worthy of worship except Allah", urdu: "اللہ کے سوا کوئی معبود نہیں", defaultTarget: 100 },
  { id: "salawat", arabic: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", transliteration: "Allahumma Salli 'ala Muhammad", translation: "O Allah, send blessings upon Muhammad ﷺ", urdu: "اے اللہ! محمد ﷺ پر درود نازل فرما", defaultTarget: 100 },
];
