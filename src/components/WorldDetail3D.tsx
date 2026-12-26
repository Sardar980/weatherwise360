"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { GeoJsonObject } from "geojson";
import {
  ArrowLeft,
  CloudSun,
  Compass,
  Dam,
  Globe2,
  MapPin,
  Minus,
  Mountain,
  Navigation,
  Palmtree,
  Plus,
  RotateCcw,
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
  kind: "city" | "region" | "mountain" | "island" | "ocean" | "dam" | "lake" | "landmark" | "abbottabad";
  zoom?: number;
};

type RegionRecord = {
  name: string;
  lat: number;
  lng: number;
  detail: string;
  feature: GeoFeatureRecord;
};

const PAKISTAN_CITIES: Place[] = [
  { name: "Abbottabad", lat: 34.1463, lng: 73.2117, detail: "Khyber Pakhtunkhwa · Hazara Division headquarters (City of Pines)", kind: "abbottabad", zoom: 12 },
  { name: "Islamabad", lat: 33.6844, lng: 73.0479, detail: "Islamabad Capital Territory · Federal capital of Pakistan", kind: "city", zoom: 11 },
  { name: "Rawalpindi", lat: 33.5651, lng: 73.0169, detail: "Punjab · Twin city of Islamabad", kind: "city", zoom: 11 },
  { name: "Lahore", lat: 31.5204, lng: 74.3587, detail: "Punjab · Provincial & cultural capital", kind: "city", zoom: 11 },
  { name: "Karachi", lat: 24.8607, lng: 67.0011, detail: "Sindh · Largest city & Arabian Sea port", kind: "city", zoom: 11 },
  { name: "Peshawar", lat: 34.0151, lng: 71.5249, detail: "Khyber Pakhtunkhwa · Provincial capital", kind: "city", zoom: 11 },
  { name: "Quetta", lat: 30.1798, lng: 66.975, detail: "Balochistan · Provincial capital", kind: "city", zoom: 11 },
  { name: "Gilgit", lat: 35.9208, lng: 74.3144, detail: "Gilgit-Baltistan · Administrative capital", kind: "city", zoom: 11 },
  { name: "Skardu", lat: 35.2971, lng: 75.6333, detail: "Gilgit-Baltistan · Gateway to K2 & Baltoro", kind: "city", zoom: 11 },
  { name: "Muzaffarabad", lat: 34.37, lng: 73.4711, detail: "Azad Jammu & Kashmir · Capital city", kind: "city", zoom: 11 },
  { name: "Multan", lat: 30.1575, lng: 71.5249, detail: "Punjab · Historic city on the Chenab plains", kind: "city", zoom: 11 },
  { name: "Faisalabad", lat: 31.4504, lng: 73.135, detail: "Punjab · Major industrial center", kind: "city", zoom: 11 },
  { name: "Gwadar", lat: 25.1264, lng: 62.3225, detail: "Balochistan · Deep-sea Arabian Sea port", kind: "city", zoom: 11 },
  { name: "Hyderabad", lat: 25.396, lng: 68.3578, detail: "Sindh · Lower Indus city", kind: "city", zoom: 11 },
];

const ABBOTTABAD_LOCAL_PLACES: Place[] = [
  { name: "Abbottabad City Center", lat: 34.1463, lng: 73.2117, detail: "Abbottabad · Main Mall Road & Jinnahabad pine valley", kind: "abbottabad", zoom: 14 },
  { name: "Ilyasi Mosque", lat: 34.1695, lng: 73.241, detail: "Nawan Shehr, Abbottabad · Historic 1932 mosque built over a mountain spring", kind: "abbottabad", zoom: 15 },
  { name: "Shimla Hill (Shimla Pahari)", lat: 34.1558, lng: 73.2255, detail: "Abbottabad · Scenic pine ridge viewpoint overlooking the valley", kind: "abbottabad", zoom: 14 },
  { name: "PMA Kakul", lat: 34.1869, lng: 73.2554, detail: "Kakul, Abbottabad · Pakistan Military Academy in eastern hills", kind: "abbottabad", zoom: 14 },
  { name: "Harnoi Lake & Valley", lat: 34.1578, lng: 73.3204, detail: "Abbottabad–Nathiagali Road · Mountain stream & picnic valley", kind: "abbottabad", zoom: 14 },
  { name: "Thandiani Hill Station", lat: 34.2314, lng: 73.3522, detail: "Abbottabad District · 2,750 m high-altitude forested ridge", kind: "abbottabad", zoom: 13 },
  { name: "Nathia Gali (Galyat)", lat: 34.0729, lng: 73.3812, detail: "Abbottabad District · 2,410 m alpine hill station & Mukshpuri trail", kind: "abbottabad", zoom: 13 },
  { name: "Ayubia National Park", lat: 34.0285, lng: 73.4017, detail: "Galyat, Abbottabad · Protected cedar & pine forest & Pipeline Track", kind: "abbottabad", zoom: 13 },
  { name: "Havelian", lat: 34.0531, lng: 73.1599, detail: "Abbottabad District · Southern gateway & historic railway terminus", kind: "abbottabad", zoom: 13 },
  { name: "Sajikot Waterfall", lat: 34.0005, lng: 73.2719, detail: "Havelian Tehsil, Abbottabad · Scenic cascading mountain waterfall", kind: "abbottabad", zoom: 14 },
  { name: "Lady Garden Public Park", lat: 34.1492, lng: 73.2166, detail: "Central Abbottabad · Historic public park & walking grounds", kind: "abbottabad", zoom: 15 },
  { name: "Ayub Medical Complex", lat: 34.2054, lng: 73.2435, detail: "Mansehra Road, Abbottabad · Regional teaching medical center", kind: "abbottabad", zoom: 15 },
];

const PAKISTAN_REGIONS: Place[] = [
  { name: "Khyber Pakhtunkhwa", lat: 34.3, lng: 72.1, detail: "Province · Peshawar, Abbottabad & Swat", kind: "region", zoom: 7 },
  { name: "Punjab", lat: 31.1, lng: 72.8, detail: "Province · Lahore, Rawalpindi & Multan", kind: "region", zoom: 7 },
  { name: "Sindh", lat: 26.1, lng: 68.4, detail: "Province · Karachi & Hyderabad", kind: "region", zoom: 7 },
  { name: "Balochistan", lat: 28.5, lng: 65.5, detail: "Province · Quetta & Gwadar", kind: "region", zoom: 6 },
  { name: "Gilgit-Baltistan", lat: 35.8, lng: 74.9, detail: "Northern Mountain Region · Gilgit, Skardu, Hunza & K2", kind: "region", zoom: 7 },
  { name: "Azad Jammu & Kashmir", lat: 33.9, lng: 73.8, detail: "Mountain Region · Muzaffarabad & Mirpur", kind: "region", zoom: 8 },
  { name: "Islamabad Capital Territory", lat: 33.69, lng: 73.05, detail: "Federal Capital Territory", kind: "region", zoom: 10 },
];

const PAKISTAN_WONDERS: Place[] = [
  { name: "K2 (Mount Godwin-Austen)", lat: 35.8808, lng: 76.5158, detail: "Karakoram · 8,611 m · World's 2nd-highest peak", kind: "mountain", zoom: 10 },
  { name: "Nanga Parbat", lat: 35.2375, lng: 74.5891, detail: "Himalayas · 8,126 m · Diamer, Gilgit-Baltistan", kind: "mountain", zoom: 10 },
  { name: "Broad Peak", lat: 35.8117, lng: 76.565, detail: "Karakoram · 8,051 m · Concordia", kind: "mountain", zoom: 10 },
  { name: "Rakaposhi", lat: 36.1433, lng: 74.4892, detail: "Karakoram · 7,788 m · Nagar & Hunza", kind: "mountain", zoom: 10 },
  { name: "Tirich Mir", lat: 36.2547, lng: 71.8439, detail: "Hindu Kush · 7,708 m · Chitral, KP", kind: "mountain", zoom: 10 },
  { name: "Tarbela Dam", lat: 34.0889, lng: 72.6978, detail: "Operational · Indus River · 4,888 MW", kind: "dam", zoom: 11 },
  { name: "Mangla Dam", lat: 33.1422, lng: 73.645, detail: "Operational · Jhelum River · Mirpur", kind: "dam", zoom: 11 },
  { name: "Diamer-Bhasha Dam", lat: 35.5194, lng: 73.7389, detail: "Under Construction · Upper Indus · 4,500 MW planned", kind: "dam", zoom: 11 },
  { name: "Attabad Lake", lat: 36.3292, lng: 74.8644, detail: "Gojal Hunza · Glacial turquoise lake", kind: "lake", zoom: 12 },
  { name: "Astola Island", lat: 25.1225, lng: 63.8481, detail: "Arabian Sea · Pakistan's largest offshore island", kind: "island", zoom: 12 },
  { name: "Arabian Sea Coast", lat: 24.4, lng: 66.2, detail: "Northern Indian Ocean · Makran & Sindh coast", kind: "ocean", zoom: 7 },
  { name: "Hunza Valley", lat: 36.32, lng: 74.65, detail: "Gilgit-Baltistan · Karakoram Highway valley", kind: "landmark", zoom: 11 },
];

const COUNTRY_CITIES: Record<string, Place[]> = {
  Brazil: [
    { name: "Brasilia", lat: -15.7939, lng: -47.8828, detail: "Federal capital", kind: "city", zoom: 11 },
    { name: "Sao Paulo", lat: -23.5505, lng: -46.6333, detail: "Major metropolitan city", kind: "city", zoom: 11 },
    { name: "Rio de Janeiro", lat: -22.9068, lng: -43.1729, detail: "Atlantic coastal city", kind: "city", zoom: 11 },
    { name: "Manaus", lat: -3.119, lng: -60.0217, detail: "Amazonas basin", kind: "city", zoom: 11 },
  ],
  India: [
    { name: "New Delhi", lat: 28.6139, lng: 77.209, detail: "National capital", kind: "city", zoom: 11 },
    { name: "Mumbai", lat: 19.076, lng: 72.8777, detail: "Maharashtra · Arabian Sea coast", kind: "city", zoom: 11 },
    { name: "Kolkata", lat: 22.5726, lng: 88.3639, detail: "West Bengal", kind: "city", zoom: 11 },
    { name: "Bengaluru", lat: 12.9716, lng: 77.5946, detail: "Karnataka", kind: "city", zoom: 11 },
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

export default function WorldDetail3D({ type, name, lat, lng, detail }: Props) {
  const [countries, setCountries] = useState<GeoFeatureRecord[]>([]);
  const [adminRegions, setAdminRegions] = useState<GeoFeatureRecord[]>([]);
  const [selected, setSelected] = useState<Place | null>(null);
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);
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

  const isCountry = type === "country";
  const isPakistan = name.toLowerCase() === "pakistan";

  const countryFeature = useMemo(
    () =>
      countries.find((f) => {
        const n = String(f.properties?.ADMIN || f.properties?.NAME || f.properties?.name || "");
        return n.toLowerCase() === name.toLowerCase();
      }) || null,
    [countries, name]
  );

  const regions = useMemo<RegionRecord[]>(() => {
    const matches = adminRegions.filter((f) => {
      const p = f.properties || {};
      const admin = String(p.admin || p.ADMIN || p.admin_name || p.adm0_name || p.sovereignt || "");
      return admin.toLowerCase() === name.toLowerCase();
    });
    return matches.map((f) => {
      const [rLat, rLng] = featureCenter(f);
      const p = f.properties || {};
      return {
        name: String(p.name_en || p.name || p.NAME || p.name_alt || "Region"),
        lat: rLat,
        lng: rLng,
        detail: `${name} · Province / administrative region`,
        feature: f,
      };
    });
  }, [adminRegions, name]);

  const cities = useMemo(
    () => COUNTRY_CITIES[name] || (isPakistan ? PAKISTAN_CITIES : []),
    [name, isPakistan]
  );
  const wonders = isPakistan ? PAKISTAN_WONDERS : [];
  const abbottabadPlaces = isPakistan ? ABBOTTABAD_LOCAL_PLACES : [];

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

  // Fetch live Open-Meteo weather for active focus coordinates
  const activeLat = selected?.lat ?? lat;
  const activeLng = selected?.lng ?? lng;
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

  const focusPlace = useCallback((p: Place) => {
    setSelected(p);
    setFocusTarget({
      lat: p.lat,
      lng: p.lng,
      zoom: p.zoom || (p.kind === "region" ? 7 : p.kind === "abbottabad" ? 13 : 11),
      nonce: Date.now(),
    });
  }, []);

  const zoomToAbbottabad = useCallback(() => {
    focusPlace({
      name: "Abbottabad",
      lat: 34.1463,
      lng: 73.2117,
      detail: "Khyber Pakhtunkhwa · Hazara Division · Explore Ilyasi Mosque, Shimla Hill, Thandiani, Nathia Gali & Havelian",
      kind: "abbottabad",
      zoom: 12,
    });
  }, [focusPlace]);

  const handleReset = () => {
    setSelected(null);
    setFocusTarget(null);
    setResetNonce((n) => n + 1);
  };

  // Combine map markers cleanly: when focused on Abbottabad, highlight all Abbottabad local landmarks too
  const mapPlaces = useMemo<CountryMapPlace[]>(() => {
    if (!isPakistan) return cities;
    const merged: Place[] = [...PAKISTAN_CITIES, ...ABBOTTABAD_LOCAL_PLACES, ...PAKISTAN_WONDERS];
    const seen = new Set<string>();
    return merged.filter((p) => {
      if (seen.has(p.name)) return false;
      seen.add(p.name);
      return true;
    });
  }, [isPakistan, cities]);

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

  const badge = isPakistan ? "🇵🇰" : name === "Brazil" ? "🇧🇷" : name === "India" ? "🇮🇳" : "🌍";

  return (
    <main className="relative z-10 min-h-screen w-full overflow-x-clip bg-[#040a14]/96 px-3 py-4 text-white sm:px-5">
      <div className="mx-auto w-full max-w-[1460px]">
        {/* Top Header Bar */}
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-cyan-300">
              <Globe2 size={15} /> WEATHERWISE 360 · {isCountry ? "DEDICATED COUNTRY MAP" : "GEOGRAPHIC MAP"}
            </div>
            <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-4xl">
              {badge} {name.toUpperCase()}
            </h1>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              {selected
                ? `${selected.name} · ${selected.detail}`
                : isPakistan
                ? "Complete geographic outline of Pakistan · Provinces, major cities, Abbottabad landmarks, mountains & dams"
                : detail || "Interactive country boundary map & regional explorer"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/globe"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-cyan-300/40 bg-cyan-400/15 px-3.5 py-2 text-xs font-bold text-cyan-100 transition hover:bg-cyan-400/25"
            >
              <ArrowLeft size={15} /> 3D Globe
            </Link>
            {isPakistan && (
              <button
                type="button"
                onClick={zoomToAbbottabad}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
              >
                <Navigation size={14} /> Zoom to Abbottabad
              </button>
            )}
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
              onClick={handleReset}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[.06] px-3 py-2 text-xs font-semibold text-white hover:border-cyan-300"
            >
              <RotateCcw size={14} /> Reset Country
            </button>
          </div>
        </header>

        {/* Main Interactive Map + Right Detail Sidebar */}
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
          <section className="min-w-0 overflow-hidden rounded-[24px] border border-cyan-300/20 bg-slate-950/90 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-white sm:text-sm">
                  {isPakistan
                    ? "Complete Pakistan Map · Provinces, Cities & Abbottabad Landmarks"
                    : "Full Country Map · Zoom & Explore"}
                </div>
                <div className="text-[11px] text-slate-400">
                  Pinch/scroll or use +/- to zoom · Tap any marker, province, or Abbottabad landmark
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
                center={[lat || (isPakistan ? 30.3753 : 0), lng || (isPakistan ? 69.3451 : 0)]}
                places={mapPlaces}
                selectedName={selected?.name || null}
                focusTarget={focusTarget}
                zoomCommand={zoomCommand}
                resetNonce={resetNonce}
                title={name}
                onSelectPlace={(p) =>
                  focusPlace({
                    name: p.name,
                    lat: p.lat,
                    lng: p.lng,
                    detail: p.detail || name,
                    kind: (p.kind as Place["kind"]) || "city",
                    zoom: p.kind === "abbottabad" ? 14 : 11,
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
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Major Cities
                </span>
                {isPakistan && (
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Abbottabad &amp; Hazara
                  </span>
                )}
              </div>
              {dataLoading ? (
                <span className="text-cyan-300">Loading country &amp; province outlines…</span>
              ) : (
                <button
                  type="button"
                  onClick={handleReset}
                  className="font-semibold text-cyan-200 hover:text-white"
                >
                  Reset full view ↗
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
                    onClick={handleReset}
                    aria-label="Clear selection"
                    className="text-slate-400 hover:text-white"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              {selected ? (
                <>
                  <div className="text-lg font-black text-amber-200">{selected.name}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{selected.detail}</p>
                  <p className="mt-2 text-[11px] text-slate-400">
                    Coordinates: {selected.lat.toFixed(4)}° N, {selected.lng.toFixed(4)}° E
                  </p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="mt-3 min-h-[38px] w-full rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-3 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-300/20"
                  >
                    Return to Full {name} Outline
                  </button>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-slate-400">
                  Viewing full outline of <strong className="text-white">{name}</strong>. Tap a
                  province, major city, or Abbottabad landmark below to smoothly zoom in.
                </p>
              )}
            </section>

            {/* Abbottabad & Hazara Local Landmarks (Dedicated Smooth Zoom Section) */}
            {isPakistan && (
              <section className="rounded-2xl border border-amber-300/30 bg-gradient-to-br from-amber-500/10 to-[#0c192b] p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Navigation size={17} className="text-amber-300" />
                    <h2 className="text-sm font-bold text-white">Abbottabad &amp; Local Landmarks</h2>
                  </div>
                  <button
                    type="button"
                    onClick={zoomToAbbottabad}
                    className="rounded-lg bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-400/30"
                  >
                    Center City
                  </button>
                </div>
                <div className="grid max-h-[260px] grid-cols-2 gap-2 overflow-y-auto pr-1">
                  {abbottabadPlaces.map((place) => (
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
                <h2 className="text-sm font-bold text-white">Provinces &amp; Regions</h2>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(isPakistan ? PAKISTAN_REGIONS : regions.map((r) => ({ ...r, kind: "region" as const, zoom: 7 }))).map(
                  (r) => (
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
                  )
                )}
              </div>
            </section>

            {/* Major Cities */}
            {cities.length > 0 && (
              <section className="rounded-2xl border border-white/10 bg-[#0c192b] p-4">
                <div className="mb-3 flex items-center gap-2">
                  <MapPin className="text-cyan-300" size={17} />
                  <h2 className="text-sm font-bold text-white">Major Cities</h2>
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

        {/* Pakistan Natural Wonders & Dams Strip */}
        {isPakistan && (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              {
                heading: "Karakoram & Himalayan Peaks",
                icon: Mountain,
                items: wonders.filter((w) => w.kind === "mountain"),
              },
              {
                heading: "Major Dams & Reservoirs",
                icon: Dam,
                items: wonders.filter((w) => w.kind === "dam"),
              },
              {
                heading: "Lakes & Islands",
                icon: Palmtree,
                items: wonders.filter((w) => w.kind === "lake" || w.kind === "island"),
              },
              {
                heading: "Valleys & Arabian Sea",
                icon: Waves,
                items: wonders.filter((w) => w.kind === "ocean" || w.kind === "landmark"),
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
