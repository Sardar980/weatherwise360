"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Globe from "react-globe.gl";
import {
  Globe2, Search, MapPin, Mountain, Waves, Palmtree,
  Compass, ArrowUpRight
} from "lucide-react";

type Feature = any;
type Place = { name: string; lat: number; lng: number; detail: string };
type City = { name: string; country: string; lat: number; lng: number };

const cities: City[] = [
  {name:"Islamabad",country:"Pakistan",lat:33.6844,lng:73.0479},
  {name:"Karachi",country:"Pakistan",lat:24.8607,lng:67.0011},
  {name:"Lahore",country:"Pakistan",lat:31.5204,lng:74.3587},
  {name:"Peshawar",country:"Pakistan",lat:34.0151,lng:71.5249},
  {name:"Quetta",country:"Pakistan",lat:30.1798,lng:66.975},
  {name:"Gilgit",country:"Pakistan",lat:35.9208,lng:74.3144},
  {name:"Skardu",country:"Pakistan",lat:35.2971,lng:75.6333},
  {name:"Muzaffarabad",country:"Pakistan",lat:34.3700,lng:73.4711},
  {name:"Rio de Janeiro",country:"Brazil",lat:-22.9068,lng:-43.1729},
  {name:"Sao Paulo",country:"Brazil",lat:-23.5505,lng:-46.6333},
  {name:"Brasilia",country:"Brazil",lat:-15.7939,lng:-47.8828},
  {name:"Manaus",country:"Brazil",lat:-3.119,lng:-60.0217},
  {name:"Salvador",country:"Brazil",lat:-12.9777,lng:-38.5016},
  {name:"New Delhi",country:"India",lat:28.6139,lng:77.209},
  {name:"Mumbai",country:"India",lat:19.076,lng:72.8777},
  {name:"Istanbul",country:"Turkey",lat:41.0082,lng:28.9784},
  {name:"London",country:"United Kingdom",lat:51.5072,lng:-0.1276},
  {name:"New York",country:"United States of America",lat:40.7128,lng:-74.006},
  {name:"Tokyo",country:"Japan",lat:35.6762,lng:139.6503},
  {name:"Cairo",country:"Egypt",lat:30.0444,lng:31.2357},
  {name:"Sydney",country:"Australia",lat:-33.8688,lng:151.2093},
];

const islands: Place[] = [
  {name:"Greenland",lat:72,lng:-40,detail:"North America · World's largest island"},
  {name:"Madagascar",lat:-19,lng:47,detail:"Africa · Indian Ocean"},
  {name:"Borneo",lat:.8,lng:114,detail:"Southeast Asia"},
  {name:"New Guinea",lat:-5,lng:141,detail:"Oceania · Pacific"},
  {name:"Sumatra",lat:-.5,lng:101,detail:"Indonesia"},
  {name:"Sri Lanka",lat:7.8,lng:80.7,detail:"South Asia"},
  {name:"Iceland",lat:65,lng:-18,detail:"Europe · North Atlantic"},
  {name:"Honshu",lat:36,lng:138,detail:"Japan"},
  {name:"Tasmania",lat:-42,lng:147,detail:"Australia"},
  {name:"Cuba",lat:21.5,lng:-78,detail:"Caribbean"},
];
const oceans: Place[] = [
  {name:"Pacific Ocean",lat:0,lng:-160,detail:"Largest and deepest ocean"},
  {name:"Atlantic Ocean",lat:0,lng:-30,detail:"Between the Americas, Europe and Africa"},
  {name:"Indian Ocean",lat:-20,lng:80,detail:"Between Africa, Asia and Australia"},
  {name:"Southern Ocean",lat:-65,lng:0,detail:"Surrounds Antarctica"},
  {name:"Arctic Ocean",lat:85,lng:0,detail:"Around the Arctic"},
];
const mountains: Place[] = [
  {name:"Mount Everest",lat:27.9881,lng:86.925,detail:"Himalayas · 8,849 m"},
  {name:"K2",lat:35.8808,lng:76.5158,detail:"Karakoram · 8,611 m"},
  {name:"Nanga Parbat",lat:35.237,lng:74.589,detail:"Pakistan · 8,126 m"},
  {name:"Himalayas",lat:28.5,lng:84,detail:"Asia"},
  {name:"Karakoram",lat:35.5,lng:76,detail:"Pakistan, India and China"},
  {name:"Hindu Kush",lat:36.5,lng:70,detail:"Afghanistan and Pakistan"},
  {name:"Alps",lat:46.5,lng:10,detail:"Europe"},
  {name:"Andes",lat:-20,lng:-68,detail:"South America"},
  {name:"Rocky Mountains",lat:45,lng:-110,detail:"North America"},
  {name:"Mount Kilimanjaro",lat:-3.0674,lng:37.3556,detail:"Tanzania · 5,895 m"},
];
const continents: Place[] = [
  {name:"Asia",lat:34,lng:90,detail:"The largest continent"},
  {name:"Africa",lat:1,lng:20,detail:"The continent of extraordinary diversity"},
  {name:"North America",lat:40,lng:-100,detail:"North America"},
  {name:"South America",lat:-15,lng:-60,detail:"Home of the Amazon"},
  {name:"Antarctica",lat:-82,lng:0,detail:"The icy southern continent"},
  {name:"Europe",lat:52,lng:15,detail:"Europe"},
  {name:"Oceania",lat:-22,lng:135,detail:"Australia and Pacific islands"},
];

export default function GlobeWeather() {
  const router = useRouter();
  const [countries,setCountries] = useState<Feature[]>([]);
  const [query,setQuery] = useState("");
  const [countryQuery,setCountryQuery] = useState("");
  const [size,setSize] = useState({width:900,height:560});
  const [loading,setLoading] = useState(true);

  const nameOf = (f:Feature) => String(f.properties?.ADMIN || f.properties?.NAME || f.properties?.name || "Unknown");
  const centerOf = (f:Feature):[number,number] => {
    const g=f.geometry;
    const polys=g?.type==="Polygon"?[g.coordinates]:g?.type==="MultiPolygon"?g.coordinates:[];
    const ring=polys.map((p:any[])=>p[0]||[]).sort((a:any[],b:any[])=>b.length-a.length)[0]||[];
    if(!ring.length)return [0,0];
    const sum=ring.reduce((a:any,p:number[])=>({lat:a.lat+p[1],lng:a.lng+p[0]}),{lat:0,lng:0});
    return [sum.lat/ring.length,sum.lng/ring.length];
  };

  useEffect(()=>{
    let alive=true;
    fetch("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson")
      .then(r=>{if(!r.ok)throw new Error();return r.json();})
      .then(d=>{if(alive)setCountries(d.features||[]);})
      .catch(()=>{})
      .finally(()=>{if(alive)setLoading(false);});
    const resize=()=>setSize({width:Math.max(300,Math.min(window.innerWidth-24,1100)),height:window.innerWidth<640?370:590});
    resize();window.addEventListener("resize",resize);
    return ()=>{alive=false;window.removeEventListener("resize",resize);};
  },[]);

  const labels=useMemo(()=>countries.map(f=>{
    const [lat,lng]=centerOf(f);return {name:nameOf(f),lat,lng,feature:f};
  }),[countries]);

  const openCountry=(f:Feature)=>{
    const [lat,lng]=centerOf(f);
    router.push(`/globe/explore?type=country&name=${encodeURIComponent(nameOf(f))}&lat=${lat}&lng=${lng}`);
  };
  const openPlace=(p:Place,type:string)=>{
    router.push(`/globe/explore?type=${type}&name=${encodeURIComponent(p.name)}&lat=${p.lat}&lng=${p.lng}&detail=${encodeURIComponent(p.detail)}`);
  };
  const searchCity=async(e:React.FormEvent)=>{
    e.preventDefault();
    if(!query.trim())return;
    try{
      const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`);
      const d=await r.json();const x=d.results?.[0];
      if(!x){alert("No matching city found.");return;}
      router.push(`/globe/explore?type=city&name=${encodeURIComponent(x.name)}&lat=${x.latitude}&lng=${x.longitude}&detail=${encodeURIComponent(x.country||"")}`);
    }catch{alert("City search failed. Please try again.");}
  };

  const filtered=labels.filter(x=>x.name.toLowerCase().includes(countryQuery.toLowerCase())).slice(0,36);

  const section=(title:string,subtitle:string,items:Place[],icon:any,type:string)=>{
    const Icon = icon;
    return (
    <section className="mt-9">
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/10 p-2 text-cyan-300"><Icon size={21}/></div>
        <div><h2 className="text-xl font-bold sm:text-2xl">{title}</h2><p className="text-xs text-slate-400">{subtitle}</p></div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {items.map(p=><button key={p.name} onClick={()=>openPlace(p,type)} className="group min-h-[104px] rounded-2xl border border-white/10 bg-gradient-to-br from-[#142b43] to-[#0a1424] p-4 text-left transition duration-300 hover:-translate-y-1 hover:border-cyan-300/70 hover:shadow-[0_12px_40px_rgba(34,211,238,.12)]">
          <span className="flex items-center justify-between gap-2 text-sm font-bold text-white">{p.name}<ArrowUpRight size={15} className="shrink-0 text-cyan-300 opacity-60 group-hover:opacity-100"/></span>
          <span className="mt-2 block text-xs leading-relaxed text-slate-400">{p.detail}</span>
        </button>)}
      </div>
    </section>
    );
  };

  return <main className="min-h-screen overflow-hidden bg-[#050b17] px-3 py-6 text-white sm:px-6 lg:px-8">
    <div className="mx-auto max-w-7xl">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[.25em] text-cyan-300"><Globe2 size={17}/> WEATHERWISE 360 · MAJESTIC EXPLORER</div>
          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">Explore Our World<span className="text-cyan-300">.</span></h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">A new perspective on Earth. Discover countries, continents, islands, oceans and legendary peaks.</p>
        </div>
        <div className="flex gap-2"><a href="/" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:border-cyan-300">Overview</a><a href="/maps" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:border-cyan-300">Weather Map</a></div>
      </header>

      <form onSubmit={searchCity} className="mb-5 flex max-w-xl gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[.06] px-3"><Search size={18} className="shrink-0 text-cyan-300"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search any city in the world..." className="w-full min-w-0 bg-transparent py-3 text-sm outline-none placeholder:text-slate-500"/></div>
        <button className="rounded-xl bg-cyan-300 px-5 py-3 text-sm font-bold text-[#06101c]">Explore</button>
      </form>

      <section className="overflow-hidden rounded-[28px] border border-cyan-300/15 bg-[radial-gradient(ellipse_at_center,_#142c49_0%,_#0a1425_55%,_#070d19_100%)] shadow-[0_20px_90px_rgba(0,0,0,.35)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-4 sm:px-6">
          <div><div className="text-sm font-bold text-white">THE LIVING PLANET</div><div className="mt-1 text-xs text-slate-400">Interactive 3D Earth · {countries.length||"Loading"} countries</div></div>
          <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-[11px] text-cyan-200">Drag to rotate · Zoom · Select a country</span>
        </div>
        <div className="flex justify-center overflow-hidden">
          <Globe width={size.width} height={size.height}
            backgroundColor="rgba(0,0,0,0)"
            globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
            bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
            backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"
            showAtmosphere atmosphereColor="#54c8ff" atmosphereAltitude={0.2}
            polygonsData={countries}
            polygonCapColor={()=>"rgba(34,211,238,0.10)"}
            polygonSideColor={()=>"rgba(34,211,238,0.12)"}
            polygonStrokeColor={()=>"rgba(125,220,255,0.8)"}
            polygonAltitude={()=>0.006}
            polygonLabel={(f:object)=>`<div style="padding:8px 12px;border-radius:10px;background:#071426;color:white;border:1px solid #22d3ee;font-weight:700">${nameOf(f)}</div>`}
            onPolygonClick={(f:object)=>openCountry(f)}
            labelsData={labels} labelLat="lat" labelLng="lng" labelText="name"
            labelSize={0.58} labelDotRadius={0.12} labelColor={()=>"rgba(255,255,255,.95)"}
            labelResolution={2} labelAltitude={0.015}
            onLabelClick={(x:object)=>{const f=countries.find(c=>nameOf(c)===(x as any).name);if(f)openCountry(f);}}
            pointsData={cities} pointLat="lat" pointLng="lng"
            pointColor={()=>"#facc15"} pointAltitude={0.025} pointRadius={0.28}
            pointLabel={(p:object)=>{const c=p as City;return `${c.name}, ${c.country}`;}}
            onPointClick={(p)=>{const city=p as City;openPlace({name:city.name,lat:city.lat,lng:city.lng,detail:city.country},"city")}}
            enablePointerInteraction animateIn/>
        </div>
        {loading&&<p className="pb-4 text-center text-xs text-cyan-200">Loading world borders...</p>}
      </section>

      <section className="mt-7 rounded-3xl border border-white/10 bg-[#0b1424] p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2"><Compass className="text-cyan-300"/><div><h2 className="text-xl font-bold">Explore Countries</h2><p className="text-xs text-slate-400">Choose any country to open its focused 3D view.</p></div></div>
        <input value={countryQuery} onChange={e=>setCountryQuery(e.target.value)} placeholder="Find a country — Pakistan, Brazil, Turkey..." className="mb-3 w-full rounded-xl border border-white/10 bg-white/[.06] px-4 py-3 text-sm outline-none focus:border-cyan-300"/>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">{filtered.map(x=><button key={x.name} onClick={()=>openCountry(x.feature)} className="rounded-xl border border-white/10 bg-white/[.04] px-3 py-3 text-left text-sm text-slate-200 transition hover:border-cyan-300 hover:bg-cyan-300/10">🌐 {x.name}</button>)}</div>
        {!filtered.length&&<p className="text-sm text-slate-400">No country found.</p>}
      </section>

      {section("World Islands","Discover remarkable islands across the planet.",islands,Palmtree,"island")}
      {section("The Five Oceans","Explore the great oceans of Earth.",oceans,Waves,"ocean")}
      {section("Mountains & Legendary Peaks","From the Himalayas to the Andes.",mountains,Mountain,"mountain")}
      {section("The Seven Continents","Explore all seven continents.",continents,Globe2,"continent")}

      <footer className="mt-10 border-t border-white/10 py-6 text-center">
        <div className="text-sm font-bold tracking-[.2em] text-cyan-200">✦ WEATHERWISE 360 ✦</div>
        <p className="mt-2 text-xs text-slate-500">GLOBAL WEATHER INTELLIGENCE · WORLD EXPLORER</p>
      </footer>
    </div>
  </main>;
}
