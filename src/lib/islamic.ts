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
  type: "Standard" | "Fajr" | "Dua";
  src: string;
  license: string;
  sourceUrl: string;
};

export const ADHAN_LIBRARY: AdhanTrack[] = [
  {
    id: "classical-cc0",
    title: "Traditional Adhan",
    urduTitle: "روایتی اذان",
    reciter: "Wikimedia Commons Contributor",
    type: "Standard",
    src: "/audio/adhan.mp3",
    license: "CC0 1.0 Public Domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg",
  },
  {
    id: "nasser-qatami",
    title: "Sheikh Nasser Al-Qatami Adhan",
    urduTitle: "شیخ ناصر القطامی اذان",
    reciter: "Nasser Al-Qatami",
    type: "Standard",
    src: "/audio/adhan-qatami.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/adhan.notifications",
  },
  {
    id: "alafasy-fajr",
    title: "Sheikh Mishary Alafasy (Fajr Adhan)",
    urduTitle: "شیخ مشاری العفاسی (فجر اذان)",
    reciter: "Mishary Rashid Alafasy",
    type: "Fajr",
    src: "/audio/adhan-fajr-alafasy.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/adhan.notifications",
  },
  {
    id: "dua-after-adhan",
    title: "Dua After Adhan",
    urduTitle: "اذان کے بعد کی دعا",
    reciter: "Islamic Archive Audio",
    type: "Dua",
    src: "/audio/dua-after-adhan.mp3",
    license: "Public Domain Mark 1.0",
    sourceUrl: "https://archive.org/details/adhan.notifications",
  },
];

export type QuranReciter = {
  id: string;
  name: string;
  style: string;
};

export const QURAN_RECITERS: QuranReciter[] = [
  { id: "ar.alafasy", name: "Mishary Rashid Alafasy", style: "Murattal" },
  { id: "ar.husary", name: "Mahmoud Khalil Al-Husary", style: "Murattal" },
  { id: "ar.abdulbasitmurattal", name: "Abdul Basit Abdus Samad", style: "Murattal" },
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
    english: "Our Lord, give us in this world that which is good and in the Hereafter that which is good, and protect us from the punishment of the Fire.",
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
    id: "rabbana-la-tuzigh",
    category: "quranic",
    titleEn: "Steadfastness of Heart",
    titleUr: "دل کی استقامت کی دعا",
    arabic: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ",
    urdu: "اے ہمارے رب! ہدایت دینے کے بعد ہمارے دلوں کو ٹیڑھا نہ کر اور ہمیں اپنے پاس سے رحمت عطا فرما۔",
    english: "Our Lord, let not our hearts deviate after You have guided us and grant us from Yourself mercy.",
    source: "Surah Aal-E-Imran 3:8",
  },
  {
    id: "morning-asbahna",
    category: "morning",
    titleEn: "Morning Remembrance",
    titleUr: "صبح کا ذکر",
    arabic: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ",
    urdu: "ہم نے صبح کی اور تمام بادشاہت اللہ ہی کی ہے، اور سب تعریف اللہ کے لیے ہے، اللہ کے سوا کوئی معبود نہیں وہ اکیلا ہے۔",
    english: "We have reached the morning and at this very time all sovereignty belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah alone.",
    source: "Sahih Muslim 2723",
  },
  {
    id: "morning-afiyah",
    category: "morning",
    titleEn: "Seeking Well-being",
    titleUr: "عافیت کی دعا",
    arabic: "اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ",
    urdu: "اے اللہ! میرے بدن، میری سماعت اور میری بصارت میں عافیت عطا فرما، تیرے سوا کوئی معبود نہیں۔",
    english: "O Allah, grant me health in my body, health in my hearing, and health in my sight. None has the right to be worshipped except You.",
    source: "Sunan Abi Dawud 5090",
  },
  {
    id: "evening-amsayna",
    category: "evening",
    titleEn: "Evening Remembrance",
    titleUr: "شام کا ذکر",
    arabic: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ",
    urdu: "ہم نے شام کی اور تمام بادشاہت اللہ ہی کی ہے، اور سب تعریف اللہ کے لیے ہے، اللہ کے سوا کوئی معبود نہیں۔",
    english: "We have reached the evening and at this very time all sovereignty belongs to Allah, and all praise is for Allah.",
    source: "Sahih Muslim 2723",
  },
  {
    id: "evening-protection",
    category: "evening",
    titleEn: "Evening Protection",
    titleUr: "حفاظت کی دعا",
    arabic: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    urdu: "اس اللہ کے نام سے جس کے نام کے ساتھ زمین و آسمان کی کوئی چیز نقصان نہیں پہنچا سکتی اور وہ سننے والا جاننے والا ہے۔",
    english: "In the Name of Allah, with Whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.",
    source: "Sunan Abi Dawud 5088 / Jami` at-Tirmidhi 3388",
  },
  {
    id: "dua-after-adhan-text",
    category: "adhan",
    titleEn: "Supplication After Adhan",
    titleUr: "اذان کے بعد کی دعا",
    arabic: "اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ",
    urdu: "اے اللہ! اس کامل پکار اور قائم ہونے والی نماز کے رب، محمد ﷺ کو وسیلہ اور فضیلت عطا فرما اور انہیں مقامِ محمود پر فائز فرما۔",
    english: "O Allah, Lord of this perfect call and established prayer, grant Muhammad the intercession and favor, and raise him to the praised station You have promised him.",
    source: "Sahih al-Bukhari 614",
  },
  {
    id: "dua-rain",
    category: "travel",
    titleEn: "When It Rains",
    titleUr: "بارش کے وقت کی دعا",
    arabic: "اللَّهُمَّ صَيِّبًا نَافِعًا",
    urdu: "اے اللہ! اسے نفع دینے والی بارش بنا دے۔",
    english: "O Allah, make it a beneficial downpour.",
    source: "Sahih al-Bukhari 1032",
  },
  {
    id: "dua-travel",
    category: "travel",
    titleEn: "Supplication for Travel",
    titleUr: "سفر کی دعا",
    arabic: "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنقَلِبُونَ",
    urdu: "پاک ہے وہ ذات جس نے اسے ہمارے تابع کر دیا حالانکہ ہم اسے قابو میں لانے والے نہ تھے، اور بے شک ہم اپنے رب کی طرف لوٹنے والے ہیں۔",
    english: "Glory is to Him Who has subjected this to us, and we could never have done it by our efforts. Verily, to our Lord we shall return.",
    source: "Surah Az-Zukhruf 43:13–14 · Sahih Muslim 1342",
  },
];

export type TasbeehPreset = {
  id: string;
  arabic: string;
  transliteration: string;
  urdu: string;
  defaultTarget: number;
};

export const TASBEEH_PRESETS: TasbeehPreset[] = [
  { id: "subhanallah", arabic: "سُبْحَانَ اللَّهِ", transliteration: "SubhanAllah", urdu: "اللہ پاک ہے", defaultTarget: 33 },
  { id: "alhamdulillah", arabic: "الْحَمْدُ لِلَّهِ", transliteration: "Alhamdulillah", urdu: "تمام تعریفیں اللہ کے لیے ہیں", defaultTarget: 33 },
  { id: "allahuakbar", arabic: "اللَّهُ أَكْبَرُ", transliteration: "Allahu Akbar", urdu: "اللہ سب سے بڑا ہے", defaultTarget: 34 },
  { id: "astaghfirullah", arabic: "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ", transliteration: "Astaghfirullah", urdu: "میں اللہ سے مغفرت طلب کرتا ہوں", defaultTarget: 100 },
  { id: "tahlil", arabic: "لَا إِلَهَ إِلَّا اللَّهُ", transliteration: "La ilaha illallah", urdu: "اللہ کے سوا کوئی معبود نہیں", defaultTarget: 100 },
  { id: "salawat", arabic: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", transliteration: "Allahumma Salli ala Muhammad", urdu: "درودِ پاک", defaultTarget: 100 },
];
