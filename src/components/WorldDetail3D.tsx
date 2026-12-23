"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Globe from "react-globe.gl";
import { ArrowLeft, MapPin, Mountain, Compass, Globe2 } from "lucide-react";

type Props={type:string;name:string;lat:number;lng:number;detail:string};
type Feature=any;

const cityData:Record<string,{name:string;lat:number;lng:number}[]> = {
  Pakistan:[
    {name:"Islamabad",lat:33.6844,lng:73.0479},{name:"Karachi",lat:24.8607,lng:67.0011},
    {name:"Lahore",lat:31.5204,lng:74.3587},{name:"Peshawar",lat:34.0151,lng:71.5249},
    {name:"Quetta",lat:30.1798,lng:66.975},{name:"Gilgit",lat:35.9208,lng:74.3144},
    {name:"Skardu",lat:35.2971,lng:75.6333},{name:"Muzaffarabad",lat:34.37,lng:73.4711}
  ],
  Brazil:[
    {name:"Brasilia",lat:-15.7939,lng:-47.8828},{name:"Sao Paulo",lat:-23.5505,lng:-46.6333},
    {name:"Rio de Janeiro",lat:-22.9068,lng:-43.1729},{name:"Manaus",lat:-3.119,lng:-60.0217},
    {name:"Salvador",lat:-12.9777,lng:-38.5016},{name:"Fortaleza",lat:-3.7319,lng:-38.5267},
    {name:"Curitiba",lat:-25.4284,lng:-49.2733}
  ],
  India:[
    {name:"New Delhi",lat:28.6139,lng:77.209},{name:"Mumbai",lat:19.076,lng:72.8777},
    {name:"Kolkata",lat:22.5726,lng:88.3639},{name:"Bengaluru",lat:12.9716,lng:77.5946}
  ]
};

const facts:Record<string,{regions:string[];highlights:string[]}> = {
  Pakistan:{
    regions:["Punjab","Sindh","Khyber Pakhtunkhwa","Balochistan","Gilgit-Baltistan","Azad Jammu & Kashmir"],
    highlights:["K2 — 8,611 m","Nanga Parbat — 8,126 m","Karakoram Range","Himalayan Mountains","Indus River","Deosai National Park"]
  },
  Brazil:{
    regions:["Amazonas","Sao Paulo","Rio de Janeiro","Bahia","Minas Gerais","Parana","Para"],
    highlights:["Amazon Rainforest","Amazon River","Pantanal Wetlands","Iguazu Falls","Mount Roraima","Copacabana Beach"]
  }
};

export default function WorldDetail3D({type,name,lat,lng,detail}:Props){
  const globeRef=useRef<any>(null);
  const [countries,setCountries]=useState<Feature[]>([]);
  const [size,setSize]=useState({width:900,height:520});
  const isCountry=type==="country";
  const countryFeature=useMemo(()=>countries.find(f=>{
    const n=String(f.properties?.ADMIN||f.properties?.NAME||f.properties?.name||"");
    return n.toLowerCase()===name.toLowerCase();
  }),[countries,name]);
  const cities=cityData[name]||[];
  const info=facts[name]||{regions:[],highlights:[]};

  useEffect(()=>{
    let alive=true;
    fetch("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson")
      .then(r=>r.json()).then(d=>{if(alive)setCountries(d.features||[]);}).catch(()=>{});
    const resize=()=>setSize({width:Math.max(300,Math.min(window.innerWidth-32,1050)),height:window.innerWidth<640?380:540});
    resize();window.addEventListener("resize",resize);
    return ()=>{alive=false;window.removeEventListener("resize",resize);};
  },[]);
  useEffect(()=>{
    const timer=setTimeout(()=>globeRef.current?.pointOfView({lat,lng,altitude:isCountry?1.45:1.15},1300),700);
    return ()=>clearTimeout(timer);
  },[lat,lng,isCountry,countries]);

  const title=name.toUpperCase();
  const badge=isCountry?(name==="Pakistan"?"🇵🇰":name==="Brazil"?"🇧🇷":name==="India"?"🇮🇳":"🌍"):"🌐";
  const points=cities.length?cities:[{name,lat,lng}];

  return <main className="min-h-screen overflow-hidden bg-[#050b17] px-3 py-5 text-white sm:px-6">
    <div className="mx-auto max-w-7xl">
      <button onClick={()=>window.location.href="/globe"} className="mb-5 inline-flex items-center gap-2 rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-4 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/20"><ArrowLeft size={17}/> Back to 3D Globe</button>

      <header className="mb-5">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[.22em] text-cyan-300"><Globe2 size={16}/> WEATHERWISE 360 · WORLD DISCOVERY</div>
        <h1 className="text-3xl font-black sm:text-5xl">{badge} {title}</h1>
        <p className="mt-2 text-sm text-slate-400">{isCountry?"Explore the country in a focused interactive 3D Earth view.":detail||"Discover this remarkable place on Earth."}</p>
      </header>

      <section className="overflow-hidden rounded-[28px] border border-cyan-300/20 bg-[radial-gradient(ellipse_at_center,_#142c49_0%,_#091426_65%,_#050b17_100%)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-4">
          <div><h2 className="font-bold">3D GEOGRAPHIC VIEW</h2><p className="text-xs text-slate-400">Focused location · raised country boundaries · interactive globe</p></div>
          <span className="rounded-full bg-cyan-300/10 px-3 py-2 text-xs text-cyan-200">Rotate · Zoom · Explore</span>
        </div>
        <div className="flex justify-center overflow-hidden">
          <Globe ref={globeRef} width={size.width} height={size.height}
            backgroundColor="rgba(0,0,0,0)"
            globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
            bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
            backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"
            showAtmosphere atmosphereColor="#54c8ff" atmosphereAltitude={0.2}
            polygonsData={isCountry&&countryFeature?[countryFeature]:[]}
            polygonCapColor={()=>"rgba(34,211,238,0.42)"}
            polygonSideColor={()=>"rgba(34,211,238,0.65)"}
            polygonStrokeColor={()=>"#a5f3fc"}
            polygonAltitude={()=>0.035}
            pointsData={points} pointLat="lat" pointLng="lng"
            pointColor={()=>"#facc15"} pointAltitude={0.04} pointRadius={0.32}
            pointLabel={(p:object)=>`<div style="padding:7px 10px;background:#071426;color:white;border:1px solid #22d3ee;border-radius:8px">${(p as any).name}</div>`}
            labelsData={points} labelLat="lat" labelLng="lng" labelText="name"
            labelSize={0.65} labelColor={()=>"#ffffff"} labelDotRadius={0.16}
            labelAltitude={0.055} enablePointerInteraction animateIn/>
        </div>
        {isCountry&&!countryFeature&&<p className="px-4 pb-4 text-center text-xs text-slate-400">Loading detailed country boundary...</p>}
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-3xl border border-white/10 bg-[#0c1728] p-5">
          <div className="mb-4 flex items-center gap-2"><MapPin className="text-cyan-300"/><h2 className="text-xl font-bold">Major Cities</h2></div>
          {cities.length?<div className="grid grid-cols-2 gap-2">{cities.map(c=><div key={c.name} className="rounded-xl border border-white/10 bg-white/[.04] px-3 py-3 text-sm"><span className="font-semibold">{c.name}</span><span className="mt-1 block text-xs text-slate-500">{c.lat.toFixed(2)}°, {c.lng.toFixed(2)}°</span></div>)}</div>:<p className="text-sm text-slate-400">This location is marked on the 3D globe. City-level information can be explored by searching from the main explorer.</p>}
        </section>
        <section className="rounded-3xl border border-white/10 bg-[#0c1728] p-5">
          <div className="mb-4 flex items-center gap-2"><Compass className="text-cyan-300"/><h2 className="text-xl font-bold">{isCountry?"Regions & States":"Location Details"}</h2></div>
          {info.regions.length?<div className="flex flex-wrap gap-2">{info.regions.map(x=><span key={x} className="rounded-full border border-cyan-300/20 bg-cyan-300/[.07] px-3 py-2 text-xs text-cyan-100">{x}</span>)}</div>:<p className="text-sm text-slate-400">{detail||"Explore the highlighted location on the globe above."}</p>}
        </section>
      </div>

      {info.highlights.length>0&&<section className="mt-5 rounded-3xl border border-white/10 bg-[#0c1728] p-5">
        <div className="mb-4 flex items-center gap-2"><Mountain className="text-cyan-300"/><h2 className="text-xl font-bold">Natural Wonders & Highlights</h2></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{info.highlights.map((x,i)=><div key={x} className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#142b43] to-[#0a1424] p-4"><span className="text-xs text-cyan-300">FEATURE {String(i+1).padStart(2,"0")}</span><p className="mt-2 text-sm font-semibold">{x}</p></div>)}</div>
      </section>}

      <p className="mt-7 text-center text-xs text-slate-600">Geographic boundaries: Natural Earth · 3D Earth imagery: Three Globe</p>
    </div>
  </main>;
}
