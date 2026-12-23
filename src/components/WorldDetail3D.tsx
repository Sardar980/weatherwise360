"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Globe from "react-globe.gl";
import { ArrowLeft, MapPin, Mountain, Compass, Globe2, Plus, Minus, RotateCcw, Waves, Palmtree, X } from "lucide-react";

type Props = { type:string; name:string; lat:number; lng:number; detail:string };
type Feature = any;
type Place = {name:string;lat:number;lng:number;detail:string;kind:string};
type Region = {name:string;lat:number;lng:number;detail:string;feature:any};

const pakistanCities:Place[] = [
 {name:"Islamabad",lat:33.6844,lng:73.0479,detail:"Federal capital of Pakistan",kind:"city"},
 {name:"Rawalpindi",lat:33.5651,lng:73.0169,detail:"Punjab · Twin city of Islamabad",kind:"city"},
 {name:"Lahore",lat:31.5204,lng:74.3587,detail:"Punjab · Cultural capital",kind:"city"},
 {name:"Karachi",lat:24.8607,lng:67.0011,detail:"Sindh · Largest city and major port",kind:"city"},
 {name:"Peshawar",lat:34.0151,lng:71.5249,detail:"Khyber Pakhtunkhwa",kind:"city"},
 {name:"Quetta",lat:30.1798,lng:66.975,detail:"Balochistan",kind:"city"},
 {name:"Gilgit",lat:35.9208,lng:74.3144,detail:"Gilgit-Baltistan",kind:"city"},
 {name:"Skardu",lat:35.2971,lng:75.6333,detail:"Gilgit-Baltistan · Karakoram gateway",kind:"city"},
 {name:"Muzaffarabad",lat:34.3700,lng:73.4711,detail:"Azad Jammu and Kashmir",kind:"city"},
 {name:"Gwadar",lat:25.1264,lng:62.3225,detail:"Balochistan · Arabian Sea coast",kind:"city"},
 {name:"Hyderabad",lat:25.3960,lng:68.3578,detail:"Sindh",kind:"city"},
 {name:"Multan",lat:30.1575,lng:71.5249,detail:"Punjab",kind:"city"}
];

const pakistanRegions = [
 {name:"Punjab",lat:31.1,lng:72.8,detail:"Province · Lahore"},
 {name:"Sindh",lat:26.2,lng:68.0,detail:"Province · Karachi"},
 {name:"Khyber Pakhtunkhwa",lat:34.2,lng:71.5,detail:"Province · Peshawar"},
 {name:"Balochistan",lat:28.5,lng:65.5,detail:"Province · Quetta"},
 {name:"Gilgit-Baltistan",lat:35.7,lng:74.5,detail:"Mountain territory · Gilgit"},
 {name:"Azad Jammu & Kashmir",lat:34.4,lng:73.8,detail:"Self-governing territory · Muzaffarabad"}
].map(x=>({...x,kind:"region"} as Place));

const pakistanWonders:Place[] = [
 {name:"K2",lat:35.8808,lng:76.5158,detail:"Karakoram · 8,611 m · World's second-highest mountain",kind:"mountain"},
 {name:"Nanga Parbat",lat:35.237,lng:74.589,detail:"Himalayas · 8,126 m",kind:"mountain"},
 {name:"Broad Peak",lat:35.811,lng:76.565,detail:"Karakoram · 8,051 m",kind:"mountain"},
 {name:"Rakaposhi",lat:36.142,lng:74.489,detail:"Karakoram · 7,788 m",kind:"mountain"},
 {name:"Tirich Mir",lat:36.255,lng:71.837,detail:"Hindu Kush · 7,708 m",kind:"mountain"},
 {name:"Astola Island",lat:25.12,lng:63.85,detail:"Arabian Sea · Pakistan's largest offshore island",kind:"island"},
 {name:"Manora Island",lat:24.80,lng:66.97,detail:"Karachi coast · Arabian Sea",kind:"island"},
 {name:"Churna Island",lat:24.90,lng:66.62,detail:"Balochistan coast · Arabian Sea",kind:"island"},
 {name:"Arabian Sea",lat:18,lng:65,detail:"Northern Indian Ocean · South of Pakistan",kind:"ocean"},
 {name:"Deosai National Park",lat:35.0,lng:75.4,detail:"Gilgit-Baltistan · High-altitude plateau",kind:"landmark"},
 {name:"Hunza Valley",lat:36.32,lng:74.65,detail:"Gilgit-Baltistan · Karakoram",kind:"landmark"},
 {name:"Fairy Meadows",lat:35.38,lng:74.59,detail:"Gilgit-Baltistan · View of Nanga Parbat",kind:"landmark"}
];

const countryCities:Record<string,Place[]> = {
 Brazil:[
  {name:"Brasilia",lat:-15.7939,lng:-47.8828,detail:"Federal capital",kind:"city"},
  {name:"Sao Paulo",lat:-23.5505,lng:-46.6333,detail:"Major city",kind:"city"},
  {name:"Rio de Janeiro",lat:-22.9068,lng:-43.1729,detail:"Coastal city",kind:"city"},
  {name:"Manaus",lat:-3.119,lng:-60.0217,detail:"Amazonas",kind:"city"}
 ],
 India:[
  {name:"New Delhi",lat:28.6139,lng:77.209,detail:"National capital",kind:"city"},
  {name:"Mumbai",lat:19.076,lng:72.8777,detail:"Maharashtra",kind:"city"},
  {name:"Kolkata",lat:22.5726,lng:88.3639,detail:"West Bengal",kind:"city"},
  {name:"Bengaluru",lat:12.9716,lng:77.5946,detail:"Karnataka",kind:"city"}
 ]
};

function featureCenter(feature:any):[number,number] {
 const g=feature?.geometry;
 const polys=g?.type==="Polygon"?[g.coordinates]:g?.type==="MultiPolygon"?g.coordinates:[];
 const ring=polys.map((p:any[])=>p[0]||[]).sort((a:any[],b:any[])=>b.length-a.length)[0]||[];
 if(!ring.length)return [0,0];
 let lat=0,lng=0;
 ring.forEach((p:number[])=>{lng+=p[0];lat+=p[1];});
 return [lat/ring.length,lng/ring.length];
}

export default function WorldDetail3D({type,name,lat,lng,detail}:Props) {
 const globeRef=useRef<any>(null);
 const [countries,setCountries]=useState<Feature[]>([]);
 const [adminRegions,setAdminRegions]=useState<Feature[]>([]);
 const [size,setSize]=useState({width:900,height:620});
 const [selected,setSelected]=useState<Place|null>(null);
 const [zoom,setZoom]=useState(1);
 const [dataLoading,setDataLoading]=useState(true);
 const isCountry=type==="country";
 const isPakistan=name.toLowerCase()==="pakistan";
 const countryFeature=useMemo(()=>countries.find(f=>{
  const n=String(f.properties?.ADMIN||f.properties?.NAME||f.properties?.name||"");
  return n.toLowerCase()===name.toLowerCase();
 }),[countries,name]);

 const regions=useMemo<Region[]>(()=>{
  const matches=adminRegions.filter(f=>{
   const p=f.properties||{};
   const admin=String(p.admin||p.ADMIN||p.admin_name||p.adm0_name||p.sovereignt||"");
   return admin.toLowerCase()===name.toLowerCase();
  });
  return matches.map(f=>{
   const [rLat,rLng]=featureCenter(f);
   const p=f.properties||{};
   return {name:String(p.name_en||p.name||p.NAME||p.name_alt||"Region"),lat:rLat,lng:rLng,detail:`${name} · Region / administrative area`,feature:f};
  });
 },[adminRegions,name]);

 const cities=countryCities[name]||(isPakistan?pakistanCities:[]);
 const places=isPakistan?pakistanWonders:[];
 const regionFallback=isPakistan?pakistanRegions:[];

 useEffect(()=>{
  let alive=true;
  const urls=[
   "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson",
   "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson"
  ];
  Promise.all(urls.map(url=>fetch(url).then(r=>{if(!r.ok)throw new Error("Geographic data unavailable");return r.json();}).catch(()=>({features:[]}))))
   .then(([world,admin])=>{if(alive){setCountries(world.features||[]);setAdminRegions(admin.features||[]);}})
   .finally(()=>{if(alive)setDataLoading(false);});
  const resize=()=>setSize({width:Math.max(300,Math.min(window.innerWidth-24,1450)),height:window.innerWidth<640?440:680});
  resize();window.addEventListener("resize",resize);
  return ()=>{alive=false;window.removeEventListener("resize",resize);};
 },[]);

 useEffect(()=>{
  const timer=setTimeout(()=>{
   globeRef.current?.pointOfView({lat,lng,altitude:isCountry?(isPakistan?0.82:1.05):0.65},1600);
  },650);
  return ()=>clearTimeout(timer);
 },[lat,lng,isCountry,isPakistan,countryFeature]);

 const focus=(p:Place)=>{
  setSelected(p);
  setZoom(1);
  globeRef.current?.pointOfView({lat:p.lat,lng:p.lng,altitude:0.32},1100);
 };
 const zoomIn=()=>{
  setZoom(z=>Math.max(0.18,z*0.72));
  const pov=globeRef.current?.pointOfView();
  if(pov)globeRef.current?.pointOfView({...pov,altitude:Math.max(0.18,pov.altitude*0.72)},350);
 };
 const zoomOut=()=>{
  setZoom(z=>Math.min(3,z*1.35));
  const pov=globeRef.current?.pointOfView();
  if(pov)globeRef.current?.pointOfView({...pov,altitude:Math.min(3,pov.altitude*1.35)},350);
 };
 const reset=()=>{
  setSelected(null);setZoom(1);
  globeRef.current?.pointOfView({lat,lng,altitude:isCountry?(isPakistan?0.82:1.05):0.65},900);
 };
 const goBack=()=>{window.location.href="/globe";};
 const title=name.toUpperCase();
 const badge=isPakistan?"🇵🇰":name==="Brazil"?"🇧🇷":name==="India"?"🇮🇳":"🌍";

 const provinceFeatures=regions.map(r=>({...r.feature,__displayName:r.name,__centerLat:r.lat,__centerLng:r.lng}));
 const countryLayer=countryFeature?[{...countryFeature,__kind:"country"}]:[];
 const polygonData=[...countryLayer,...provinceFeatures];
 const pointData=[...cities,...places];

 const selectRegion=(r:Place)=>focus(r);
 const section=(heading:string,icon:any,items:Place[])=>{
  const Icon=icon;
  return <section className="rounded-2xl border border-white/10 bg-[#0c192b] p-4">
   <div className="mb-3 flex items-center gap-2"><Icon size={19} className="text-cyan-300"/><h3 className="font-bold">{heading}</h3></div>
   <div className="grid grid-cols-2 gap-2">{items.map(p=><button key={p.name} onClick={()=>focus(p)} className="rounded-xl border border-white/10 bg-white/[.04] p-3 text-left transition hover:border-cyan-300/70 hover:bg-cyan-300/10">
    <span className="block text-sm font-semibold text-white">{p.name}</span><span className="mt-1 block text-[11px] leading-relaxed text-slate-400">{p.detail}</span>
   </button>)}</div>
  </section>;
 };

 return <main className="min-h-screen bg-[#040a14] px-3 py-4 text-white sm:px-6">
  <div className="mx-auto max-w-[1700px]">
   <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
    <div>
     <button onClick={goBack} className="mb-3 inline-flex items-center gap-2 rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-4 py-2.5 text-sm font-semibold text-cyan-100 hover:bg-cyan-300/20"><ArrowLeft size={17}/> Back to 3D Globe</button>
     <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.22em] text-cyan-300"><Globe2 size={15}/> WEATHERWISE 360 · WORLD DISCOVERY</div>
     <h1 className="mt-1 text-3xl font-black sm:text-5xl">{badge} {title}</h1>
     <p className="mt-1 text-sm text-slate-400">{selected?`${selected.name} · ${selected.detail}`:isCountry?"Interactive country explorer · Select a province, city or natural wonder":detail||"Explore this place on Earth"}</p>
    </div>
    <div className="flex flex-wrap gap-2">
     <button onClick={zoomIn} className="rounded-xl border border-white/15 bg-white/[.06] p-3 hover:border-cyan-300" title="Zoom in"><Plus size={19}/></button>
     <button onClick={zoomOut} className="rounded-xl border border-white/15 bg-white/[.06] p-3 hover:border-cyan-300" title="Zoom out"><Minus size={19}/></button>
     <button onClick={reset} className="rounded-xl border border-white/15 bg-white/[.06] px-3 py-2 hover:border-cyan-300"><RotateCcw size={18}/><span className="ml-2 text-xs">Reset View</span></button>
    </div>
   </div>

   <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_370px]">
    <section className="min-w-0 overflow-hidden rounded-[26px] border border-cyan-300/20 bg-[radial-gradient(ellipse_at_center,_#183653_0%,_#09182b_62%,_#050b16_100%)] shadow-[0_20px_90px_rgba(0,0,0,.4)]">
     <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
      <div><div className="text-sm font-bold">LIVE 3D GEOGRAPHIC VIEW</div><div className="text-xs text-slate-400">Drag to rotate · Scroll / pinch to zoom · Tap a region or marker</div></div>
      <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-[10px] text-cyan-100">3D EARTH · INTERACTIVE</span>
     </div>
     <div className="flex justify-center overflow-hidden">
      <Globe ref={globeRef} width={size.width} height={size.height}
       backgroundColor="rgba(0,0,0,0)"
       globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
       bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
       backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"
       showAtmosphere atmosphereColor="#54c8ff" atmosphereAltitude={0.19}
       polygonsData={polygonData}
       polygonCapColor={(f:any)=>f.__kind==="country"?"rgba(0,0,0,0)":"rgba(34,211,238,0.20)"}
       polygonSideColor={()=>"rgba(34,211,238,0.22)"}
       polygonStrokeColor={(f:any)=>f.__kind==="country"?"#ffffff":"#67e8f9"}
       polygonAltitude={(f:any)=>f.__kind==="country"?0.008:0.018}
       polygonLabel={(f:any)=>`<div style="background:#071426;color:white;border:1px solid #22d3ee;padding:8px 12px;border-radius:9px;font-weight:700">${f.__displayName||f.properties?.ADMIN||name}</div>`}
       onPolygonClick={(f:any)=>{
        if(f.__kind==="country")return;
        const r=regions.find(x=>x.feature===f||x.name===f.__displayName);
        if(r)focus({name:r.name,lat:r.lat,lng:r.lng,detail:r.detail,kind:"region"});
       }}
       pointsData={pointData} pointLat="lat" pointLng="lng"
       pointColor={(p:any)=>p.kind==="city"?"#facc15":p.kind==="mountain"?"#fb923c":p.kind==="island"?"#a78bfa":"#34d399"}
       pointAltitude={0.035} pointRadius={0.22}
       pointLabel={(p:any)=>`<div style="background:#071426;color:white;border:1px solid #22d3ee;padding:7px 10px;border-radius:8px">${p.name}<br/><small>${p.detail}</small></div>`}
       onPointClick={(p:any)=>focus(p)}
       labelsData={pointData} labelLat="lat" labelLng="lng" labelText="name"
       labelSize={0.48} labelColor={()=>"#ffffff"} labelDotRadius={0.11} labelAltitude={0.05}
       enablePointerInteraction animateIn/>
     </div>
     <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 text-[11px] text-slate-400">
      <span>🟡 Cities　 🟠 Mountains　 🟣 Islands　 🟢 Natural features</span>
      <button onClick={reset} className="text-cyan-200 hover:text-white">Reset country view ↗</button>
     </div>
     {dataLoading&&<p className="px-4 pb-3 text-center text-xs text-cyan-200">Loading geographic boundaries and regions…</p>}
    </section>

    <aside className="space-y-4">
     <section className="rounded-2xl border border-cyan-300/20 bg-[#0c192b] p-4">
      <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Selected Location</h2>{selected&&<button onClick={()=>setSelected(null)} className="text-slate-400 hover:text-white"><X size={17}/></button>}</div>
      {selected?<><div className="text-xl font-black text-cyan-100">{selected.name}</div><p className="mt-2 text-sm text-slate-300">{selected.detail}</p><p className="mt-3 text-xs text-slate-500">Latitude {selected.lat.toFixed(3)}° · Longitude {selected.lng.toFixed(3)}°</p><button onClick={reset} className="mt-4 w-full rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-3 py-2 text-sm text-cyan-100">Return to {name}</button></>:<><div className="text-lg font-bold">{name}</div><p className="mt-1 text-sm text-slate-400">Select a province, city or geographic feature on the globe or from the lists below.</p></>}
     </section>

     <section className="rounded-2xl border border-white/10 bg-[#0c192b] p-4">
      <div className="mb-3 flex items-center gap-2"><Compass className="text-cyan-300" size={19}/><h2 className="font-bold">Regions & Provinces</h2></div>
      {regions.length>0?<div className="grid grid-cols-2 gap-2">{regions.map(r=><button key={r.name} onClick={()=>selectRegion({name:r.name,lat:r.lat,lng:r.lng,detail:r.detail,kind:"region"})} className="rounded-xl border border-white/10 bg-white/[.04] p-3 text-left text-sm hover:border-cyan-300"><span className="font-semibold">{r.name}</span><span className="mt-1 block text-[10px] text-slate-400">Focus on region ↗</span></button>)}</div>:regionFallback.length>0?<div className="grid grid-cols-2 gap-2">{regionFallback.map(r=><button key={r.name} onClick={()=>selectRegion(r)} className="rounded-xl border border-white/10 bg-white/[.04] p-3 text-left text-sm hover:border-cyan-300"><span className="font-semibold">{r.name}</span><span className="mt-1 block text-[10px] text-slate-400">{r.detail}</span></button>)}</div>:<p className="text-xs text-slate-400">Administrative regions are loading or are not available for this country.</p>}
     </section>

     <section className="rounded-2xl border border-white/10 bg-[#0c192b] p-4">
      <div className="mb-3 flex items-center gap-2"><MapPin className="text-cyan-300" size={19}/><h2 className="font-bold">Major Cities</h2></div>
      {cities.length>0?<div className="grid grid-cols-2 gap-2">{cities.map(c=><button key={c.name} onClick={()=>focus(c)} className="rounded-xl border border-white/10 bg-white/[.04] p-3 text-left text-sm hover:border-cyan-300"><span className="font-semibold">{c.name}</span><span className="mt-1 block text-[10px] text-slate-400">{c.detail}</span></button>)}</div>:<p className="text-xs text-slate-400">Use the world explorer to search for cities in this country.</p>}
     </section>
    </aside>
   </div>

   {isPakistan&&<div className="mt-5 grid gap-4 lg:grid-cols-2">
    {section("Mountains & Peaks",Mountain,pakistanWonders.filter(x=>x.kind==="mountain"))}
    {section("Islands",Palmtree,pakistanWonders.filter(x=>x.kind==="island"))}
    {section("Sea & Water",Waves,pakistanWonders.filter(x=>x.kind==="ocean"))}
    {section("Natural Places & Landmarks",Globe2,pakistanWonders.filter(x=>x.kind==="landmark"))}
   </div>}

   <footer className="mt-8 border-t border-white/10 py-5 text-center text-xs text-slate-500">WEATHERWISE 360 · GLOBAL GEOGRAPHIC INTELLIGENCE · Natural Earth geographic boundaries</footer>
  </div>
 </main>;
}
