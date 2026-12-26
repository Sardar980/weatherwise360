"use client";

import { useEffect, useState } from "react";
import { ImagePlus, Palette, RotateCw, X, Sparkles, Play, Pause, CloudSun } from "lucide-react";

const KEY = "weatherwise360-wallpaper-v2";
const WEATHER_KEY = "ww360-current-weather";

const scenes = [
  { id:"sunny", name:"Sunny", icon:"☀️", effect:"sun", image:"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=2400&q=90", description:"Golden sunlight and beautiful skies" },
  { id:"rainy", name:"Rainy City", icon:"🌧️", effect:"rain", image:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=2400&q=90", description:"A cinematic city under the rain" },
  { id:"snow", name:"Snowfall", icon:"❄️", effect:"snow", image:"https://images.unsplash.com/photo-1418985991508-e47386d96a71?auto=format&fit=crop&w=2400&q=90", description:"Beautiful snowy mountain landscape" },
  { id:"aurora", name:"Aurora", icon:"🌌", effect:"aurora", image:"https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=2400&q=90", description:"Northern lights in a magical night sky" },
  { id:"ocean", name:"Ocean", icon:"🌊", effect:"ocean", image:"https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=2400&q=90", description:"Immersive ocean and rolling waves" },
  { id:"storm", name:"Thunderstorm", icon:"⛈️", effect:"storm", image:"https://images.unsplash.com/photo-1500673922987-e212871fec22?auto=format&fit=crop&w=2400&q=90", description:"Dramatic clouds and storm atmosphere" },
  { id:"dawn", name:"Golden Dawn", icon:"🌅", effect:"sun", image:"https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=2400&q=90", description:"Warm sunrise over a peaceful landscape" },
  { id:"citynight", name:"City Lights", icon:"🌃", effect:"aurora", image:"https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=2400&q=90", description:"Elegant city skyline after dark" },
  { id:"forest", name:"Emerald Forest", icon:"🌲", effect:"ocean", image:"https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=2400&q=90", description:"Deep green forest atmosphere" },
  { id:"mountain", name:"Alpine Escape", icon:"🏔️", effect:"snow", image:"https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2400&q=90", description:"Cinematic mountain scenery" }
  ,{ id:"hunza", name:"Hunza Valley", icon:"🏔️", effect:"snow", image:"https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2400&q=85", description:"Majestic mountain landscapes" }
  ,{ id:"lake", name:"Mountain Lake", icon:"🏞️", effect:"ocean", image:"https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2400&q=85", description:"Still water and alpine peaks" }
  ,{ id:"waterfall", name:"Waterfall", icon:"💧", effect:"rain", image:"https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=2400&q=85", description:"A refreshing forest waterfall" }
  ,{ id:"desert", name:"Golden Desert", icon:"🏜️", effect:"sun", image:"https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=2400&q=85", description:"Warm desert dunes" }
  ,{ id:"coast", name:"Coastal Escape", icon:"⛱️", effect:"ocean", image:"https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=2400&q=85", description:"Peaceful tropical coast" }
  ,{ id:"flowers", name:"Spring Blossoms", icon:"🌸", effect:"sun", image:"https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=2400&q=85", description:"Colorful spring flowers" }
  ,{ id:"nightmountain", name:"Starry Mountains", icon:"🌠", effect:"aurora", image:"https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=2400&q=85", description:"A quiet mountain night" }
  ,{ id:"clouds", name:"Cloud Kingdom", icon:"☁️", effect:"aurora", image:"https://images.unsplash.com/photo-1499346030926-9a72daac6c63?auto=format&fit=crop&w=2400&q=85", description:"Beautiful dramatic clouds" }
  ,{ id:"mistforest", name:"Misty Forest", icon:"🌫️", effect:"rain", image:"https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=2400&q=85", description:"A calm misty woodland" }
  ,{ id:"river", name:"River Valley", icon:"🏞️", effect:"ocean", image:"https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=2400&q=85", description:"River flowing through nature" }
  ,{ id:"autumn", name:"Autumn Forest", icon:"🍂", effect:"sun", image:"https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=2400&q=85", description:"Warm autumn colors" }
  ,{ id:"rainwindow", name:"Rainy Window", icon:"🌧️", effect:"rain", image:"https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=2400&q=85", description:"Rain falling on a quiet city" }
  ,{ id:"milkyway", name:"Milky Way", icon:"🌌", effect:"aurora", image:"https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=2400&q=85", description:"A sky full of stars" }
  ,{ id:"island", name:"Tropical Island", icon:"🏝️", effect:"ocean", image:"https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2400&q=85", description:"Clear tropical waters" }
  ,{ id:"countryside", name:"Green Countryside", icon:"🌿", effect:"sun", image:"https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=2400&q=85", description:"Peaceful green fields" }
  ,{ id:"moonlight", name:"Moonlight Lake", icon:"🌙", effect:"aurora", image:"https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=2400&q=85", description:"A moonlit natural landscape" }
  ,{ id:"pinksky", name:"Pink Sunset", icon:"🌇", effect:"sun", image:"https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?auto=format&fit=crop&w=2400&q=85", description:"A colorful evening sky" }
  ,{ id:"glacier", name:"Blue Glacier", icon:"🧊", effect:"snow", image:"https://images.unsplash.com/photo-1483664852095-d6cc6870702d?auto=format&fit=crop&w=2400&q=85", description:"Icy blue mountain scenery" }
  ,{ id:"water", name:"Turquoise Water", icon:"💎", effect:"ocean", image:"https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=2400&q=85", description:"Clear blue water" }
  ,{ id:"valley", name:"Green Valley", icon:"🌄", effect:"sun", image:"https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=2400&q=85", description:"A beautiful open valley" }
  ,{ id:"citydawn", name:"City Sunrise", icon:"🌆", effect:"sun", image:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=2400&q=85", description:"A city waking up" }
  ,{ id:"nightcity", name:"Neon Night", icon:"🌃", effect:"aurora", image:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=2400&q=85", description:"A cinematic night city" }
  ,{ id:"meadow", name:"Wildflower Meadow", icon:"🌼", effect:"sun", image:"https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=2400&q=85", description:"Sunlight over a meadow" }
  ,{ id:"snowforest", name:"Snowy Forest", icon:"🌲", effect:"snow", image:"https://images.unsplash.com/photo-1457269449834-928af64c684d?auto=format&fit=crop&w=2400&q=85", description:"Winter forest scenery" }

];

type Settings = {
  scene: string;
  auto: boolean;
  weatherSync: boolean;
  animated: boolean;
  interval: number;
  custom: string;
};

type WeatherSnapshot = {
  weather_code: number;
  is_day: number;
  precipitation: number;
  wind_speed_10m: number;
};

const initial: Settings = {
  scene: "sunny",
  auto: true,
  weatherSync: true,
  animated: true,
  interval: 15,
  custom: ""
};

function weatherScenes(weather: WeatherSnapshot): string[] {
  const code = Number(weather.weather_code);
  if (code >= 95) return ["storm", "rainy", "clouds", "rainwindow", "ocean", "nightmountain"];
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return ["snow", "aurora", "ocean", "glacier", "snowforest", "mountain", "hunza", "nightmountain"];
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || Number(weather.precipitation) > 0.2) return ["rainy", "ocean", "storm", "rainwindow", "mistforest", "waterfall", "clouds", "river"];
  if (code === 45 || code === 48) return ["aurora", "ocean", "moonlight", "milkyway", "nightmountain", "citynight"];
  if (Number(weather.wind_speed_10m) >= 40) return ["storm", "ocean", "clouds", "coast", "rainy"];
  if (Number(weather.is_day) === 0) return ["aurora", "ocean", "moonlight", "milkyway", "nightmountain", "citynight"];
  if (code <= 1) return ["sunny", "ocean", "dawn", "flowers", "countryside", "meadow", "valley", "island"];
  if (code === 2 || code === 3) return ["ocean", "aurora", "sunny", "lake", "coast", "river", "clouds", "pinksky"];
  return ["sunny", "ocean", "dawn", "flowers", "countryside", "meadow", "valley", "island"];
}

export default function WallpaperManager() {
  const [settings, setSettings] = useState<Settings>(initial);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [weatherPool, setWeatherPool] = useState<string[]>(scenes.map(s => s.id));

  useEffect(() => {
    const hydrate = () => {
      try {
        const saved = localStorage.getItem(KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setSettings({
            ...initial,
            ...parsed,
            auto: parsed.auto !== false && !parsed.custom
          });
        }
      } catch {}
      setReady(true);
    };
    const raf = window.requestAnimationFrame(hydrate);
    const onExternalSync = (event: Event) => {
      const detail = (event as CustomEvent<Settings>).detail;
      if (detail) {
        setSettings(detail);
      }
    };
    window.addEventListener("ww360-wallpaper-sync", onExternalSync);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("ww360-wallpaper-sync", onExternalSync);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;

    const applyWeather = (weather: WeatherSnapshot) => {
      if (!weather || !Number.isFinite(Number(weather.weather_code))) return;
      const pool = weatherScenes(weather);
      setWeatherPool(pool);
      setSettings(current => {
        if (!current.weatherSync || current.custom) return current;
        const next = { ...current, scene: pool[0] };
        try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
        return next;
      });
    };

    try {
      const savedWeather = localStorage.getItem(WEATHER_KEY);
      if (savedWeather) applyWeather(JSON.parse(savedWeather));
    } catch {}

    const listener = (event: Event) => {
      const detail = (event as CustomEvent<WeatherSnapshot>).detail;
      applyWeather(detail);
    };
    window.addEventListener("ww360-weather-update", listener);
    return () => window.removeEventListener("ww360-weather-update", listener);
  }, [ready, settings.weatherSync]);

  useEffect(() => {
    if (!ready || !settings.auto || settings.custom) return;
    const timer = window.setInterval(() => {
      setSettings(current => {
        if (!current.auto || current.custom) return current;
        const pool = current.weatherSync ? weatherPool : scenes.map(s => s.id);
        const usable = pool.length ? pool : scenes.map(s => s.id);
        const index = usable.indexOf(current.scene);
        const next = { ...current, scene: usable[(index + 1) % usable.length] };
        try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
        return next;
      });
    }, settings.interval * 1000);
    return () => window.clearInterval(timer);
  }, [ready, settings.auto, settings.interval, settings.custom, settings.weatherSync, weatherPool]);

  function update(patch: Partial<Settings>, notice = "Your atmosphere has been updated.") {
    setSettings(current => {
      const next = { ...current, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
    setMessage(notice);
  }

  function upload(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage("Please select an image.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setMessage("Please choose an image under 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => update({
      custom: String(reader.result),
      auto: false,
      weatherSync: false
    }, "Your personal wallpaper is now active.");
    reader.readAsDataURL(file);
  }

  const active = scenes.find(s => s.id === settings.scene) || scenes[0];
  const background = settings.custom || active.image;

  return (
    <>
      <div className={`ww-scene ${settings.animated ? "ww-scene-motion" : ""}`}
        style={{ backgroundImage: `url("${background}")` }} aria-hidden="true">
        <div className={`ww-scene-effect effect-${settings.custom ? "none" : active.effect}`} />
        {settings.animated && <div className="ww-scene-particles" />}
        <div className="ww-scene-shade" />
      </div>

      <div className="ww-wallpaper-control">
        <button className="ww-wallpaper-button" onClick={() => setOpen(v => !v)}>
          <Palette size={17} /> Wallpapers <Sparkles size={14} />
        </button>

        {open && (
          <div className="ww-wallpaper-panel">
            <div className="ww-wallpaper-heading">
              <div>
                <h3>Choose your world</h3>
                <p>Weather-aware immersive wallpapers</p>
              </div>
              <button className="ww-close" onClick={() => setOpen(false)}><X size={19}/></button>
            </div>

            <div className="ww-current-scene">
              <div className="ww-current-preview" style={{ backgroundImage: `url("${background}")` }} />
              <div>
                <strong>{settings.custom ? "Your wallpaper" : active.name}</strong>
                <p>{settings.custom ? "Your personal scene" : active.description}</p>
                <p>{settings.weatherSync && !settings.custom ? "Live weather sync enabled" : "Manual / selected scene"}</p>
              </div>
            </div>

            <div className="ww-scene-grid">
              {scenes.map(scene => (
                <button key={scene.id}
                  onClick={() => update({ scene: scene.id, custom: "", auto: true, weatherSync: false }, `${scene.name} selected. Automatic rotation remains on.`)}
                  className={`ww-scene-choice ${!settings.custom && settings.scene === scene.id ? "selected" : ""}`}>
                  <span className="ww-scene-thumb" style={{ backgroundImage: `url("${scene.image}")` }}>
                    <span>{scene.icon}</span>
                  </span>
                  <span className="ww-scene-name">{scene.name}</span>
                </button>
              ))}
            </div>

            <div className="ww-setting-row">
              <div><strong><CloudSun size={16}/> Live weather wallpapers</strong><small>Match the background to current conditions</small></div>
              <button className={`ww-toggle ${settings.weatherSync ? "on" : ""}`}
                onClick={() => update({ weatherSync: !settings.weatherSync, custom: "" }, settings.weatherSync ? "Weather sync turned off." : "Live weather sync turned on.")}>
                <span />
              </button>
            </div>

            <div className="ww-setting-row">
              <div><strong><RotateCw size={16}/> Auto change</strong><small>{settings.weatherSync ? "Rotate weather-matching scenes" : "Rotate all wallpaper scenes"}</small></div>
              <button className={`ww-toggle ${settings.auto ? "on" : ""}`}
                onClick={() => update({ auto: !settings.auto, custom: "" }, settings.auto ? "Automatic changing paused." : "Automatic changing started.")}>
                <span />
              </button>
            </div>

            <label className="ww-setting-label">Change interval</label>
            <select value={settings.interval} onChange={e => update({ interval: Number(e.target.value) })}>
              <option value={10}>Every 10 seconds</option>
              <option value={15}>Every 15 seconds</option>
              <option value={20}>Every 20 seconds</option>
              <option value={30}>Every 30 seconds</option>
              <option value={60}>Every minute</option>
              <option value={120}>Every 2 minutes</option>
              <option value={300}>Every 5 minutes</option>
            </select>

            <div className="ww-setting-row">
              <div><strong>{settings.animated ? <Play size={16}/> : <Pause size={16}/>} Scene animation</strong><small>Motion and atmospheric effects</small></div>
              <button className={`ww-toggle ${settings.animated ? "on" : ""}`}
                onClick={() => update({ animated: !settings.animated })}>
                <span />
              </button>
            </div>

            <label className="ww-upload">
              <ImagePlus size={18}/> Upload your own wallpaper
              <input type="file" accept="image/*" onChange={e => upload(e.target.files?.[0])}/>
            </label>

            {settings.custom && (
              <button className="ww-reset" onClick={() => update({ custom: "", scene: "sunny", weatherSync: true, auto: true })}>
                Restore weather wallpapers
              </button>
            )}
            {message && <p className="ww-message">{message}</p>}
            <p className="ww-note">Your choices are saved in this browser.</p>
          </div>
        )}
      </div>
    </>
  );
}
