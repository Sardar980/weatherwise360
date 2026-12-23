"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Globe from "react-globe.gl";
import { ArrowLeft, Search, MapPin, LoaderCircle, Thermometer, Droplets, Wind, Globe2, Mountain, Waves, Palmtree, Map as MapIcon } from "lucide-react";

type City = { name: string; country: string; lat: number; lng: number };
type Feature = { properties?: Record<string, any>; geometry?: any; [key: string]: any };
type Place = { name: string; lat: number; lng: number; detail?: string };
type Weather = { temperature: number; feelsLike: number; humidity: number; wind: number; code: number };
const CountryMap = dynamic(() => import("./CountryMap"), {
  ssr: false,
  loading: () => <div className="flex h-[430px] items-center justify-center rounded-2xl bg-slate-900 text-cyan-300"><LoaderCircle className="mr-2 animate-spin"/> Loading map…</div>
});

const cities: City[] = [
  {name:"Islamabad",country:"Pakistan",lat:33.6844,lng:73.0479},
  {name:"Karachi",country:"Pakistan",lat:24.8607,lng:67.0011},
  {name:"Lahore",country:"Pakistan",lat:31.5204,lng:74.3587},
  {name:"Peshawar",country:"Pakistan",lat:34.0151,lng:71.5249},
  {name:"Quetta",country:"Pakistan",lat:30.1798,lng:66.975},
  {name:"Gilgit",country:"Pakistan",lat:35.9208,lng:74.3144},
  {name:"Muzaffarabad",country:"Pakistan",lat:34.3700,lng:73.4711},
  {name:"New Delhi",country:"India",lat:28.6139,lng:77.209},
  {name:"Mumbai",country:"India",lat:19.076,lng:72.8777},
  {name:"Kolkata",country:"India",lat:22.5726,lng:88.3639},
  {name:"Bengaluru",country:"India",lat:12.9716,lng:77.5946},
  {name:"Chennai",country:"India",lat:13.0827,lng:80.2707},
  {name:"Dubai",country:"UAE",lat:25.2048,lng:55.2708},
  {name:"Istanbul",country:"Turkey",lat:41.0082,lng:28.9784},
  {name:"London",country:"UK",lat:51.5072,lng:-0.1276},
  {name:"Paris",country:"France",lat:48.8566,lng:2.3522},
  {name:"New York",country:"USA",lat:40.7128,lng:-74.006},
  {name:"Tokyo",country:"Japan",lat:35.6762,lng:139.6503},
  {name:"Singapore",country:"Singapore",lat:1.3521,lng:103.8198},
  {name:"Sydney",country:"Australia",lat:-33.8688,lng:151.2093},
  {name:"Cairo",country:"Egypt",lat:30.0444,lng:31.2357},
  {name:"Moscow",country:"Russia",lat:55.7558,lng:37.6173},
  {name:"Toronto",country:"Canada",lat:43.6532,lng:-79.3832}
];

const islands: Place[] = [
  {name:"Greenland",lat:72,lng:-40,detail:"World's largest island"},
  {name:"Madagascar",lat:-19, lng:47,detail:"Indian Ocean"},
  {name:"Borneo",lat:0.8,lng:114,detail:"Southeast Asia"},
  {name:"New Guinea",lat:-5,lng:141,detail:"Pacific region"},
  {name:"Sumatra",lat:-0.5,lng:101,detail:"Indonesia"},
  {name:"Sri Lanka",lat:7.8,lng:80.7,detail:"Indian Ocean"},
  {name:"Iceland",lat:65,lng:-18,detail:"North Atlantic"},
  {name:"Honshu",lat:36,lng:138,detail:"Japan"},
  {name:"Tasmania",lat:-42,lng:147,detail:"Australia"},
  {name:"Cuba",lat:21.5,lng:-78,detail:"Caribbean"}
];
const oceans: Place[] = [
  {name:"Pacific Ocean",lat:0,lng:-160,detail:"Largest and deepest ocean"},
  {name:"Atlantic Ocean",lat:0,lng:-30,detail:"Between the Americas, Europe and Africa"},
  {name:"Indian Ocean",lat:-20,lng:80,detail:"Between Africa, Asia and Australia"},
  {name:"Southern Ocean",lat:-65,lng:0,detail:"Surrounds Antarctica"},
  {name:"Arctic Ocean",lat:85,lng:0,detail:"Around the Arctic"}
];
const mountains: Place[] = [
  {name:"Mount Everest",lat:27.9881,lng:86.925,detail:"Himalayas · 8,849 m"},
  {name:"K2",lat:35.8808,lng:76.5158,detail:"Karakoram · 8,611 m"},
  {name:"Nanga Parbat",lat:35.237,lng:74.589,detail:"Pakistan · 8,126 m"},
  {name:"Himalayas",lat:28.5,lng:84,detail:"Asia's great mountain range"},
  {name:"Karakoram",lat:35.5,lng:76,detail:"Pakistan, India and China"}
];
mountains[4] = {name:"Karakoram",lat:35.5,lng:76,detail:"Pakistan, India and China"};
mountains.push(
  {name:"Hindu Kush",lat:36.5,lng:70,detail:"Afghanistan and Pakistan"},
  {name:"Alps",lat:46.5,lng:10,detail:"Europe"},
  {name:"Andes",lat:-20,lng:-68,detail:"South America"},
  {name:"Rocky Mountains",lat:45,lng:-110,detail:"North America"},
  {name:"Mount Kilimanjaro",lat:-3.0674,lng:37.3556,detail:"Tanzania · 5,895 m"}
);
mountains[7] = {name:"Alps",lat:46.5,lng:10,detail:"Europe"};
mountains[8] = {name:"Andes",lat:-20,lng:-68,detail:"South America"};
mountains[9] = {name:"Rocky Mountains",lat:45,lng:-110,detail:"North America"};
mountains[9] = {name:"Rocky Mountains",lat:45,lng:-110,detail:"North America"};

type ViewState = { kind: "country" | "place"; title: string; center: [number,number]; feature?: Feature; places: Place[] };

export default function GlobeWeather() {
  const [countries, setCountries] = useState<Feature[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [selected, setSelected] = useState<City>(cities[0]);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [countryQuery, setCountryQuery] = useState("");
  const [view, setView] = useState<ViewState | null>(null);
  const [size, setSize] = useState({width:850,height:560});

  const nameOf = (f: Feature) => String(f.properties?.ADMIN || f.properties?.name || f.properties?.NAME || "Unknown");
  const centerOf = (f: Feature): [number,number] => {
    const g = f.geometry;
    const polys = g?.type === "Polygon" ? [g.coordinates] : g?.type === "MultiPolygon" ? g.coordinates : [];
    const ring = polys.map((p:any[]) => p[0] || []).sort((a:any[],b:any[]) => b.length-a.length)[0] || [];
    if (!ring.length) return [0,0];
    const sum = ring.reduce((a:{lat:number;lng:number},p:number[]) => ({lat:a.lat+p[1],lng:a.lng+p[0]}),{lat:0,lng:0});
    return [sum.lat/ring.length,sum.lng/ring.length];
  };
  const labels = useMemo(() => countries.map(f => {
    const [lat,lng] = centerOf(f);
    return {name:nameOf(f),lat,lng,feature:f};
  }),[countries]);

  useEffect(() => {
    let alive = true;
    fetch("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson")
      .then(r => {if(!r.ok) throw new Error(); return r.json();})
      .then(d => {if(alive) setCountries(d.features || []);})
      .catch(() => {if(alive) setError("Country borders could not load. Check your internet connection.");})
      .finally(() => {if(alive) setLoadingCountries(false);});
    return () => {alive=false;};
  },[]);
  useEffect(() => {
    const resize = () => setSize({width:Math.max(300,Math.min(window.innerWidth-24,1050)),height:window.innerWidth<640?360:560});
    resize(); window.addEventListener("resize",resize);
    return () => window.removeEventListener("resize",resize);
  },[]);

  const loadWeather = useCallback(async (city: City) => {
    setSelected(city); setWeatherLoading(true); setWeather(null); setError("");
    try {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`;
      const r = await fetch(u); if(!r.ok) throw new Error();
      const d = await r.json();
      setWeather({temperature:d.current.temperature_2m,feelsLike:d.current.apparent_temperature,humidity:d.current.relative_humidity_2m,wind:d.current.wind_speed_10m,code:d.current.weather_code});
    } catch {setError("Live weather could not load right now.");}
    finally {setWeatherLoading(false);}
  },[]);
  useEffect(() => {loadWeather(cities[0]);},[loadWeather]);

  const openCountry = (f: Feature) => {
    const name = nameOf(f), center = centerOf(f);
    const local = cities.filter(c => c.country.toLowerCase() === name.toLowerCase()).map(c => ({name:c.name,lat:c.lat,lng:c.lng,detail:"Major city"}));
    setView({kind:"country",title:name,center,feature:f,places:local});
    loadWeather({name,country:name,lat:center[0],lng:center[1]});
  };
  const openPlace = (p: Place, kind:"place"|"country" = "place") => {
    setView({kind,title:p.name,center:[p.lat,p.lng],places:[p]});
    loadWeather({name:p.name,country:p.detail || "World Explorer",lat:p.lat,lng:p.lng});
  };
  async function searchCity(e: React.FormEvent) {
    e.preventDefault(); if(!query.trim()) return;
    try {
      const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`);
      const d=await r.json(); const x=d.results?.[0];
      if(!x){setError("No matching city found.");return;}
      const city={name:x.name,country:x.country || "",lat:x.latitude,lng:x.longitude};
      setView(null); await loadWeather(city); setQuery("");
    } catch {setError("City search failed.");}
  }
  const filtered = labels.filter(x=>x.name.toLowerCase().includes(countryQuery.toLowerCase())).slice(0,30);
  const cards = (items:Place[], Icon:any, heading:string, description:string) => (
    <section className="mt-7">
      <div className="mb-3 flex items-center gap-2"><Icon className="text-cyan-300" size={20}/><h2 className="text-xl font-bold">{heading}</h2></div>
      <p className="mb-4 text-sm text-slate-400">{description}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {items.map(p=><button key={p.name} onClick={()=>openPlace(p)} className="min-h-[86px] rounded-2xl border border-white/10 bg-[#101d30] p-3 text-left transition hover:border-cyan-400 hover:bg-cyan-400/10">
          <span className="block text-sm font-semibold text-white">{p.name}</span><span className="mt-1 block text-xs text-slate-400">{p.detail}</span>
        </button>)}
      </div>
    </section>
  );

  return <main className="min-h-screen bg-[#070d19] px-3 py-5 text-white sm:px-6 lg:px-8">
    <div className="mx-auto max-w-7xl">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.22em] text-cyan-300"><Globe2 size={16}/> WeatherWise 360 · World Explorer</div>
          <h1 className="text-3xl font-bold sm:text-4xl">Explore Our World</h1><p className="mt-2 text-sm text-slate-400">Explore countries, islands, oceans and the world's greatest mountains.</p></div>
        <div className="flex gap-2"><a href="/" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300">Overview</a><a href="/maps" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300">Weather Map</a></div>
      </header>

      {view ? <section className="mb-6 rounded-3xl border border-cyan-400/20 bg-[#0b1424] p-3 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><button onClick={()=>setView(null)} className="mb-3 inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 px-4 py-2 text-sm text-cyan-200 hover:bg-cyan-400/10"><ArrowLeft size={16}/> Back to 3D Globe</button>
            <h2 className="text-2xl font-bold sm:text-3xl">{view.title}</h2><p className="mt-1 text-sm text-slate-400">{view.kind==="country"?"Country map and major cities":"Explore this place on the world map"}</p></div>
          <span className="rounded-xl bg-cyan-400/10 px-3 py-2 text-xs text-cyan-200">OpenStreetMap</span>
        </div>
        <CountryMap feature={view.feature} center={view.center} places={view.places} title={view.title}/>
        {view.kind==="country" && <div className="mt-5"><h3 className="mb-3 text-lg font-semibold">Major cities</h3>
          <div className="flex flex-wrap gap-2">{cities.filter(c=>c.country.toLowerCase()===view.title.toLowerCase()).map(c=><button key={c.name} onClick={()=>loadWeather(c)} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:border-cyan-400">{c.name}</button>)}
          {cities.every(c=>c.country.toLowerCase()!==view.title.toLowerCase()) && <p className="text-sm text-slate-400">Major city markers for this country are not in the curated list yet. Use the city search above to find places.</p>}</div>
        </div>}
      </section> : <>
        <form onSubmit={searchCity} className="mb-5 flex max-w-xl gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[.06] px-3"><Search size={18} className="shrink-0 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search any city in the world…" className="w-full min-w-0 bg-transparent py-3 text-sm outline-none placeholder:text-slate-500"/></div>
          <button className="rounded-xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-slate-950">Search</button>
        </form>
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#0b1424]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[.07] px-4 py-3"><span className="text-sm font-medium text-slate-300">Interactive 3D Earth · {countries.length || "—"} countries</span><span className="text-xs text-cyan-300">Drag to rotate · Scroll to zoom · Tap a country</span></div>
          <div className="relative flex justify-center overflow-hidden">
            {loadingCountries && <div className="absolute z-10 mt-4 rounded-lg bg-slate-950/80 px-3 py-2 text-xs text-cyan-200">Loading country borders and names…</div>}
            <Globe width={size.width} height={size.height} backgroundColor="rgba(0,0,0,0)" globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg" bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png" backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png" showAtmosphere atmosphereColor="#55b9ff" atmosphereAltitude={0.18}
              polygonsData={countries} polygonCapColor={()=>"rgba(34,211,238,0.10)"} polygonSideColor={()=>"rgba(20,184,166,0.08)"} polygonStrokeColor={()=>"rgba(148,220,255,0.85)"} polygonAltitude={()=>0.005}
              polygonLabel={(f:object)=>`<div style="padding:7px 10px;border-radius:8px;background:#071426;color:white;border:1px solid #22d3ee;font-weight:600">${nameOf(f as Feature)}</div>`}
              onPolygonClick={(f:object)=>openCountry(f as Feature)}
              labelsData={labels} labelLat="lat" labelLng="lng" labelText="name" labelSize={0.62} labelDotRadius={0.12} labelColor={()=>"rgba(255,255,255,0.95)"} labelResolution={2} labelAltitude={0.012} onLabelClick={(x:object)=>{const item=x as any; const f=countries.find(c=>nameOf(c)===item.name); if(f)openCountry(f);}}
              pointsData={cities} pointLat="lat" pointLng="lng" pointColor={()=>"#facc15"} pointAltitude={0.025} pointRadius={0.35} pointLabel={(p:object)=>{const c=p as City;return `${c.name}, ${c.country}`;}} onPointClick={(p:object)=>loadWeather(p as City)} enablePointerInteraction animateIn/>
          </div>
        </section>
        <section className="mt-6 rounded-3xl border border-white/10 bg-[#0b1424] p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2"><MapIcon className="text-cyan-300"/><h2 className="text-xl font-bold">Explore Countries</h2></div>
          <input value={countryQuery} onChange={e=>setCountryQuery(e.target.value)} placeholder="Find a country — Pakistan, India, Turkey…" className="mb-3 w-full rounded-xl border border-white/10 bg-white/[.06] px-3 py-3 text-sm outline-none focus:border-cyan-400"/>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">{filtered.map(item=><button key={item.name} onClick={()=>openCountry(item.feature)} className="rounded-xl border border-white/10 bg-white/[.04] px-3 py-3 text-left text-sm text-slate-200 hover:border-cyan-400 hover:bg-cyan-400/10">🌐 {item.name}</button>)}</div>
          {filtered.length===0 && <p className="text-sm text-slate-400">No country found.</p>}
        </section>
        {cards(islands,Palmtree,"Islands Explorer","Select an island to open its map and location.")}
        {cards(oceans,Waves,"Oceans Explorer","Explore the five major oceans of our planet.")}
        {cards(mountains,Mountain,"Mountains & Peaks","Explore famous mountain ranges and high peaks around the world.")}
      </>}

      <aside className="mt-6 grid gap-4 rounded-3xl border border-white/10 bg-gradient-to-b from-[#14243a] to-[#0b1424] p-5 md:grid-cols-[1fr_1fr]">
        <div><div className="mb-3 flex items-center gap-2 text-sm font-semibold text-cyan-300"><MapPin size={17}/> Selected location</div><h2 className="text-2xl font-bold">{selected.name}</h2><p className="mt-1 text-sm text-slate-400">{selected.country}</p><p className="mt-2 text-xs text-slate-500">{selected.lat.toFixed(2)}°, {selected.lng.toFixed(2)}°</p></div>
        <div>{weatherLoading?<div className="flex items-center gap-2 py-5 text-sm text-slate-400"><LoaderCircle className="animate-spin" size={18}/> Loading live weather…</div>:weather?<div className="grid grid-cols-2 gap-2"><div className="rounded-xl bg-white/5 p-3"><div className="text-3xl font-bold">{Math.round(weather.temperature)}°C</div><span className="text-xs text-slate-400">Feels like {Math.round(weather.feelsLike)}°C</span></div><div className="rounded-xl bg-white/5 p-3"><div className="flex items-center gap-2 text-sm"><Droplets size={16}/> {weather.humidity}%</div><div className="mt-2 flex items-center gap-2 text-sm"><Wind size={16}/> {weather.wind} km/h</div><div className="mt-2 flex items-center gap-2 text-sm"><Thermometer size={16}/> Code {weather.code}</div></div></div>:<p className="text-sm text-slate-400">Select a location to see its weather.</p>}</div>
        {error && <p className="text-sm text-red-300 md:col-span-2">{error}</p>}
      </aside>
      <p className="mt-5 text-center text-xs text-slate-600">Maps: OpenStreetMap · Country boundaries: Natural Earth · Weather: Open-Meteo</p>
    </div>
  </main>;
}
