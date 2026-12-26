"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Globe, { GlobeMethods } from "react-globe.gl";
import {
  ArrowUpRight,
  CloudSun,
  Compass,
  Dam,
  Droplets,
  Filter,
  Globe2,
  MapPin,
  Minus,
  Mountain,
  Palmtree,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Waves,
  X,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  DamStatus,
  GEO_CATEGORY_META,
  GeoCategory,
  GeoFeature,
  WORLD_GEOGRAPHY_FEATURES,
  WORLD_GEO_PATHS,
} from "@/lib/geography";
import { describeWeatherCode } from "@/lib/weather";

type CountryGeoFeature = {
  type?: string;
  properties?: {
    ADMIN?: string;
    NAME?: string;
    name?: string;
    CONTINENT?: string;
    SUBREGION?: string;
    POP_EST?: number;
  };
  geometry?: {
    type?: string;
    coordinates?: unknown[];
  };
};

type LiveSpotWeather = {
  tempC: number;
  windKmh: number;
  humidity: number;
  condition: string;
  emoji: string;
};

type FilterTab = "all" | "pakistan" | GeoCategory;

function getCountryName(f: CountryGeoFeature): string {
  return String(f.properties?.ADMIN || f.properties?.NAME || f.properties?.name || "Unknown");
}

function getCountryCenter(f: CountryGeoFeature): [number, number] {
  const g = f.geometry;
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

function damBadgeClass(status: DamStatus): string {
  if (status === "Operational") {
    return "border-emerald-400/40 bg-emerald-500/20 text-emerald-200";
  }
  if (status === "Under Construction") {
    return "border-amber-400/40 bg-amber-500/20 text-amber-200";
  }
  return "border-slate-400/35 bg-slate-500/20 text-slate-200";
}

export default function GlobeWeather() {
  const router = useRouter();
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [countries, setCountries] = useState<CountryGeoFeature[]>([]);
  const [bordersLoading, setBordersLoading] = useState(true);
  const [size, setSize] = useState({ width: 720, height: 520 });

  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [damStatusFilter, setDamStatusFilter] = useState<"All" | DamStatus>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [countryQuery, setCountryQuery] = useState("");
  const [citySearchStatus, setCitySearchStatus] = useState("");
  const [showPaths, setShowPaths] = useState(true);

  const [selectedFeature, setSelectedFeature] = useState<GeoFeature | null>(
    WORLD_GEOGRAPHY_FEATURES[0]
  );
  const [selectedCountry, setSelectedCountry] = useState<{
    name: string;
    continent: string;
    lat: number;
    lng: number;
  } | null>(null);
  const [spotWeather, setSpotWeather] = useState<LiveSpotWeather | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Load Natural Earth country GeoJSON & observe container width cleanly
  useEffect(() => {
    let alive = true;
    fetch(
      "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson"
    )
      .then((res) => {
        if (!res.ok) throw new Error("Country borders unavailable");
        return res.json();
      })
      .then((json) => {
        if (alive && Array.isArray(json?.features)) {
          setCountries(json.features as CountryGeoFeature[]);
        }
      })
      .catch(() => {
        // Fallback: globe & features continue working cleanly even if GeoJSON fetch fails
      })
      .finally(() => {
        if (alive) setBordersLoading(false);
      });

    const updateSize = () => {
      const containerW = containerRef.current?.clientWidth || window.innerWidth - 32;
      const clampedW = Math.max(280, Math.min(containerW, 920));
      const height = window.innerWidth < 640 ? 340 : window.innerWidth < 1024 ? 440 : 540;
      setSize({ width: clampedW, height });
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => {
      alive = false;
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  // Fetch live Open-Meteo weather for the currently selected feature or country
  const activeLat = selectedCountry ? selectedCountry.lat : selectedFeature?.lat ?? null;
  const activeLng = selectedCountry ? selectedCountry.lng : selectedFeature?.lng ?? null;

  useEffect(() => {
    if (activeLat === null || activeLng === null) return;
    let alive = true;
    const raf = window.requestAnimationFrame(() => {
      setWeatherLoading(true);
      setSpotWeather(null);
    });
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${activeLat}&longitude=${activeLng}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,is_day&timezone=auto`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!alive || !json?.current) return;
        const meta = describeWeatherCode(
          Number(json.current.weather_code ?? 0),
          Number(json.current.is_day ?? 1)
        );
        setSpotWeather({
          tempC: Math.round(Number(json.current.temperature_2m ?? 0)),
          windKmh: Math.round(Number(json.current.wind_speed_10m ?? 0)),
          humidity: Math.round(Number(json.current.relative_humidity_2m ?? 0)),
          condition: meta.label,
          emoji: meta.emoji,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setWeatherLoading(false);
      });
    return () => {
      alive = false;
      window.cancelAnimationFrame(raf);
    };
  }, [activeLat, activeLng]);

  const flyTo = useCallback((lat: number, lng: number, altitude = 1.05) => {
    globeRef.current?.pointOfView({ lat, lng, altitude }, 1050);
  }, []);

  const selectGeoFeature = useCallback(
    (feature: GeoFeature) => {
      setSelectedCountry(null);
      setSelectedFeature(feature);
      const altitude =
        feature.category === "ocean" ? 1.85 : feature.category === "river" ? 1.25 : 0.72;
      flyTo(feature.lat, feature.lng, altitude);
    },
    [flyTo]
  );

  const selectCountryPolygon = useCallback(
    (feature: CountryGeoFeature) => {
      const [lat, lng] = getCountryCenter(feature);
      const name = getCountryName(feature);
      router.push(
        `/globe/explore?type=country&name=${encodeURIComponent(name)}&lat=${lat.toFixed(
          4
        )}&lng=${lng.toFixed(4)}`
      );
    },
    [router]
  );

  const filteredFeatures = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORLD_GEOGRAPHY_FEATURES.filter((item) => {
      if (activeTab === "pakistan" && !item.highlightPakistan) return false;
      if (activeTab !== "all" && activeTab !== "pakistan" && item.category !== activeTab) {
        return false;
      }
      if (
        activeTab === "dam" &&
        item.category === "dam" &&
        damStatusFilter !== "All" &&
        item.damStatus !== damStatusFilter
      ) {
        return false;
      }
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.country.toLowerCase().includes(q) ||
          item.region.toLowerCase().includes(q) ||
          (item.mountainRange || "").toLowerCase().includes(q) ||
          (item.riverName || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeTab, damStatusFilter, searchQuery]);

  const countryDirectory = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    return countries
      .map((f) => ({ name: getCountryName(f), feature: f }))
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 36);
  }, [countries, countryQuery]);

  const selectedCountryFeatures = useMemo(() => {
    if (!selectedCountry) return [];
    const target = selectedCountry.name.toLowerCase();
    return WORLD_GEOGRAPHY_FEATURES.filter((item) =>
      item.country.toLowerCase().includes(target)
    );
  }, [selectedCountry]);

  const handleGlobalSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    // 1. Check curated geographic features first
    const geoMatch = WORLD_GEOGRAPHY_FEATURES.find(
      (item) =>
        item.name.toLowerCase().includes(q.toLowerCase()) ||
        (item.mountainRange || "").toLowerCase().includes(q.toLowerCase())
    );
    if (geoMatch) {
      setCitySearchStatus(`Focused on ${geoMatch.name} (${geoMatch.country}).`);
      selectGeoFeature(geoMatch);
      return;
    }

    // 2. Check loaded country polygons
    const countryMatch = countries.find(
      (c) => getCountryName(c).toLowerCase() === q.toLowerCase()
    );
    if (countryMatch) {
      setCitySearchStatus(`Focused on country: ${getCountryName(countryMatch)}.`);
      selectCountryPolygon(countryMatch);
      return;
    }

    // 3. Fallback to Open-Meteo global city geocoding
    setCitySearchStatus("Searching global coordinates...");
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          q
        )}&count=1&language=en&format=json`
      );
      const json = await res.json();
      const first = json?.results?.[0];
      if (!first) {
        setCitySearchStatus(`No geographic feature or city matched "${q}".`);
        return;
      }
      setCitySearchStatus(`Opening focused 3D view for ${first.name}, ${first.country || ""}...`);
      router.push(
        `/globe/explore?type=city&name=${encodeURIComponent(first.name)}&lat=${
          first.latitude
        }&lng=${first.longitude}&detail=${encodeURIComponent(first.country || "")}`
      );
    } catch {
      setCitySearchStatus("Search service temporarily unavailable.");
    }
  };

  const adjustZoom = (factor: number) => {
    const pov = globeRef.current?.pointOfView();
    if (!pov) return;
    const nextAlt = Math.max(0.28, Math.min(3.2, pov.altitude * factor));
    globeRef.current?.pointOfView({ ...pov, altitude: nextAlt }, 350);
  };

  const TABS: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: "all", label: "All Wonders", count: WORLD_GEOGRAPHY_FEATURES.length },
    {
      id: "pakistan",
      label: "Northern Pakistan",
      count: WORLD_GEOGRAPHY_FEATURES.filter((x) => x.highlightPakistan).length,
    },
    {
      id: "mountain",
      label: "Mountains",
      count: WORLD_GEOGRAPHY_FEATURES.filter((x) => x.category === "mountain").length,
    },
    {
      id: "island",
      label: "Islands",
      count: WORLD_GEOGRAPHY_FEATURES.filter((x) => x.category === "island").length,
    },
    {
      id: "ocean",
      label: "Oceans & Seas",
      count: WORLD_GEOGRAPHY_FEATURES.filter((x) => x.category === "ocean").length,
    },
    {
      id: "lake",
      label: "Lakes",
      count: WORLD_GEOGRAPHY_FEATURES.filter((x) => x.category === "lake").length,
    },
    {
      id: "dam",
      label: "Dams & Reservoirs",
      count: WORLD_GEOGRAPHY_FEATURES.filter((x) => x.category === "dam").length,
    },
    {
      id: "river",
      label: "Rivers",
      count: WORLD_GEOGRAPHY_FEATURES.filter((x) => x.category === "river").length,
    },
    {
      id: "waterfall",
      label: "Waterfalls",
      count: WORLD_GEOGRAPHY_FEATURES.filter((x) => x.category === "waterfall").length,
    },
  ];

  return (
    <AppShell
      title="3D World Geography & Earth Explorer"
      subtitle="Interactive satellite & elevation 3D Earth exploring mountains, Northern Pakistan peaks, islands, oceans, lakes, dams, reservoirs, rivers, and waterfalls."
    >
      <div className="space-y-6">
        {/* Search & Quick Camera Presets */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={handleGlobalSearch} className="flex w-full max-w-xl gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/15 bg-slate-950/75 px-3">
              <Search size={16} className="shrink-0 text-sky-300" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search K2, Tarbela Dam, Lake Baikal, Hunza, country, or city..."
                aria-label="Search geographic features or cities"
                className="min-h-[42px] w-full min-w-0 bg-transparent text-xs text-white outline-none placeholder:text-slate-400 sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setCitySearchStatus("");
                  }}
                  aria-label="Clear search"
                  className="text-slate-400 hover:text-white"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="min-h-[42px] shrink-0 rounded-xl bg-sky-400 px-4 text-xs font-bold text-slate-950 transition hover:bg-sky-300"
            >
              Fly To
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                router.push("/globe/explore?type=country&name=Pakistan&lat=30.3753&lng=69.3451")
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <MapPin size={14} /> Pakistan Country Map
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("pakistan");
                const k2 = WORLD_GEOGRAPHY_FEATURES[0];
                selectGeoFeature(k2);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-100 hover:bg-emerald-500/25"
            >
              <Mountain size={14} /> Focus Northern Pakistan
            </button>
            <button
              type="button"
              onClick={() => setShowPaths((v) => !v)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                showPaths
                  ? "border-amber-300/40 bg-amber-400/15 text-amber-100"
                  : "border-white/12 bg-white/[.04] text-slate-300"
              }`}
            >
              <Filter size={13} /> Ranges &amp; Rivers {showPaths ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        {citySearchStatus && (
          <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 px-3.5 py-2 text-xs text-sky-100">
            {citySearchStatus}
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === t.id
                  ? "border-sky-400/55 bg-sky-500/20 text-white"
                  : "border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/[.08]"
              }`}
            >
              {t.label}
              <span className="rounded-full bg-black/30 px-1.5 py-0.5 text-[10px] text-slate-300">
                {t.count}
              </span>
            </button>
          ))}
        </div>

        {/* Main 3D Globe + Interactive Detail Sidebar */}
        <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
          {/* 3D Satellite & Elevation Globe Canvas */}
          <section className="ww-premium-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <Globe2 size={15} /> Interactive 3D Satellite Terrain
                </div>
                <div className="text-[11px] text-slate-400">
                  {filteredFeatures.length} geographic pins ·{" "}
                  {bordersLoading ? "Loading country borders..." : `${countries.length} countries`}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustZoom(0.75)}
                  aria-label="Zoom in"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[.06] text-white hover:bg-white/15"
                >
                  <Plus size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => adjustZoom(1.3)}
                  aria-label="Zoom out"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[.06] text-white hover:bg-white/15"
                >
                  <Minus size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => flyTo(26, 62, 2.2)}
                  aria-label="Reset globe view"
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/15 bg-white/[.06] px-2.5 text-xs font-semibold text-white hover:bg-white/15"
                >
                  <RotateCcw size={13} /> Reset
                </button>
              </div>
            </div>

            <div
              ref={containerRef}
              className="flex w-full justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,_#122b4b_0%,_#071226_60%,_#040914_100%)]"
            >
              <Globe
                ref={globeRef}
                width={size.width}
                height={size.height}
                backgroundColor="rgba(0,0,0,0)"
                globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
                bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
                backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"
                showAtmosphere
                atmosphereColor="#38bdf8"
                atmosphereAltitude={0.18}
                polygonsData={countries}
                polygonCapColor={(d: object) => {
                  const name = getCountryName(d as CountryGeoFeature);
                  if (selectedCountry && name === selectedCountry.name) {
                    return "rgba(56, 189, 248, 0.34)";
                  }
                  if (name === "Pakistan") return "rgba(16, 185, 129, 0.16)";
                  return "rgba(34, 211, 238, 0.06)";
                }}
                polygonSideColor={() => "rgba(56, 189, 248, 0.08)"}
                polygonStrokeColor={() => "rgba(125, 211, 252, 0.42)"}
                polygonAltitude={(d: object) =>
                  selectedCountry && getCountryName(d as CountryGeoFeature) === selectedCountry.name
                    ? 0.018
                    : 0.005
                }
                polygonLabel={(d: object) =>
                  `<div style="padding:6px 10px;border-radius:10px;background:#071426;color:#fff;border:1px solid #38bdf8;font-size:12px;font-weight:700">${getCountryName(
                    d as CountryGeoFeature
                  )}</div>`
                }
                onPolygonClick={(d: object) => selectCountryPolygon(d as CountryGeoFeature)}
                pointsData={filteredFeatures}
                pointLat="lat"
                pointLng="lng"
                pointColor={(p: object) => {
                  const feat = p as GeoFeature;
                  return GEO_CATEGORY_META[feat.category].color;
                }}
                pointAltitude={(p: object) => {
                  const feat = p as GeoFeature;
                  if (selectedFeature?.id === feat.id) return 0.09;
                  return feat.category === "mountain" ? 0.045 : 0.025;
                }}
                pointRadius={(p: object) => {
                  const feat = p as GeoFeature;
                  return selectedFeature?.id === feat.id ? 0.62 : 0.38;
                }}
                pointLabel={(p: object) => {
                  const feat = p as GeoFeature;
                  return `<div style="padding:7px 11px;border-radius:10px;background:#071426;color:#fff;border:1px solid ${
                    GEO_CATEGORY_META[feat.category].color
                  };font-size:12px"><strong>${feat.name}</strong><br/><span style="color:#94a3b8">${
                    feat.country
                  } · ${GEO_CATEGORY_META[feat.category].short}</span></div>`;
                }}
                onPointClick={(p: object) => selectGeoFeature(p as GeoFeature)}
                labelsData={filteredFeatures.slice(0, 24)}
                labelLat="lat"
                labelLng="lng"
                labelText="name"
                labelSize={0.48}
                labelDotRadius={0.14}
                labelColor={() => "rgba(241,245,249,0.92)"}
                labelAltitude={0.02}
                onLabelClick={(d: object) => selectGeoFeature(d as GeoFeature)}
                pathsData={showPaths ? WORLD_GEO_PATHS : []}
                pathPoints="coords"
                pathPointLat={(pt) => (pt as [number, number])[0]}
                pathPointLng={(pt) => (pt as [number, number])[1]}
                pathColor={(p: object) => (p as { color: string }).color}
                pathStroke={2.2}
                pathPointAlt={0.015}
                enablePointerInteraction
                animateIn
              />
            </div>

            {/* Color Legend */}
            <div className="flex flex-wrap items-center gap-3 border-t border-white/10 px-4 py-2.5 text-[11px] text-slate-300">
              {(Object.keys(GEO_CATEGORY_META) as GeoCategory[]).map((cat) => (
                <span key={cat} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: GEO_CATEGORY_META[cat].color }}
                  />
                  {GEO_CATEGORY_META[cat].short}
                </span>
              ))}
            </div>
          </section>

          {/* Interactive Geographic Detail / Country Profile Panel */}
          <aside className="ww-premium-card flex flex-col overflow-hidden">
            {selectedCountry ? (
              <div className="flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-200">
                      Country Profile · {selectedCountry.continent}
                    </span>
                    <h2 className="mt-2 text-2xl font-black text-white">
                      {selectedCountry.name}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Centroid: {selectedCountry.lat.toFixed(2)}°, {selectedCountry.lng.toFixed(2)}°
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        `/globe/explore?type=country&name=${encodeURIComponent(
                          selectedCountry.name
                        )}&lat=${selectedCountry.lat}&lng=${selectedCountry.lng}`
                      )
                    }
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-300"
                  >
                    3D Country <ArrowUpRight size={14} />
                  </button>
                </div>

                {/* Live weather at centroid */}
                <div className="mt-4 rounded-2xl border border-white/10 bg-white/[.04] p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-sky-300">
                      <CloudSun size={14} className="mr-1 inline" /> Live Conditions
                    </span>
                    {weatherLoading ? (
                      <span className="text-slate-400">Loading...</span>
                    ) : spotWeather ? (
                      <span className="font-bold text-white">
                        {spotWeather.emoji} {spotWeather.tempC}°C · {spotWeather.condition}
                      </span>
                    ) : (
                      <span className="text-slate-400">Unavailable</span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Verified Geographic Features ({selectedCountryFeatures.length})
                  </h3>
                  {selectedCountryFeatures.length > 0 ? (
                    <div className="mt-2.5 max-h-[340px] space-y-2 overflow-y-auto pr-1">
                      {selectedCountryFeatures.map((feat) => (
                        <button
                          key={feat.id}
                          type="button"
                          onClick={() => selectGeoFeature(feat)}
                          className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[.04] p-2.5 text-left transition hover:border-sky-400/40 hover:bg-white/[.08]"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-white">{feat.name}</div>
                            <div className="truncate text-[11px] text-slate-400">
                              {GEO_CATEGORY_META[feat.category].short} · {feat.region}
                            </div>
                          </div>
                          <ArrowUpRight size={14} className="shrink-0 text-sky-300" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 rounded-xl border border-white/10 bg-white/[.03] p-3 text-xs text-slate-400">
                      No curated major natural wonders listed yet for {selectedCountry.name}. Click{" "}
                      <strong>3D Country</strong> above to explore its regions, borders, and live weather.
                    </p>
                  )}
                </div>
              </div>
            ) : selectedFeature ? (
              <div className="flex h-full flex-col">
                <div
                  className="relative h-48 w-full bg-cover bg-center"
                  style={{ backgroundImage: `url("${selectedFeature.image}")` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                  <div className="absolute left-3.5 top-3 flex flex-wrap gap-1.5">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-slate-950"
                      style={{
                        backgroundColor: GEO_CATEGORY_META[selectedFeature.category].color,
                      }}
                    >
                      {GEO_CATEGORY_META[selectedFeature.category].label}
                    </span>
                    {selectedFeature.damStatus && (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${damBadgeClass(
                          selectedFeature.damStatus
                        )}`}
                      >
                        {selectedFeature.damStatus}
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-4 right-4">
                    <h2 className="text-xl font-black text-white">{selectedFeature.name}</h2>
                    <div className="flex items-center gap-1 text-xs text-slate-300">
                      <MapPin size={12} className="text-sky-300" />
                      {selectedFeature.country} · {selectedFeature.region}
                    </div>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between space-y-4 p-4 sm:p-5">
                  <div className="space-y-3.5">
                    <p className="text-xs leading-relaxed text-slate-300">
                      {selectedFeature.summary}
                    </p>

                    {/* Verified Structured Specs */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                        <div className="text-[10px] text-slate-400">Coordinates</div>
                        <div className="mt-0.5 font-bold text-white">
                          {selectedFeature.lat.toFixed(3)}°, {selectedFeature.lng.toFixed(3)}°
                        </div>
                      </div>

                      {selectedFeature.elevationM !== undefined && (
                        <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                          <div className="text-[10px] text-slate-400">Elevation</div>
                          <div className="mt-0.5 font-bold text-amber-200">
                            {selectedFeature.elevationM.toLocaleString()} m
                          </div>
                        </div>
                      )}

                      {selectedFeature.mountainRange && (
                        <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                          <div className="text-[10px] text-slate-400">Range</div>
                          <div className="mt-0.5 font-bold text-white">
                            {selectedFeature.mountainRange}
                          </div>
                        </div>
                      )}

                      {selectedFeature.areaKm2 !== undefined && (
                        <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                          <div className="text-[10px] text-slate-400">Surface Area</div>
                          <div className="mt-0.5 font-bold text-cyan-200">
                            {selectedFeature.areaKm2.toLocaleString()} km²
                          </div>
                        </div>
                      )}

                      {selectedFeature.maxDepthM !== undefined && (
                        <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                          <div className="text-[10px] text-slate-400">Max Depth</div>
                          <div className="mt-0.5 font-bold text-sky-200">
                            {selectedFeature.maxDepthM.toLocaleString()} m
                          </div>
                        </div>
                      )}

                      {selectedFeature.waterType && (
                        <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                          <div className="text-[10px] text-slate-400">Water Type</div>
                          <div className="mt-0.5 font-bold text-white">
                            {selectedFeature.waterType}
                          </div>
                        </div>
                      )}

                      {selectedFeature.riverName && (
                        <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                          <div className="text-[10px] text-slate-400">River</div>
                          <div className="mt-0.5 font-bold text-white">
                            {selectedFeature.riverName}
                          </div>
                        </div>
                      )}

                      {selectedFeature.hydropowerMw && (
                        <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                          <div className="text-[10px] text-slate-400">Hydropower</div>
                          <div className="mt-0.5 font-bold text-purple-200">
                            {selectedFeature.hydropowerMw}
                          </div>
                        </div>
                      )}

                      {selectedFeature.capacityKm3 && (
                        <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                          <div className="text-[10px] text-slate-400">Reservoir Capacity</div>
                          <div className="mt-0.5 font-bold text-white">
                            {selectedFeature.capacityKm3}
                          </div>
                        </div>
                      )}

                      {selectedFeature.completionYear && (
                        <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                          <div className="text-[10px] text-slate-400">Timeline</div>
                          <div className="mt-0.5 font-bold text-white">
                            {selectedFeature.completionYear}
                          </div>
                        </div>
                      )}

                      {selectedFeature.lengthKm !== undefined && (
                        <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                          <div className="text-[10px] text-slate-400">Length</div>
                          <div className="mt-0.5 font-bold text-sky-200">
                            {selectedFeature.lengthKm.toLocaleString()} km
                          </div>
                        </div>
                      )}

                      {selectedFeature.waterfallHeightM !== undefined && (
                        <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5">
                          <div className="text-[10px] text-slate-400">Total Drop</div>
                          <div className="mt-0.5 font-bold text-teal-200">
                            {selectedFeature.waterfallHeightM} m
                          </div>
                        </div>
                      )}
                    </div>

                    {(selectedFeature.source || selectedFeature.mouth) && (
                      <div className="rounded-xl border border-white/10 bg-white/[.03] p-2.5 text-[11px] text-slate-300">
                        {selectedFeature.source && (
                          <div>
                            <strong className="text-sky-300">Source:</strong> {selectedFeature.source}
                          </div>
                        )}
                        {selectedFeature.mouth && (
                          <div className="mt-0.5">
                            <strong className="text-sky-300">Mouth:</strong> {selectedFeature.mouth}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Real-time weather at selected landmark */}
                    <div className="rounded-xl border border-sky-400/20 bg-sky-500/10 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sky-200">
                          <Sparkles size={13} className="mr-1 inline" /> Live Site Weather
                        </span>
                        {weatherLoading ? (
                          <span className="text-slate-400">Fetching Open-Meteo...</span>
                        ) : spotWeather ? (
                          <span className="font-bold text-white">
                            {spotWeather.emoji} {spotWeather.tempC}°C · {spotWeather.condition} ·{" "}
                            {spotWeather.windKmh} km/h
                          </span>
                        ) : (
                          <span className="text-slate-400">Weather unavailable</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <span className="text-[10px] text-slate-500">
                      Photo: {selectedFeature.imageCredit}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        router.push(
                          `/globe/explore?type=${selectedFeature.category}&name=${encodeURIComponent(
                            selectedFeature.name
                          )}&lat=${selectedFeature.lat}&lng=${selectedFeature.lng}&detail=${encodeURIComponent(
                            `${selectedFeature.country} · ${selectedFeature.region}`
                          )}`
                        )
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
                    >
                      Focused 3D Terrain <ArrowUpRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </aside>
        </div>

        {/* Dedicated Dams & Reservoirs Status Filter when Dams tab is active */}
        {activeTab === "dam" && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-purple-400/25 bg-purple-500/10 p-3.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-purple-200">
              <Dam size={15} /> Filter Dam Status:
            </span>
            {(["All", "Operational", "Under Construction", "Proposed"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setDamStatusFilter(status)}
                className={`min-h-[34px] rounded-lg border px-3 py-1 font-semibold transition ${
                  damStatusFilter === status
                    ? "border-purple-300 bg-purple-400/25 text-white"
                    : "border-white/10 bg-black/20 text-slate-300 hover:bg-white/10"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        )}

        {/* Interactive Geographic Directory Cards */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl border border-sky-400/25 bg-sky-500/15 p-2 text-sky-300">
                {activeTab === "mountain" || activeTab === "pakistan" ? (
                  <Mountain size={18} />
                ) : activeTab === "island" ? (
                  <Palmtree size={18} />
                ) : activeTab === "ocean" ? (
                  <Waves size={18} />
                ) : activeTab === "dam" ? (
                  <Dam size={18} />
                ) : activeTab === "lake" || activeTab === "river" || activeTab === "waterfall" ? (
                  <Droplets size={18} />
                ) : (
                  <Globe2 size={18} />
                )}
              </div>
              <div>
                <h2 className="text-lg font-bold text-white sm:text-xl">
                  {activeTab === "all"
                    ? "World Geography & Natural Wonders Directory"
                    : activeTab === "pakistan"
                    ? "Northern Pakistan — Karakoram, Himalayas, Dams & Lakes"
                    : GEO_CATEGORY_META[activeTab].label}
                </h2>
                <p className="text-xs text-slate-400">
                  Tap any landmark to smoothly fly the 3D Earth camera and load live site weather.
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-sky-300">
              {filteredFeatures.length} verified entries
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredFeatures.map((feat) => {
              const active = selectedFeature?.id === feat.id && !selectedCountry;
              return (
                <button
                  key={feat.id}
                  type="button"
                  onClick={() => selectGeoFeature(feat)}
                  className={`group overflow-hidden rounded-2xl border text-left transition ${
                    active
                      ? "border-sky-400 ring-2 ring-sky-400/35"
                      : "border-white/10 bg-slate-950/65 hover:border-sky-400/45"
                  }`}
                >
                  <div
                    className="relative h-32 w-full bg-cover bg-center transition duration-500 group-hover:scale-105"
                    style={{ backgroundImage: `url("${feat.image}")` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/25" />
                    <span
                      className="absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-slate-950"
                      style={{ backgroundColor: GEO_CATEGORY_META[feat.category].color }}
                    >
                      {GEO_CATEGORY_META[feat.category].short}
                    </span>
                    {feat.damStatus && (
                      <span
                        className={`absolute right-2.5 top-2.5 rounded-full border px-2 py-0.5 text-[9px] font-bold ${damBadgeClass(
                          feat.damStatus
                        )}`}
                      >
                        {feat.damStatus}
                      </span>
                    )}
                    {feat.elevationM !== undefined && (
                      <span className="absolute bottom-2 right-2.5 rounded-md bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                        {feat.elevationM.toLocaleString()} m
                      </span>
                    )}
                  </div>
                  <div className="p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-white">{feat.name}</span>
                      <ArrowUpRight size={14} className="shrink-0 text-sky-300" />
                    </div>
                    <div className="mt-0.5 truncate text-[11px] font-medium text-sky-300/90">
                      {feat.country} · {feat.region}
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                      {feat.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Country Directory */}
        <section className="ww-premium-card p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass size={18} className="text-sky-300" />
              <div>
                <h2 className="text-base font-bold text-white sm:text-lg">
                  Explore Countries ({countries.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Select a country to fly the 3D globe and view its geographic profile.
                </p>
              </div>
            </div>
            <input
              value={countryQuery}
              onChange={(e) => setCountryQuery(e.target.value)}
              placeholder="Filter countries (Pakistan, Switzerland, Japan...)"
              className="min-h-[38px] w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 text-xs text-white outline-none focus:border-sky-400 sm:w-64"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {countryDirectory.map((c) => {
              const [cLat, cLng] = getCountryCenter(c.feature);
              return (
                <Link
                  key={c.name}
                  href={`/globe/explore?type=country&name=${encodeURIComponent(
                    c.name
                  )}&lat=${cLat.toFixed(4)}&lng=${cLng.toFixed(4)}`}
                  className="flex min-h-[40px] items-center truncate rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-left text-xs font-medium text-slate-200 transition hover:border-cyan-400/60 hover:bg-cyan-500/15"
                >
                  <span className="truncate">🌍 {c.name}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
