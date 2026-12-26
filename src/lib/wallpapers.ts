export type WallpaperCategory = "all" | "sunny" | "rain" | "snow" | "ocean" | "night";

export type WallpaperScene = {
  id: string;
  name: string;
  icon: string;
  effect: "sun" | "rain" | "snow" | "aurora" | "ocean" | "storm";
  category: Exclude<WallpaperCategory, "all">;
  image: string;
  description: string;
};

export type WallpaperSettings = {
  scene: string;
  auto: boolean;
  weatherSync: boolean;
  animated: boolean;
  interval: number;
  custom: string;
};

export const WALLPAPER_STORAGE_KEY = "weatherwise360-wallpaper-v2";
export const WALLPAPER_WEATHER_KEY = "ww360-current-weather";
export const WALLPAPER_SYNC_EVENT = "ww360-wallpaper-sync";

export const DEFAULT_WALLPAPER_SETTINGS: WallpaperSettings = {
  scene: "sunny",
  auto: true,
  weatherSync: true,
  animated: true,
  interval: 15,
  custom: "",
};

export const WALLPAPER_SCENES: WallpaperScene[] = [
  { id: "sunny", name: "Sunny Horizon", icon: "☀️", effect: "sun", category: "sunny", image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=2400&q=90", description: "Golden sunlight and clear atmospheric skies" },
  { id: "rainy", name: "Rainy City", icon: "🌧️", effect: "rain", category: "rain", image: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=2400&q=90", description: "A cinematic city under steady rain" },
  { id: "snow", name: "Snowfall", icon: "❄️", effect: "snow", category: "snow", image: "https://images.unsplash.com/photo-1418985991508-e47386d96a71?auto=format&fit=crop&w=2400&q=90", description: "Snowy mountain landscape in crisp winter air" },
  { id: "aurora", name: "Aurora Borealis", icon: "🌌", effect: "aurora", category: "night", image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=2400&q=90", description: "Northern lights illuminating an arctic night sky" },
  { id: "ocean", name: "Deep Ocean", icon: "🌊", effect: "ocean", category: "ocean", image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=2400&q=90", description: "Immersive ocean swells and coastal breeze" },
  { id: "storm", name: "Thunderstorm", icon: "⛈️", effect: "storm", category: "rain", image: "https://images.unsplash.com/photo-1500673922987-e212871fec22?auto=format&fit=crop&w=2400&q=90", description: "Dramatic storm clouds and electric skies" },
  { id: "dawn", name: "Golden Dawn", icon: "🌅", effect: "sun", category: "sunny", image: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=2400&q=90", description: "Warm sunrise light across a quiet horizon" },
  { id: "citynight", name: "City Lights", icon: "🌃", effect: "aurora", category: "night", image: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=2400&q=90", description: "Metropolitan skyline glowing after sunset" },
  { id: "forest", name: "Emerald Forest", icon: "🌲", effect: "ocean", category: "ocean", image: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=2400&q=90", description: "Deep evergreen forest atmosphere" },
  { id: "mountain", name: "Alpine Escape", icon: "🏔️", effect: "snow", category: "snow", image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2400&q=90", description: "Cinematic high-altitude mountain peaks" },
  { id: "hunza", name: "Hunza Valley", icon: "🏔️", effect: "snow", category: "snow", image: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2400&q=85", description: "Majestic Karakoram mountain landscapes" },
  { id: "lake", name: "Mountain Lake", icon: "🏞️", effect: "ocean", category: "ocean", image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2400&q=85", description: "Mirror-still alpine water and peaks" },
  { id: "waterfall", name: "Waterfall", icon: "💧", effect: "rain", category: "rain", image: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=2400&q=85", description: "Refreshing mist over a forest cascade" },
  { id: "desert", name: "Golden Desert", icon: "🏜️", effect: "sun", category: "sunny", image: "https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=2400&q=85", description: "Warm sunlit sand dunes" },
  { id: "coast", name: "Coastal Escape", icon: "⛱️", effect: "ocean", category: "ocean", image: "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=2400&q=85", description: "Peaceful tropical coastline" },
  { id: "flowers", name: "Spring Blossoms", icon: "🌸", effect: "sun", category: "sunny", image: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=2400&q=85", description: "Vibrant spring blooms under clear sky" },
  { id: "nightmountain", name: "Starry Mountains", icon: "🌠", effect: "aurora", category: "night", image: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=2400&q=85", description: "Deep cosmic stars above mountain ridges" },
  { id: "clouds", name: "Cloud Kingdom", icon: "☁️", effect: "aurora", category: "rain", image: "https://images.unsplash.com/photo-1499346030926-9a72daac6c63?auto=format&fit=crop&w=2400&q=85", description: "Towering atmospheric cloud formations" },
  { id: "mistforest", name: "Misty Forest", icon: "🌫️", effect: "rain", category: "rain", image: "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=2400&q=85", description: "Calm morning fog in woodland" },
  { id: "river", name: "River Valley", icon: "🏞️", effect: "ocean", category: "ocean", image: "https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=2400&q=85", description: "Flowing river winding through green cliffs" },
  { id: "autumn", name: "Autumn Forest", icon: "🍂", effect: "sun", category: "sunny", image: "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=2400&q=85", description: "Warm amber foliage and crisp air" },
  { id: "rainwindow", name: "Rainy Window", icon: "🌧️", effect: "rain", category: "rain", image: "https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=2400&q=85", description: "Raindrops streaking across evening glass" },
  { id: "milkyway", name: "Milky Way", icon: "🌌", effect: "aurora", category: "night", image: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=2400&q=85", description: "Wide galactic band across a dark sky" },
  { id: "island", name: "Tropical Island", icon: "🏝️", effect: "ocean", category: "ocean", image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2400&q=85", description: "Crystal turquoise shore and warm sun" },
  { id: "countryside", name: "Green Countryside", icon: "🌿", effect: "sun", category: "sunny", image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=2400&q=85", description: "Peaceful rolling sunlit fields" },
  { id: "moonlight", name: "Moonlight Lake", icon: "🌙", effect: "aurora", category: "night", image: "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=2400&q=85", description: "Silver moonlight over tranquil waters" },
  { id: "pinksky", name: "Pink Sunset", icon: "🌇", effect: "sun", category: "sunny", image: "https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?auto=format&fit=crop&w=2400&q=85", description: "Pastel twilight clouds at dusk" },
  { id: "glacier", name: "Blue Glacier", icon: "🧊", effect: "snow", category: "snow", image: "https://images.unsplash.com/photo-1483664852095-d6cc6870702d?auto=format&fit=crop&w=2400&q=85", description: "Glacial ice ridges under arctic sky" },
  { id: "water", name: "Turquoise Water", icon: "💎", effect: "ocean", category: "ocean", image: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=2400&q=85", description: "Luminous ocean ripples from above" },
  { id: "valley", name: "Green Valley", icon: "🌄", effect: "sun", category: "sunny", image: "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=2400&q=85", description: "Sunlit mountain pass and open valley" },
  { id: "snowforest", name: "Snowy Forest", icon: "🌲", effect: "snow", category: "snow", image: "https://images.unsplash.com/photo-1457269449834-928af64c684d?auto=format&fit=crop&w=2400&q=85", description: "Fresh snow blanketing evergreen pines" },
];

export function loadWallpaperSettings(): WallpaperSettings {
  if (typeof window === "undefined") return DEFAULT_WALLPAPER_SETTINGS;
  try {
    const raw = window.localStorage.getItem(WALLPAPER_STORAGE_KEY);
    if (!raw) return DEFAULT_WALLPAPER_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_WALLPAPER_SETTINGS,
      ...parsed,
      auto: parsed.auto !== false && !parsed.custom,
    };
  } catch {
    return DEFAULT_WALLPAPER_SETTINGS;
  }
}

export function saveWallpaperSettings(next: WallpaperSettings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WALLPAPER_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent<WallpaperSettings>(WALLPAPER_SYNC_EVENT, { detail: next }));
  } catch {
    // ignore storage errors
  }
}
