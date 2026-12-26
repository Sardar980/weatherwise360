"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GeoJsonObject } from "geojson";
import {
  ArrowLeft,
  CloudSun,
  Compass,
  Dam,
  Globe2,
  LoaderCircle,
  MapPin,
  Minus,
  Mountain,
  Navigation,
  Palmtree,
  Plus,
  RotateCcw,
  Search,
  Waves,
  X,
} from "lucide-react";
import type { CountryMapPlace, MapFocusTarget } from "@/components/CountryMap";
import { describeWeatherCode } from "@/lib/weather";

const CountryMap = dynamic(() => import("@/components/CountryMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[520px] items-center justify-center rounded-2xl border border-cyan-400/20 bg-slate-950/80 text-sm text-cyan-200">
      Loading interactive country map…
    </div>
  ),
});

type Props = { type: string; name: string; lat: number; lng: number; detail: string };

type GeoFeatureRecord = {
  type?: string;
  properties?: Record<string, unknown>;
  geometry?: {
    type?: string;
    coordinates?: unknown[];
  };
};

type Place = CountryMapPlace & {
  detail: string;
  country?: string;
  kind:
    | "city"
    | "region"
    | "mountain"
    | "island"
    | "ocean"
    | "dam"
    | "lake"
    | "landmark"
    | "abbottabad";
  zoom?: number;
};

type RegionRecord = {
  name: string;
  lat: number;
  lng: number;
  detail: string;
  feature: GeoFeatureRecord;
};

type SearchSuggestion = {
  id: string;
  kind: "country" | "city";
  name: string;
  country: string;
  subtitle: string;
  lat: number;
  lng: number;
};

// Verified Urdu & common English aliases -> canonical country / city names
const URDU_AND_ALIAS_MAP: Record<string, { query: string; preferredKind?: "country" | "city" }> = {
  "پاکستان": { query: "Pakistan", preferredKind: "country" },
  "راولپنڈی": { query: "Rawalpindi", preferredKind: "city" },
  "لاہور": { query: "Lahore", preferredKind: "city" },
  "اسلام آباد": { query: "Islamabad", preferredKind: "city" },
  "کراچی": { query: "Karachi", preferredKind: "city" },
  "ایبٹ آباد": { query: "Abbottabad", preferredKind: "city" },
  "پشاور": { query: "Peshawar", preferredKind: "city" },
  "کوئٹہ": { query: "Quetta", preferredKind: "city" },
  "ملتان": { query: "Multan", preferredKind: "city" },
  "فیصل آباد": { query: "Faisalabad", preferredKind: "city" },
  "گلگت": { query: "Gilgit", preferredKind: "city" },
  "سکردو": { query: "Skardu", preferredKind: "city" },
  "مظفرآباد": { query: "Muzaffarabad", preferredKind: "city" },
  "گوادر": { query: "Gwadar", preferredKind: "city" },
  "حویلیاں": { query: "Havelian", preferredKind: "city" },
  "امریکہ": { query: "United States of America", preferredKind: "country" },
  "امریکا": { query: "United States of America", preferredKind: "country" },
  "ریاستہائے متحدہ": { query: "United States of America", preferredKind: "country" },
  "ریاستہائے متحدہ امریکہ": { query: "United States of America", preferredKind: "country" },
  "usa": { query: "United States of America", preferredKind: "country" },
  "us": { query: "United States of America", preferredKind: "country" },
  "united states": { query: "United States of America", preferredKind: "country" },
  "america": { query: "United States of America", preferredKind: "country" },
  "بھارت": { query: "India", preferredKind: "country" },
  "انڈیا": { query: "India", preferredKind: "country" },
  "ہندوستان": { query: "India", preferredKind: "country" },
  "ترکی": { query: "Turkey", preferredKind: "country" },
  "ترکیہ": { query: "Turkey", preferredKind: "country" },
  "turkiye": { query: "Turkey", preferredKind: "country" },
  "türkiye": { query: "Turkey", preferredKind: "country" },
  "مدینہ": { query: "Madinah", preferredKind: "city" },
  "مدینہ منورہ": { query: "Madinah", preferredKind: "city" },
  "medina": { query: "Madinah", preferredKind: "city" },
  "مکہ": { query: "Makkah", preferredKind: "city" },
  "مکہ مکرمہ": { query: "Makkah", preferredKind: "city" },
  "mecca": { query: "Makkah", preferredKind: "city" },
  "سعودی عرب": { query: "Saudi Arabia", preferredKind: "country" },
  "دبئی": { query: "Dubai", preferredKind: "city" },
  "لندن": { query: "London", preferredKind: "city" },
  "برطانیہ": { query: "United Kingdom", preferredKind: "country" },
  "uk": { query: "United Kingdom", preferredKind: "country" },
  "چین": { query: "China", preferredKind: "country" },
  "جاپان": { query: "Japan", preferredKind: "country" },
  "مصر": { query: "Egypt", preferredKind: "country" },
  "کینیڈا": { query: "Canada", preferredKind: "country" },
  "آسٹریلیا": { query: "Australia", preferredKind: "country" },
  "استنبول": { query: "Istanbul", preferredKind: "city" },
};

const COUNTRY_NAME_ALIASES: Record<string, string> = {
  "united states": "United States of America",
  "usa": "United States of America",
  "u.s.a.": "United States of America",
  "türkiye": "Turkey",
  "turkiye": "Turkey",
  "uk": "United Kingdom",
  "uae": "United Arab Emirates",
};

function canonicalCountryName(raw: string): string {
  const trimmed = raw.trim();
  return COUNTRY_NAME_ALIASES[trimmed.toLowerCase()] || trimmed;
}

const PAKISTAN_CITIES: Place[] = [
  { name: "Abbottabad", country: "Pakistan", lat: 34.1463, lng: 73.2117, detail: "Khyber Pakhtunkhwa · Hazara Division headquarters (City of Pines)", kind: "city", zoom: 12 },
  { name: "Islamabad", country: "Pakistan", lat: 33.6844, lng: 73.0479, detail: "Islamabad Capital Territory · Federal capital of Pakistan", kind: "city", zoom: 12 },
  { name: "Rawalpindi", country: "Pakistan", lat: 33.5651, lng: 73.0169, detail: "Punjab · Historic garrison & twin city of Islamabad", kind: "city", zoom: 12 },
  { name: "Lahore", country: "Pakistan", lat: 31.5204, lng: 74.3587, detail: "Punjab · Provincial & cultural capital of Pakistan", kind: "city", zoom: 12 },
  { name: "Karachi", country: "Pakistan", lat: 24.8607, lng: 67.0011, detail: "Sindh · Largest city & major Arabian Sea port", kind: "city", zoom: 11 },
  { name: "Peshawar", country: "Pakistan", lat: 34.0151, lng: 71.5249, detail: "Khyber Pakhtunkhwa · Provincial capital", kind: "city", zoom: 12 },
  { name: "Quetta", country: "Pakistan", lat: 30.1798, lng: 66.975, detail: "Balochistan · Provincial capital", kind: "city", zoom: 12 },
  { name: "Gilgit", country: "Pakistan", lat: 35.9208, lng: 74.3144, detail: "Gilgit-Baltistan · Administrative capital", kind: "city", zoom: 12 },
  { name: "Skardu", country: "Pakistan", lat: 35.2971, lng: 75.6333, detail: "Gilgit-Baltistan · Gateway to K2 & Baltoro", kind: "city", zoom: 12 },
  { name: "Muzaffarabad", country: "Pakistan", lat: 34.37, lng: 73.4711, detail: "Azad Jammu & Kashmir · Capital city", kind: "city", zoom: 12 },
  { name: "Multan", country: "Pakistan", lat: 30.1575, lng: 71.5249, detail: "Punjab · Historic city on the Chenab plains", kind: "city", zoom: 12 },
  { name: "Faisalabad", country: "Pakistan", lat: 31.4504, lng: 73.135, detail: "Punjab · Major industrial center", kind: "city", zoom: 12 },
  { name: "Gwadar", country: "Pakistan", lat: 25.1264, lng: 62.3225, detail: "Balochistan · Deep-sea Arabian Sea port", kind: "city", zoom: 12 },
  { name: "Hyderabad", country: "Pakistan", lat: 25.396, lng: 68.3578, detail: "Sindh · Lower Indus city", kind: "city", zoom: 12 },
];

// Verified real local landmarks keyed strictly by canonical lowercase city name
// Shown ONLY for that matching city (never shown for unrelated cities)
const VERIFIED_CITY_LANDMARKS: Record<string, Place[]> = {
  abbottabad: [
    { name: "Abbottabad City Center", country: "Pakistan", lat: 34.1463, lng: 73.2117, detail: "Abbottabad · Main Mall Road & pine valley center", kind: "abbottabad", zoom: 14 },
    { name: "Ilyasi Mosque", country: "Pakistan", lat: 34.1695, lng: 73.241, detail: "Nawan Shehr, Abbottabad · Historic 1932 mosque over a natural mountain spring", kind: "abbottabad", zoom: 15 },
    { name: "Shimla Hill (Shimla Pahari)", country: "Pakistan", lat: 34.1558, lng: 73.2255, detail: "Abbottabad · Scenic pine ridge viewpoint overlooking the valley", kind: "abbottabad", zoom: 14 },
    { name: "PMA Kakul", country: "Pakistan", lat: 34.1869, lng: 73.2554, detail: "Kakul, Abbottabad · Pakistan Military Academy in eastern hills", kind: "abbottabad", zoom: 14 },
    { name: "Harnoi Lake & Valley", country: "Pakistan", lat: 34.1578, lng: 73.3204, detail: "Abbottabad–Nathiagali Road · Mountain stream & valley", kind: "abbottabad", zoom: 14 },
    { name: "Thandiani Hill Station", country: "Pakistan", lat: 34.2314, lng: 73.3522, detail: "Abbottabad District · 2,750 m forested Himalayan ridge", kind: "abbottabad", zoom: 13 },
    { name: "Nathia Gali (Galyat)", country: "Pakistan", lat: 34.0729, lng: 73.3812, detail: "Abbottabad District · 2,410 m alpine hill station", kind: "abbottabad", zoom: 13 },
    { name: "Ayubia National Park", country: "Pakistan", lat: 34.0285, lng: 73.4017, detail: "Galyat, Abbottabad · Protected forest & Pipeline Track", kind: "abbottabad", zoom: 13 },
    { name: "Havelian", country: "Pakistan", lat: 34.0531, lng: 73.1599, detail: "Abbottabad District · Southern gateway & railway terminus", kind: "abbottabad", zoom: 13 },
    { name: "Sajikot Waterfall", country: "Pakistan", lat: 34.0005, lng: 73.2719, detail: "Havelian Tehsil, Abbottabad · Cascading mountain waterfall", kind: "abbottabad", zoom: 14 },
    { name: "Lady Garden Public Park", country: "Pakistan", lat: 34.1492, lng: 73.2166, detail: "Central Abbottabad · Historic public park", kind: "abbottabad", zoom: 15 },
    { name: "Ayub Medical Complex", country: "Pakistan", lat: 34.2054, lng: 73.2435, detail: "Mansehra Road, Abbottabad · Regional teaching hospital", kind: "abbottabad", zoom: 15 },
  ],
  rawalpindi: [
    { name: "Ayub National Park", country: "Pakistan", lat: 33.5698, lng: 73.0819, detail: "GT Road, Rawalpindi · Expansive historic national park & lake", kind: "landmark", zoom: 14 },
    { name: "Rawalpindi Cricket Stadium", country: "Pakistan", lat: 33.6509, lng: 73.0764, detail: "Shamsabad, Rawalpindi · International Test & ODI cricket venue", kind: "landmark", zoom: 15 },
    { name: "Raja Bazaar", country: "Pakistan", lat: 33.6164, lng: 73.0581, detail: "Old Rawalpindi · Historic commercial market district", kind: "landmark", zoom: 15 },
    { name: "Nawaz Sharif Park", country: "Pakistan", lat: 33.6484, lng: 73.0749, detail: "Murree Road, Rawalpindi · Public urban park", kind: "landmark", zoom: 15 },
    { name: "Saddar Rawalpindi", country: "Pakistan", lat: 33.5973, lng: 73.0528, detail: "Cantonment commercial center of Rawalpindi", kind: "landmark", zoom: 14 },
  ],
  lahore: [
    { name: "Badshahi Mosque", country: "Pakistan", lat: 31.5881, lng: 74.3105, detail: "Walled City, Lahore · Iconic 1673 Mughal mosque", kind: "landmark", zoom: 15 },
    { name: "Lahore Fort (Shahi Qila)", country: "Pakistan", lat: 31.5882, lng: 74.3156, detail: "UNESCO World Heritage Mughal citadel", kind: "landmark", zoom: 15 },
    { name: "Minar-e-Pakistan", country: "Pakistan", lat: 31.5925, lng: 74.3095, detail: "Greater Iqbal Park · National monument of the 1940 Lahore Resolution", kind: "landmark", zoom: 15 },
    { name: "Shalimar Gardens", country: "Pakistan", lat: 31.5859, lng: 74.3818, detail: "UNESCO World Heritage Mughal terraced gardens (1641)", kind: "landmark", zoom: 15 },
    { name: "Liberty Market, Gulberg", country: "Pakistan", lat: 31.5112, lng: 74.3422, detail: "Central Gulberg commercial landmark", kind: "landmark", zoom: 14 },
  ],
  islamabad: [
    { name: "Faisal Mosque", country: "Pakistan", lat: 33.7297, lng: 73.0372, detail: "Margalla Foothills, Islamabad · Pakistan's national mosque", kind: "landmark", zoom: 15 },
    { name: "Pakistan Monument", country: "Pakistan", lat: 33.6931, lng: 73.0689, detail: "Shakarparian Hills · National heritage monument & museum", kind: "landmark", zoom: 15 },
    { name: "Daman-e-Koh", country: "Pakistan", lat: 33.7393, lng: 73.0554, detail: "Margalla Hills · Panoramic viewpoint over Islamabad", kind: "landmark", zoom: 14 },
    { name: "Rawal Lake", country: "Pakistan", lat: 33.7024, lng: 73.1286, detail: "Artificial reservoir supplying Islamabad & Rawalpindi", kind: "lake", zoom: 13 },
    { name: "Centaurus / Blue Area", country: "Pakistan", lat: 33.7077, lng: 73.0498, detail: "Jinnah Avenue · Central Islamabad business district", kind: "landmark", zoom: 14 },
  ],
  karachi: [
    { name: "Mazar-e-Quaid", country: "Pakistan", lat: 24.8754, lng: 67.041, detail: "Jamshed Quarters, Karachi · Mausoleum of Quaid-e-Azam Muhammad Ali Jinnah", kind: "landmark", zoom: 15 },
    { name: "Clifton Beach (Sea View)", country: "Pakistan", lat: 24.7937, lng: 67.0339, detail: "Arabian Sea coastline in Clifton, Karachi", kind: "landmark", zoom: 14 },
    { name: "Mohatta Palace", country: "Pakistan", lat: 24.8143, lng: 67.0334, detail: "Clifton · 1927 historic museum & heritage palace", kind: "landmark", zoom: 15 },
    { name: "Frere Hall", country: "Pakistan", lat: 24.8473, lng: 67.0329, detail: "Saddar · 1865 Victorian Gothic landmark & gardens", kind: "landmark", zoom: 15 },
    { name: "Manora Island", country: "Pakistan", lat: 24.7955, lng: 66.9735, detail: "Karachi Harbour · Arabian Sea peninsula & lighthouse", kind: "island", zoom: 13 },
  ],
  madinah: [
    { name: "Al-Masjid an-Nabawi", country: "Saudi Arabia", lat: 24.4672, lng: 39.6112, detail: "Central Madinah · The Prophet's Mosque", kind: "landmark", zoom: 15 },
    { name: "Quba Mosque", country: "Saudi Arabia", lat: 24.4393, lng: 39.6173, detail: "Southern Madinah · First mosque built in Islamic history", kind: "landmark", zoom: 15 },
    { name: "Mount Uhud", country: "Saudi Arabia", lat: 24.5036, lng: 39.6119, detail: "Northern Madinah · Historic mountain & Uhud site", kind: "mountain", zoom: 14 },
    { name: "Masjid al-Qiblatayn", country: "Saudi Arabia", lat: 24.4842, lng: 39.5786, detail: "Madinah · Mosque of the Two Qiblas", kind: "landmark", zoom: 15 },
  ],
  medina: [
    { name: "Al-Masjid an-Nabawi", country: "Saudi Arabia", lat: 24.4672, lng: 39.6112, detail: "Central Madinah · The Prophet's Mosque", kind: "landmark", zoom: 15 },
    { name: "Quba Mosque", country: "Saudi Arabia", lat: 24.4393, lng: 39.6173, detail: "Southern Madinah · First mosque built in Islamic history", kind: "landmark", zoom: 15 },
    { name: "Mount Uhud", country: "Saudi Arabia", lat: 24.5036, lng: 39.6119, detail: "Northern Madinah · Historic mountain & Uhud site", kind: "mountain", zoom: 14 },
    { name: "Masjid al-Qiblatayn", country: "Saudi Arabia", lat: 24.4842, lng: 39.5786, detail: "Madinah · Mosque of the Two Qiblas", kind: "landmark", zoom: 15 },
  ],
};

const PAKISTAN_REGIONS: Place[] = [
  { name: "Khyber Pakhtunkhwa", country: "Pakistan", lat: 34.3, lng: 72.1, detail: "Province · Peshawar, Abbottabad & Swat", kind: "region", zoom: 7 },
  { name: "Punjab", country: "Pakistan", lat: 31.1, lng: 72.8, detail: "Province · Lahore, Rawalpindi & Multan", kind: "region", zoom: 7 },
  { name: "Sindh", country: "Pakistan", lat: 26.1, lng: 68.4, detail: "Province · Karachi & Hyderabad", kind: "region", zoom: 7 },
  { name: "Balochistan", country: "Pakistan", lat: 28.5, lng: 65.5, detail: "Province · Quetta & Gwadar", kind: "region", zoom: 6 },
  { name: "Gilgit-Baltistan", country: "Pakistan", lat: 35.8, lng: 74.9, detail: "Northern Mountain Region · Gilgit, Skardu, Hunza & K2", kind: "region", zoom: 7 },
  { name: "Azad Jammu & Kashmir", country: "Pakistan", lat: 33.9, lng: 73.8, detail: "Mountain Region · Muzaffarabad & Mirpur", kind: "region", zoom: 8 },
  { name: "Islamabad Capital Territory", country: "Pakistan", lat: 33.69, lng: 73.05, detail: "Federal Capital Territory", kind: "region", zoom: 10 },
];

const PAKISTAN_WONDERS: Place[] = [
  { name: "K2 (Mount Godwin-Austen)", country: "Pakistan", lat: 35.8808, lng: 76.5158, detail: "Karakoram · 8,611 m · World's 2nd-highest peak", kind: "mountain", zoom: 10 },
  { name: "Nanga Parbat", country: "Pakistan", lat: 35.2375, lng: 74.5891, detail: "Himalayas · 8,126 m · Diamer, Gilgit-Baltistan", kind: "mountain", zoom: 10 },
  { name: "Broad Peak", country: "Pakistan", lat: 35.8117, lng: 76.565, detail: "Karakoram · 8,051 m · Concordia", kind: "mountain", zoom: 10 },
  { name: "Rakaposhi", country: "Pakistan", lat: 36.1433, lng: 74.4892, detail: "Karakoram · 7,788 m · Nagar & Hunza", kind: "mountain", zoom: 10 },
  { name: "Tirich Mir", country: "Pakistan", lat: 36.2547, lng: 71.8439, detail: "Hindu Kush · 7,708 m · Chitral, KP", kind: "mountain", zoom: 10 },
  { name: "Tarbela Dam", country: "Pakistan", lat: 34.0889, lng: 72.6978, detail: "Operational · Indus River · 4,888 MW", kind: "dam", zoom: 11 },
  { name: "Mangla Dam", country: "Pakistan", lat: 33.1422, lng: 73.645, detail: "Operational · Jhelum River · Mirpur", kind: "dam", zoom: 11 },
  { name: "Diamer-Bhasha Dam", country: "Pakistan", lat: 35.5194, lng: 73.7389, detail: "Under Construction · Upper Indus · 4,500 MW planned", kind: "dam", zoom: 11 },
  { name: "Attabad Lake", country: "Pakistan", lat: 36.3292, lng: 74.8644, detail: "Gojal Hunza · Glacial turquoise lake", kind: "lake", zoom: 12 },
  { name: "Astola Island", country: "Pakistan", lat: 25.1225, lng: 63.8481, detail: "Arabian Sea · Pakistan's largest offshore island", kind: "island", zoom: 12 },
  { name: "Arabian Sea Coast", country: "Pakistan", lat: 24.4, lng: 66.2, detail: "Northern Indian Ocean · Makran & Sindh coast", kind: "ocean", zoom: 7 },
  { name: "Hunza Valley", country: "Pakistan", lat: 36.32, lng: 74.65, detail: "Gilgit-Baltistan · Karakoram Highway valley", kind: "landmark", zoom: 11 },
];

const COUNTRY_CITIES: Record<string, Place[]> = {
  Pakistan: PAKISTAN_CITIES,
  "United States of America": [
    { name: "Washington, D.C.", country: "United States of America", lat: 38.9072, lng: -77.0369, detail: "Federal capital of the United States", kind: "city", zoom: 11 },
    { name: "New York", country: "United States of America", lat: 40.7128, lng: -74.006, detail: "New York · Largest US metropolis", kind: "city", zoom: 11 },
    { name: "Los Angeles", country: "United States of America", lat: 34.0522, lng: -118.2437, detail: "California · Pacific coast metropolis", kind: "city", zoom: 11 },
    { name: "Chicago", country: "United States of America", lat: 41.8781, lng: -87.6298, detail: "Illinois · Lake Michigan shoreline", kind: "city", zoom: 11 },
    { name: "Houston", country: "United States of America", lat: 29.7604, lng: -95.3698, detail: "Texas · Gulf Coast hub", kind: "city", zoom: 11 },
    { name: "San Francisco", country: "United States of America", lat: 37.7749, lng: -122.4194, detail: "California · Bay Area", kind: "city", zoom: 11 },
  ],
  India: [
    { name: "New Delhi", country: "India", lat: 28.6139, lng: 77.209, detail: "National Capital Territory of Delhi", kind: "city", zoom: 11 },
    { name: "Mumbai", country: "India", lat: 19.076, lng: 72.8777, detail: "Maharashtra · Arabian Sea coast", kind: "city", zoom: 11 },
    { name: "Kolkata", country: "India", lat: 22.5726, lng: 88.3639, detail: "West Bengal · Hooghly River", kind: "city", zoom: 11 },
    { name: "Bengaluru", country: "India", lat: 12.9716, lng: 77.5946, detail: "Karnataka · Deccan Plateau", kind: "city", zoom: 11 },
    { name: "Jaipur", country: "India", lat: 26.9124, lng: 75.7873, detail: "Rajasthan · Pink City", kind: "city", zoom: 11 },
  ],
  Turkey: [
    { name: "Ankara", country: "Turkey", lat: 39.9334, lng: 32.8597, detail: "Central Anatolia · National capital of Turkey", kind: "city", zoom: 11 },
    { name: "Istanbul", country: "Turkey", lat: 41.0082, lng: 28.9784, detail: "Bosphorus Strait · Transcontinental metropolis", kind: "city", zoom: 11 },
    { name: "Izmir", country: "Turkey", lat: 38.4237, lng: 27.1428, detail: "Aegean Sea coast", kind: "city", zoom: 11 },
    { name: "Antalya", country: "Turkey", lat: 36.8969, lng: 30.7133, detail: "Mediterranean coast", kind: "city", zoom: 11 },
  ],
  "Saudi Arabia": [
    { name: "Riyadh", country: "Saudi Arabia", lat: 24.7136, lng: 46.6753, detail: "Capital city of Saudi Arabia", kind: "city", zoom: 11 },
    { name: "Madinah", country: "Saudi Arabia", lat: 24.4672, lng: 39.6112, detail: "Al-Madinah Al-Munawwarah · Hejaz", kind: "city", zoom: 12 },
    { name: "Makkah", country: "Saudi Arabia", lat: 21.4225, lng: 39.8262, detail: "Makkah Al-Mukarramah · Holy Kaaba", kind: "city", zoom: 12 },
    { name: "Jeddah", country: "Saudi Arabia", lat: 21.4858, lng: 39.1925, detail: "Red Sea port city", kind: "city", zoom: 11 },
  ],
  Brazil: [
    { name: "Brasilia", country: "Brazil", lat: -15.7939, lng: -47.8828, detail: "Federal capital", kind: "city", zoom: 11 },
    { name: "Sao Paulo", country: "Brazil", lat: -23.5505, lng: -46.6333, detail: "Major metropolitan city", kind: "city", zoom: 11 },
    { name: "Rio de Janeiro", country: "Brazil", lat: -22.9068, lng: -43.1729, detail: "Atlantic coastal city", kind: "city", zoom: 11 },
    { name: "Manaus", country: "Brazil", lat: -3.119, lng: -60.0217, detail: "Amazonas basin", kind: "city", zoom: 11 },
  ],
};

function featureCenter(feature: GeoFeatureRecord): [number, number] {
  const g = feature?.geometry;
  if (!g || !Array.isArray(g.coordinates)) return [0, 0];
  let rings: number[][][] = [];
  if (g.type === "Polygon") {
    rings = [g.coordinates[0] as number[][]];
  } else if (g.type === "MultiPolygon") {
    rings = (g.coordinates as number[][][][]).map((poly) => poly[0] || []);
  }
  const largest = rings.sort((a, b) => b.length - a.length)[0] || [];
  if (!largest.length) return [0, 0];
  let latSum = 0;
  let lngSum = 0;
  for (const pt of largest) {
    lngSum += pt[0] || 0;
    latSum += pt[1] || 0;
  }
  return [latSum / largest.length, lngSum / largest.length];
}

function countryBadge(countryName: string): string {
  const c = countryName.toLowerCase();
  if (c === "pakistan") return "🇵🇰";
  if (c.includes("united states")) return "🇺🇸";
  if (c === "india") return "🇮🇳";
  if (c === "turkey" || c === "türkiye") return "🇹🇷";
  if (c === "saudi arabia") return "🇸🇦";
  if (c === "brazil") return "🇧🇷";
  if (c === "united kingdom") return "🇬🇧";
  if (c === "china") return "🇨🇳";
  if (c === "japan") return "🇯🇵";
  return "🌍";
}

export default function WorldDetail3D({ type, name, lat, lng, detail }: Props) {
  const initialCanonicalCountry =
    type === "country" ? canonicalCountryName(name) : canonicalCountryName(detail.split("·")[0] || name);
  const [activeCountry, setActiveCountry] = useState<string>(
    type === "country" ? initialCanonicalCountry : detail.includes("Pakistan") ? "Pakistan" : initialCanonicalCountry
  );
  const [activeCenter, setActiveCenter] = useState<[number, number]>([
    lat || (initialCanonicalCountry === "Pakistan" ? 30.3753 : 0),
    lng || (initialCanonicalCountry === "Pakistan" ? 69.3451 : 0),
  ]);
  const [selected, setSelected] = useState<Place | null>(() =>
    type !== "country"
      ? {
          name,
          country: detail || name,
          lat,
          lng,
          detail: detail || `${name}`,
          kind: "city",
          zoom: 12,
        }
      : null
  );

  // Track whether user explicitly switched away from initial default Pakistan view
  const [selectedCityContext, setSelectedCityContext] = useState<string | null>(
    type !== "country" ? name : null
  );

  // Same-page Country & City Search state (Urdu + English)
  const [searchInput, setSearchInput] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  const [countries, setCountries] = useState<GeoFeatureRecord[]>([]);
  const [adminRegions, setAdminRegions] = useState<GeoFeatureRecord[]>([]);
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(() =>
    type !== "country" && (lat !== 0 || lng !== 0) ? { lat, lng, zoom: 11, nonce: 1 } : null
  );
  const [zoomCommand, setZoomCommand] = useState<{ delta: number; nonce: number }>({
    delta: 0,
    nonce: 0,
  });
  const [resetNonce, setResetNonce] = useState(0);
  const [dataLoading, setDataLoading] = useState(true);
  const [liveWeather, setLiveWeather] = useState<{
    tempC: number;
    condition: string;
    emoji: string;
    windKmh: number;
  } | null>(null);

  const isPakistan = activeCountry.toLowerCase() === "pakistan";

  const countryFeature = useMemo(
    () =>
      countries.find((f) => {
        const n = String(f.properties?.ADMIN || f.properties?.NAME || f.properties?.name || "");
        return n.toLowerCase() === activeCountry.toLowerCase();
      }) || null,
    [countries, activeCountry]
  );

  const regions = useMemo<RegionRecord[]>(() => {
    const matches = adminRegions.filter((f) => {
      const p = f.properties || {};
      const admin = String(p.admin || p.ADMIN || p.admin_name || p.adm0_name || p.sovereignt || "");
      return admin.toLowerCase() === activeCountry.toLowerCase();
    });
    return matches.map((f) => {
      const [rLat, rLng] = featureCenter(f);
      const p = f.properties || {};
      return {
        name: String(p.name_en || p.name || p.NAME || p.name_alt || "Region"),
        lat: rLat,
        lng: rLng,
        detail: `${activeCountry} · Province / state`,
        feature: f,
      };
    });
  }, [adminRegions, activeCountry]);

  const cities = useMemo(
    () => COUNTRY_CITIES[activeCountry] || (isPakistan ? PAKISTAN_CITIES : []),
    [activeCountry, isPakistan]
  );

  // Load Natural Earth country + province GeoJSON once
  useEffect(() => {
    let alive = true;
    const urls = [
      "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson",
      "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson",
    ];
    Promise.all(
      urls.map((url) =>
        fetch(url)
          .then((r) => {
            if (!r.ok) throw new Error("Geographic data unavailable");
            return r.json();
          })
          .catch(() => ({ features: [] }))
      )
    )
      .then(([world, admin]) => {
        if (alive) {
          setCountries((world.features || []) as GeoFeatureRecord[]);
          setAdminRegions((admin.features || []) as GeoFeatureRecord[]);
        }
      })
      .finally(() => {
        if (alive) setDataLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Dismiss search dropdown on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // Fetch live Open-Meteo weather for active focus coordinates
  const activeLat = selected?.lat ?? activeCenter[0];
  const activeLng = selected?.lng ?? activeCenter[1];
  useEffect(() => {
    let alive = true;
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${activeLat}&longitude=${activeLng}&current=temperature_2m,weather_code,wind_speed_10m,is_day&timezone=auto`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!alive || !json?.current) return;
        const meta = describeWeatherCode(
          Number(json.current.weather_code ?? 0),
          Number(json.current.is_day ?? 1)
        );
        setLiveWeather({
          tempC: Math.round(Number(json.current.temperature_2m ?? 0)),
          condition: meta.label,
          emoji: meta.emoji,
          windKmh: Math.round(Number(json.current.wind_speed_10m ?? 0)),
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [activeLat, activeLng]);

  const focusPlace = useCallback(
    (p: Place) => {
      const targetCountry = p.country ? canonicalCountryName(p.country) : activeCountry;
      if (targetCountry && targetCountry.toLowerCase() !== activeCountry.toLowerCase()) {
        setActiveCountry(targetCountry);
      }
      setSelected(p);
      if (p.kind === "city" || p.kind === "abbottabad") {
        setSelectedCityContext(
          p.kind === "abbottabad" ? "Abbottabad" : p.name
        );
      } else if (p.kind === "region") {
        setSelectedCityContext(null);
      }
      setFocusTarget({
        lat: p.lat,
        lng: p.lng,
        zoom: p.zoom || (p.kind === "region" ? 7 : p.kind === "abbottabad" ? 14 : 12),
        nonce: Date.now(),
      });
    },
    [activeCountry]
  );

  const applySuggestion = useCallback(
    (item: SearchSuggestion) => {
      setDropdownOpen(false);
      setSearchMessage("");
      setSearchInput(item.kind === "country" ? item.name : `${item.name}, ${item.country}`);

      if (item.kind === "country") {
        const canon = canonicalCountryName(item.name);
        setActiveCountry(canon);
        setActiveCenter([item.lat, item.lng]);
        setSelected(null);
        setSelectedCityContext(null);
        setFocusTarget(null);
        setResetNonce((n) => n + 1);
      } else {
        const canonCountry = canonicalCountryName(item.country || activeCountry);
        setActiveCountry(canonCountry);
        setActiveCenter([item.lat, item.lng]);
        setSelectedCityContext(item.name);
        const place: Place = {
          name: item.name,
          country: canonCountry,
          lat: item.lat,
          lng: item.lng,
          detail: item.subtitle || `${item.name}, ${canonCountry}`,
          kind: "city",
          zoom: 12,
        };
        setSelected(place);
        setFocusTarget({
          lat: item.lat,
          lng: item.lng,
          zoom: 12,
          nonce: Date.now(),
        });
      }
    },
    [activeCountry]
  );

  // Build combined Urdu + English Country & City search suggestions
  const resolveQueryResults = useCallback(
    async (rawInput: string): Promise<SearchSuggestion[]> => {
      const cleaned = rawInput.trim();
      if (!cleaned) return [];

      const lower = cleaned.toLowerCase();
      const aliasHit = URDU_AND_ALIAS_MAP[cleaned] || URDU_AND_ALIAS_MAP[lower];
      const effectiveQuery = aliasHit ? aliasHit.query : cleaned;
      const effectiveLower = effectiveQuery.toLowerCase();

      const results: SearchSuggestion[] = [];
      const seen = new Set<string>();

      // 1. Match Natural Earth Countries (exact or substring)
      const matchedCountries = countries
        .map((f) => {
          const cname = String(f.properties?.ADMIN || f.properties?.NAME || f.properties?.name || "");
          return { cname, f };
        })
        .filter(({ cname }) => {
          const cl = cname.toLowerCase();
          return (
            cl === effectiveLower ||
            cl.includes(effectiveLower) ||
            (effectiveLower.length >= 3 && effectiveLower.includes(cl))
          );
        })
        .sort((a, b) => {
          const aExact = a.cname.toLowerCase() === effectiveLower ? 0 : 1;
          const bExact = b.cname.toLowerCase() === effectiveLower ? 0 : 1;
          return aExact - bExact || a.cname.length - b.cname.length;
        })
        .slice(0, 4);

      for (const { cname, f } of matchedCountries) {
        const [cLat, cLng] = featureCenter(f);
        const key = `country:${cname.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            id: key,
            kind: "country",
            name: cname,
            country: cname,
            subtitle: `Country Map · ${String(f.properties?.CONTINENT || "Earth")}`,
            lat: cLat,
            lng: cLng,
          });
        }
      }

      // 2. Match verified curated cities (instant even offline!)
      const allKnownCities = Object.values(COUNTRY_CITIES).flat();
      for (const c of allKnownCities) {
        if (
          c.name.toLowerCase() === effectiveLower ||
          c.name.toLowerCase().includes(effectiveLower)
        ) {
          const cname = canonicalCountryName(c.country || "");
          const key = `city:${c.name.toLowerCase()}:${cname.toLowerCase()}`;
          if (!seen.has(key)) {
            seen.add(key);
            results.push({
              id: key,
              kind: "city",
              name: c.name,
              country: cname,
              subtitle: c.detail,
              lat: c.lat,
              lng: c.lng,
            });
          }
        }
      }

      // 3. Query Open-Meteo Geocoding API for any global city (English & Urdu)
      if (!aliasHit || aliasHit.preferredKind !== "country") {
        try {
          const isUrduScript = /[\u0600-\u06FF]/.test(cleaned);
          const langParam = isUrduScript && !aliasHit ? "ur" : "en";
          const res = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
              effectiveQuery
            )}&count=6&language=${langParam}&format=json`
          );
          if (res.ok) {
            const json = await res.json();
            const list = Array.isArray(json?.results) ? json.results : [];
            for (const row of list) {
              const cityName = String(row.name || "");
              const countryName = canonicalCountryName(String(row.country || ""));
              if (!cityName || !Number.isFinite(row.latitude) || !Number.isFinite(row.longitude)) {
                continue;
              }
              const key = `city:${cityName.toLowerCase()}:${countryName.toLowerCase()}`;
              if (!seen.has(key)) {
                seen.add(key);
                const regionText = row.admin1 ? `${row.admin1}, ` : "";
                results.push({
                  id: key,
                  kind: "city",
                  name: cityName,
                  country: countryName || cityName,
                  subtitle: `${regionText}${countryName}`,
                  lat: Number(row.latitude),
                  lng: Number(row.longitude),
                });
              }
            }
          }
        } catch {
          // Local country/city matches remain available
        }
      }

      // If alias explicitly prefers city or country, prioritize that kind first
      if (aliasHit?.preferredKind) {
        results.sort((a, b) => {
          const aMatch = a.kind === aliasHit.preferredKind ? 0 : 1;
          const bMatch = b.kind === aliasHit.preferredKind ? 0 : 1;
          return aMatch - bMatch;
        });
      }

      return results.slice(0, 8);
    },
    [countries]
  );

  // Debounced live autocomplete as the user types in Urdu or English
  useEffect(() => {
    const q = searchInput.trim();
    if (q.length < 2) {
      const raf = window.requestAnimationFrame(() => {
        setSuggestions([]);
        setSearchLoading(false);
      });
      return () => window.cancelAnimationFrame(raf);
    }
    let alive = true;
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      const list = await resolveQueryResults(q);
      if (alive) {
        setSuggestions(list);
        setSearchLoading(false);
      }
    }, 220);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [searchInput, resolveQueryResults]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setSearchLoading(true);
    setSearchMessage("");
    const list = await resolveQueryResults(q);
    setSearchLoading(false);
    setSuggestions(list);
    if (list.length > 0) {
      applySuggestion(list[0]);
    } else {
      setSearchMessage(`No country or city matched "${q}". Try English or Urdu (e.g. Rawalpindi, لاہور, Turkey, مدینہ).`);
    }
  };

  // Dynamic Zoom-to Button Label & Action (NEVER hardcodes Abbottabad when another city/country is active)
  const dynamicZoomInfo = useMemo(() => {
    if (selected && selected.kind !== "region") {
      const targetCountry = selected.country || activeCountry;
      const label =
        targetCountry && targetCountry.toLowerCase() !== selected.name.toLowerCase()
          ? `Zoom to ${selected.name}, ${targetCountry}`
          : `Zoom to ${selected.name}`;
      return {
        label,
        onClick: () =>
          setFocusTarget({
            lat: selected.lat,
            lng: selected.lng,
            zoom: selected.zoom || 12,
            nonce: Date.now(),
          }),
      };
    }
    if (selected && selected.kind === "region") {
      return {
        label: `Zoom to ${selected.name}, ${activeCountry}`,
        onClick: () =>
          setFocusTarget({
            lat: selected.lat,
            lng: selected.lng,
            zoom: selected.zoom || 7,
            nonce: Date.now(),
          }),
      };
    }
    return {
      label: `Zoom to ${activeCountry}`,
      onClick: () => {
        setFocusTarget(null);
        setResetNonce((n) => n + 1);
      },
    };
  }, [selected, activeCountry]);

  const handleResetCountry = () => {
    setSelected(null);
    setSelectedCityContext(null);
    setFocusTarget(null);
    setResetNonce((n) => n + 1);
  };

  // Verified local landmarks ONLY for the currently selected city (or Abbottabad if initially opened at Abbottabad)
  const activeCityKey = (selectedCityContext || "").toLowerCase();
  const activeLocalLandmarks = useMemo<Place[]>(() => {
    if (activeCityKey && VERIFIED_CITY_LANDMARKS[activeCityKey]) {
      return VERIFIED_CITY_LANDMARKS[activeCityKey];
    }
    return [];
  }, [activeCityKey]);

  const activeRegionFeature = useMemo(() => {
    if (selected?.kind !== "region") return null;
    const matched = regions.find(
      (r) =>
        r.name.toLowerCase() === selected.name.toLowerCase() ||
        r.name.toLowerCase().includes(selected.name.toLowerCase().split(" ")[0])
    );
    return (matched?.feature as GeoJsonObject | undefined) || null;
  }, [selected, regions]);

  const provinceGeoList = useMemo(
    () => regions.map((r) => r.feature as GeoJsonObject),
    [regions]
  );

  // Build map markers dynamically for the active country & selected city — never leak Abbottabad pins when another city/country is active
  const mapPlaces = useMemo<CountryMapPlace[]>(() => {
    const merged: Place[] = [];
    if (selected) merged.push(selected);
    merged.push(...activeLocalLandmarks);
    merged.push(...cities);
    if (isPakistan && !selectedCityContext) {
      merged.push(...PAKISTAN_WONDERS);
    }
    const seen = new Set<string>();
    return merged.filter((p) => {
      if (seen.has(p.name)) return false;
      seen.add(p.name);
      return true;
    });
  }, [selected, activeLocalLandmarks, cities, isPakistan, selectedCityContext]);

  const headingTitle = selected
    ? `${selected.name}, ${selected.country || activeCountry}`
    : activeCountry;

  return (
    <main className="relative z-10 min-h-screen w-full overflow-x-clip bg-[#040a14]/96 px-3 py-4 text-white sm:px-5">
      <div className="mx-auto w-full max-w-[1460px]">
        {/* Top Header Bar */}
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-cyan-300">
              <Globe2 size={15} /> WEATHERWISE 360 · INTERACTIVE COUNTRY &amp; CITY MAP
            </div>
            <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-4xl">
              {countryBadge(activeCountry)} {headingTitle.toUpperCase()}
            </h1>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              {selected
                ? `${selected.name} · ${selected.detail}`
                : isPakistan
                ? "Default Pakistan Country Map · Complete outline, provinces, cities & same-page global search (English & اردو)"
                : `Interactive map of ${activeCountry} · Country outline, regions & cities`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/globe"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-cyan-300/40 bg-cyan-400/15 px-3.5 py-2 text-xs font-bold text-cyan-100 transition hover:bg-cyan-400/25"
            >
              <ArrowLeft size={15} /> 3D Globe
            </Link>
            <button
              type="button"
              onClick={dynamicZoomInfo.onClick}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
            >
              <Navigation size={14} /> {dynamicZoomInfo.label}
            </button>
            <button
              type="button"
              onClick={() => setZoomCommand((z) => ({ delta: 1, nonce: z.nonce + 1 }))}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[.06] text-white hover:border-cyan-300"
              aria-label="Zoom in map"
              title="Zoom in"
            >
              <Plus size={17} />
            </button>
            <button
              type="button"
              onClick={() => setZoomCommand((z) => ({ delta: -1, nonce: z.nonce + 1 }))}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[.06] text-white hover:border-cyan-300"
              aria-label="Zoom out map"
              title="Zoom out"
            >
              <Minus size={17} />
            </button>
            <button
              type="button"
              onClick={handleResetCountry}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[.06] px-3 py-2 text-xs font-semibold text-white hover:border-cyan-300"
            >
              <RotateCcw size={14} /> Reset Country
            </button>
          </div>
        </header>

        {/* Prominent Same-Page Country & City Search Box (Urdu + English) */}
        <section
          ref={searchBoxRef}
          aria-label="Search country or city on map"
          className="relative z-30 mb-4 rounded-2xl border border-cyan-400/25 bg-[#0a182c]/95 p-3.5 shadow-xl"
        >
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/15 bg-slate-950/85 px-3">
              <Search size={16} className="shrink-0 text-cyan-300" />
              <input
                type="text"
                value={searchInput}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setDropdownOpen(true);
                  setSearchMessage("");
                }}
                placeholder="Search any country or city in English or اردو (Rawalpindi, لاہور, United States, India, Turkey, مدینہ)..."
                aria-label="Search country or city in English or Urdu"
                className="min-h-[42px] w-full min-w-0 bg-transparent text-xs text-white outline-none placeholder:text-slate-400 sm:text-sm"
              />
              {searchLoading && <LoaderCircle size={15} className="shrink-0 animate-spin text-cyan-300" />}
              {searchInput && !searchLoading && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setSuggestions([]);
                    setSearchMessage("");
                  }}
                  aria-label="Clear map search"
                  className="text-slate-400 hover:text-white"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="min-h-[42px] shrink-0 rounded-xl bg-cyan-400 px-5 text-xs font-bold text-slate-950 transition hover:bg-cyan-300"
            >
              Search Map
            </button>
          </form>

          {/* Quick one-tap examples */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-400">Quick switch:</span>
            {[
              { label: "Pakistan", q: "Pakistan" },
              { label: "Rawalpindi", q: "Rawalpindi" },
              { label: "Lahore", q: "Lahore" },
              { label: "Islamabad", q: "Islamabad" },
              { label: "Karachi", q: "Karachi" },
              { label: "Abbottabad", q: "Abbottabad" },
              { label: "Madinah", q: "Madinah" },
              { label: "Turkey", q: "Turkey" },
              { label: "India", q: "India" },
              { label: "United States", q: "United States" },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={async () => {
                  setSearchInput(chip.q);
                  const list = await resolveQueryResults(chip.q);
                  if (list[0]) applySuggestion(list[0]);
                }}
                className="rounded-lg border border-white/10 bg-white/[.04] px-2.5 py-1 font-medium text-slate-200 transition hover:border-cyan-400/50 hover:bg-cyan-500/15"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {searchMessage && (
            <p className="mt-2 text-xs text-amber-200">{searchMessage}</p>
          )}

          {/* Live Autocomplete Suggestions Dropdown */}
          {dropdownOpen && suggestions.length > 0 && (
            <div
              role="listbox"
              aria-label="Country and city search suggestions"
              className="absolute left-3.5 right-3.5 top-[58px] z-50 max-h-72 overflow-y-auto rounded-xl border border-cyan-400/35 bg-[#071426] p-1.5 shadow-2xl"
            >
              {suggestions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => applySuggestion(s)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-xs transition hover:bg-cyan-500/20"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold text-white">
                      {s.kind === "country" ? "🌍 " : "📍 "}
                      {s.name}
                      {s.kind === "city" && s.country ? `, ${s.country}` : ""}
                    </div>
                    <div className="truncate text-[11px] text-slate-400">{s.subtitle}</div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      s.kind === "country"
                        ? "bg-emerald-500/20 text-emerald-200"
                        : "bg-sky-500/20 text-sky-200"
                    }`}
                  >
                    {s.kind}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Main Interactive Map + Right Detail Sidebar */}
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
          <section className="min-w-0 overflow-hidden rounded-[24px] border border-cyan-300/20 bg-slate-950/90 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-white sm:text-sm">
                  {selected
                    ? `${selected.name}, ${selected.country || activeCountry} · Live Interactive Map`
                    : `${activeCountry} Country Map · Outlines, Provinces & Cities`}
                </div>
                <div className="text-[11px] text-slate-400">
                  Zoom/pan freely · Search any world country or city above without leaving this map
                </div>
              </div>
              {liveWeather && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-100">
                  <CloudSun size={13} /> {liveWeather.emoji} {liveWeather.tempC}°C ·{" "}
                  {liveWeather.condition}
                </span>
              )}
            </div>

            <div className="p-2">
              <CountryMap
                countryFeature={(countryFeature as GeoJsonObject | null) || null}
                provinceFeatures={provinceGeoList}
                activeRegionFeature={activeRegionFeature}
                center={activeCenter}
                places={mapPlaces}
                selectedName={selected?.name || null}
                focusTarget={focusTarget}
                zoomCommand={zoomCommand}
                resetNonce={resetNonce}
                title={activeCountry}
                onSelectPlace={(p) =>
                  focusPlace({
                    name: p.name,
                    country: activeCountry,
                    lat: p.lat,
                    lng: p.lng,
                    detail: p.detail || activeCountry,
                    kind: (p.kind as Place["kind"]) || "city",
                    zoom: p.kind === "abbottabad" || p.kind === "landmark" ? 14 : 12,
                  })
                }
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5 text-[11px] text-slate-400">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Country Outline
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Cities &amp; Markers
                </span>
                {activeLocalLandmarks.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />{" "}
                    {selectedCityContext} Landmarks
                  </span>
                )}
              </div>
              {dataLoading ? (
                <span className="text-cyan-300">Loading country &amp; province outlines…</span>
              ) : (
                <button
                  type="button"
                  onClick={handleResetCountry}
                  className="font-semibold text-cyan-200 hover:text-white"
                >
                  Reset {activeCountry} outline ↗
                </button>
              )}
            </div>
          </section>

          {/* Right Explorer Sidebar */}
          <aside className="space-y-4">
            {/* Selected Location Card */}
            <section className="rounded-2xl border border-cyan-300/20 bg-[#0c192b] p-4">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">Selected Location</h2>
                {selected && (
                  <button
                    type="button"
                    onClick={handleResetCountry}
                    aria-label="Clear selection"
                    className="text-slate-400 hover:text-white"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              {selected ? (
                <>
                  <div className="text-lg font-black text-amber-200">
                    {selected.name}
                    {selected.country &&
                    selected.country.toLowerCase() !== selected.name.toLowerCase()
                      ? `, ${selected.country}`
                      : ""}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{selected.detail}</p>
                  <p className="mt-2 text-[11px] text-slate-400">
                    Coordinates: {selected.lat.toFixed(4)}° N, {selected.lng.toFixed(4)}° E
                  </p>
                  <button
                    type="button"
                    onClick={handleResetCountry}
                    className="mt-3 min-h-[38px] w-full rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-3 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-300/20"
                  >
                    Return to Full {activeCountry} Outline
                  </button>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-slate-400">
                  Viewing full outline of <strong className="text-white">{activeCountry}</strong>.
                  Search any country or city above, or select a province or city below to smoothly zoom in.
                </p>
              )}
            </section>

            {/* Dynamic Local Landmarks Section — ONLY shown for the matching active city (never leaks Abbottabad when viewing another city!) */}
            {activeLocalLandmarks.length > 0 && selectedCityContext && (
              <section className="rounded-2xl border border-amber-300/30 bg-gradient-to-br from-amber-500/10 to-[#0c192b] p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Navigation size={17} className="text-amber-300" />
                    <h2 className="text-sm font-bold text-white">
                      {selectedCityContext} Local Landmarks
                    </h2>
                  </div>
                  <span className="text-[10px] font-bold text-amber-200">
                    {activeLocalLandmarks.length} verified
                  </span>
                </div>
                <div className="grid max-h-[260px] grid-cols-2 gap-2 overflow-y-auto pr-1">
                  {activeLocalLandmarks.map((place) => (
                    <button
                      key={place.name}
                      type="button"
                      onClick={() => focusPlace(place)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected?.name === place.name
                          ? "border-amber-300 bg-amber-400/20"
                          : "border-white/10 bg-white/[.04] hover:border-amber-300/60"
                      }`}
                    >
                      <div className="text-xs font-bold text-white">{place.name}</div>
                      <div className="mt-0.5 line-clamp-2 text-[10px] text-slate-300">
                        {place.detail}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Provinces & Regions */}
            <section className="rounded-2xl border border-white/10 bg-[#0c192b] p-4">
              <div className="mb-3 flex items-center gap-2">
                <Compass className="text-cyan-300" size={17} />
                <h2 className="text-sm font-bold text-white">
                  {activeCountry} · Provinces &amp; Regions
                </h2>
              </div>
              <div className="grid max-h-[230px] grid-cols-2 gap-2 overflow-y-auto pr-1">
                {(isPakistan
                  ? PAKISTAN_REGIONS
                  : regions.map((r) => ({
                      ...r,
                      country: activeCountry,
                      kind: "region" as const,
                      zoom: 7,
                    }))
                ).map((r) => (
                  <button
                    key={r.name}
                    type="button"
                    onClick={() => focusPlace(r)}
                    className={`rounded-xl border p-2.5 text-left text-xs transition ${
                      selected?.name === r.name
                        ? "border-cyan-300 bg-cyan-400/20"
                        : "border-white/10 bg-white/[.04] hover:border-cyan-300/60"
                    }`}
                  >
                    <span className="block font-bold text-white">{r.name}</span>
                    <span className="mt-0.5 block line-clamp-1 text-[10px] text-slate-400">
                      {r.detail}
                    </span>
                  </button>
                ))}
                {!isPakistan && regions.length === 0 && (
                  <p className="col-span-2 text-xs text-slate-400">
                    {dataLoading
                      ? "Loading regional boundaries…"
                      : "Use the search box above or pan/zoom the OpenStreetMap layer to inspect local regions."}
                  </p>
                )}
              </div>
            </section>

            {/* Major Cities */}
            {cities.length > 0 && (
              <section className="rounded-2xl border border-white/10 bg-[#0c192b] p-4">
                <div className="mb-3 flex items-center gap-2">
                  <MapPin className="text-cyan-300" size={17} />
                  <h2 className="text-sm font-bold text-white">
                    Major Cities in {activeCountry}
                  </h2>
                </div>
                <div className="grid max-h-[240px] grid-cols-2 gap-2 overflow-y-auto pr-1">
                  {cities.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => focusPlace(c)}
                      className={`rounded-xl border p-2.5 text-left text-xs transition ${
                        selected?.name === c.name
                          ? "border-sky-400 bg-sky-500/20"
                          : "border-white/10 bg-white/[.04] hover:border-cyan-300/60"
                      }`}
                    >
                      <span className="block font-bold text-white">{c.name}</span>
                      <span className="mt-0.5 block line-clamp-1 text-[10px] text-slate-400">
                        {c.detail}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </aside>
        </div>

        {/* Pakistan Natural Wonders & Dams Strip (shown ONLY when viewing Pakistan) */}
        {isPakistan && (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              {
                heading: "Karakoram & Himalayan Peaks",
                icon: Mountain,
                items: PAKISTAN_WONDERS.filter((w) => w.kind === "mountain"),
              },
              {
                heading: "Major Dams & Reservoirs",
                icon: Dam,
                items: PAKISTAN_WONDERS.filter((w) => w.kind === "dam"),
              },
              {
                heading: "Lakes & Islands",
                icon: Palmtree,
                items: PAKISTAN_WONDERS.filter((w) => w.kind === "lake" || w.kind === "island"),
              },
              {
                heading: "Valleys & Arabian Sea",
                icon: Waves,
                items: PAKISTAN_WONDERS.filter((w) => w.kind === "ocean" || w.kind === "landmark"),
              },
            ].map((group) => {
              const Icon = group.icon;
              return (
                <section
                  key={group.heading}
                  className="rounded-2xl border border-white/10 bg-[#0c192b] p-4"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <Icon size={17} className="text-cyan-300" />
                    <h3 className="text-sm font-bold text-white">{group.heading}</h3>
                  </div>
                  <div className="space-y-2">
                    {group.items.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => focusPlace(item)}
                        className="w-full rounded-xl border border-white/10 bg-white/[.04] p-2.5 text-left transition hover:border-cyan-300/60"
                      >
                        <div className="text-xs font-bold text-white">{item.name}</div>
                        <div className="mt-0.5 text-[10px] text-slate-400">{item.detail}</div>
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        <footer className="mt-8 border-t border-white/10 py-5 text-center text-xs text-slate-500">
          WEATHERWISE 360 · GLOBAL GEOGRAPHIC INTELLIGENCE · Natural Earth Boundaries &amp; OpenStreetMap
        </footer>
      </div>
    </main>
  );
}
