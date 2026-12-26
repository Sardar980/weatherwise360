export type WallpaperCategory =
  | "all"
  | "pakistan"
  | "mountains"
  | "snow"
  | "rain"
  | "clouds"
  | "oceans"
  | "lakes"
  | "forests"
  | "sunrise"
  | "deserts"
  | "space"
  | "seasonal";

export type WallpaperScene = {
  id: string;
  name: string;
  icon: string;
  effect: "sun" | "rain" | "snow" | "aurora" | "ocean" | "storm";
  category: Exclude<WallpaperCategory, "all">;
  image: string;
  description: string;
  location?: string;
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

export const WALLPAPER_CATEGORIES: { id: WallpaperCategory; label: string }[] = [
  { id: "all", label: "All Scenes" },
  { id: "pakistan", label: "Northern Pakistan" },
  { id: "mountains", label: "Mountains" },
  { id: "snow", label: "Snow & Winter" },
  { id: "rain", label: "Rain & Storms" },
  { id: "clouds", label: "Clouds" },
  { id: "oceans", label: "Oceans & Beaches" },
  { id: "lakes", label: "Lakes & Rivers" },
  { id: "forests", label: "Forests" },
  { id: "sunrise", label: "Sunrise & Sunset" },
  { id: "deserts", label: "Deserts" },
  { id: "space", label: "Space & Astronomy" },
  { id: "seasonal", label: "Seasonal" },
];

export const WALLPAPER_SCENES: WallpaperScene[] = [
  // Northern Pakistan Landscapes
  { id: "hunza", name: "Hunza Valley Peaks", icon: "🏔️", effect: "snow", category: "pakistan", location: "Gilgit-Baltistan, Pakistan", image: "https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=2400&q=85", description: "Majestic Karakoram summits towering over Hunza Valley" },
  { id: "karakoram-night", name: "Karakoram Starlight", icon: "🌌", effect: "aurora", category: "pakistan", location: "Skardu & Baltoro, Pakistan", image: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2400&q=85", description: "High-altitude Karakoram peaks beneath crystal alpine skies" },
  { id: "fairy-meadows", name: "Nanga Parbat Horizon", icon: "⛰️", effect: "snow", category: "pakistan", location: "Diamer, Northern Pakistan", image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2400&q=85", description: "Dramatic Himalayan ridges inspired by Northern Pakistan" },
  { id: "attabad-lake", name: "Glacial Mountain Lake", icon: "🏞️", effect: "ocean", category: "pakistan", location: "Gojal & Kaghan, Pakistan", image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2400&q=85", description: "Mirror-still glacial waters reflecting steep northern ranges" },

  // Mountains
  { id: "mountain", name: "Alpine Escape", icon: "🏔️", effect: "snow", category: "mountains", image: "https://images.unsplash.com/photo-1491555103944-7c647fd857e6?auto=format&fit=crop&w=2400&q=85", description: "Cinematic high-altitude Alpine ridges" },
  { id: "everest-ridge", name: "Himalayan Summit", icon: "🏔️", effect: "snow", category: "mountains", image: "https://images.unsplash.com/photo-1486911278844-a81c5267e227?auto=format&fit=crop&w=2400&q=85", description: "Snow-dusted Himalayan giants above the clouds" },
  { id: "valley", name: "Green Mountain Valley", icon: "🌄", effect: "sun", category: "mountains", image: "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=2400&q=85", description: "Sunlit mountain pass and open valley" },

  // Snow & Winter
  { id: "snow", name: "Alpine Snowfall", icon: "❄️", effect: "snow", category: "snow", image: "https://images.unsplash.com/photo-1418985991508-e47386d96a71?auto=format&fit=crop&w=2400&q=90", description: "Snowy mountain landscape in crisp winter air" },
  { id: "glacier", name: "Blue Glacier", icon: "🧊", effect: "snow", category: "snow", image: "https://images.unsplash.com/photo-1483664852095-d6cc6870702d?auto=format&fit=crop&w=2400&q=85", description: "Glacial ice ridges under arctic sky" },
  { id: "snowforest", name: "Snowy Pine Forest", icon: "🌲", effect: "snow", category: "snow", image: "https://images.unsplash.com/photo-1457269449834-928af64c684d?auto=format&fit=crop&w=2400&q=85", description: "Fresh winter snow blanketing evergreen pines" },

  // Rain & Storms
  { id: "rainy", name: "Rainy City", icon: "🌧️", effect: "rain", category: "rain", image: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=2400&q=90", description: "A cinematic metropolis under steady evening rain" },
  { id: "storm", name: "Thunderstorm Front", icon: "⛈️", effect: "storm", category: "rain", image: "https://images.unsplash.com/photo-1500673922987-e212871fec22?auto=format&fit=crop&w=2400&q=90", description: "Dramatic storm clouds and electric skies" },
  { id: "rainwindow", name: "Rainy Glass", icon: "🌧️", effect: "rain", category: "rain", image: "https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=2400&q=85", description: "Raindrops streaking across evening glass" },

  // Clouds
  { id: "clouds", name: "Cloud Kingdom", icon: "☁️", effect: "aurora", category: "clouds", image: "https://images.unsplash.com/photo-1499346030926-9a72daac6c63?auto=format&fit=crop&w=2400&q=85", description: "Towering atmospheric cumulus formations" },
  { id: "mistforest", name: "Misty Cloud Forest", icon: "🌫️", effect: "rain", category: "clouds", image: "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=2400&q=85", description: "Low stratus fog drifting across woodland canopies" },

  // Oceans & Beaches
  { id: "ocean", name: "Deep Ocean", icon: "🌊", effect: "ocean", category: "oceans", image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=2400&q=90", description: "Immersive ocean swells and coastal breeze" },
  { id: "coast", name: "Coastal Escape", icon: "⛱️", effect: "ocean", category: "oceans", image: "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=2400&q=85", description: "Peaceful turquoise coastline and calm tides" },
  { id: "island", name: "Tropical Island", icon: "🏝️", effect: "ocean", category: "oceans", image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2400&q=85", description: "Crystal tropical waters and warm sunlight" },
  { id: "water", name: "Turquoise Sea", icon: "💎", effect: "ocean", category: "oceans", image: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=2400&q=85", description: "Luminous ocean ripples from above" },

  // Lakes & Rivers
  { id: "lake", name: "Mirror Lake", icon: "🏞️", effect: "ocean", category: "lakes", image: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=2400&q=85", description: "Serene emerald lake framed by sunlit mountains" },
  { id: "river", name: "River Valley", icon: "🏞️", effect: "ocean", category: "lakes", image: "https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=2400&q=85", description: "Flowing river winding through green cliffs" },
  { id: "waterfall", name: "Forest Waterfall", icon: "💧", effect: "rain", category: "lakes", image: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=2400&q=85", description: "Refreshing mist over a cascading waterfall" },

  // Forests
  { id: "forest", name: "Emerald Forest", icon: "🌲", effect: "ocean", category: "forests", image: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=2400&q=90", description: "Deep green evergreen woodland atmosphere" },
  { id: "countryside", name: "Green Countryside", icon: "🌿", effect: "sun", category: "forests", image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=2400&q=85", description: "Peaceful rolling sunlit fields and meadows" },

  // Sunrise & Sunset
  { id: "sunny", name: "Sunny Horizon", icon: "☀️", effect: "sun", category: "sunrise", image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=2400&q=90", description: "Golden sunlight and open atmospheric skies" },
  { id: "dawn", name: "Golden Dawn", icon: "🌅", effect: "sun", category: "sunrise", image: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=2400&q=90", description: "Warm sunrise light across a quiet horizon" },
  { id: "pinksky", name: "Twilight Sunset", icon: "🌇", effect: "sun", category: "sunrise", image: "https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?auto=format&fit=crop&w=2400&q=85", description: "Pastel dusk clouds glowing at sunset" },

  // Deserts
  { id: "desert", name: "Golden Desert Dunes", icon: "🏜️", effect: "sun", category: "deserts", image: "https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=2400&q=85", description: "Warm sunlit sand dunes sculpted by desert winds" },

  // Space & Astronomy
  { id: "aurora", name: "Aurora Borealis", icon: "🌌", effect: "aurora", category: "space", image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=2400&q=90", description: "Northern lights illuminating an arctic night sky" },
  { id: "earth-orbit", name: "Earth From Orbit", icon: "🛰️", effect: "aurora", category: "space", image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=2400&q=85", description: "Planet Earth illuminated from low orbit" },
  { id: "milkyway", name: "Milky Way Galaxy", icon: "🌠", effect: "aurora", category: "space", image: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=2400&q=85", description: "Deep cosmic starfield across a dark mountain sky" },
  { id: "moonlight", name: "Moonlight Lake", icon: "🌙", effect: "aurora", category: "space", image: "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=2400&q=85", description: "Silver moonlight over tranquil night waters" },

  // Seasonal Landscapes
  { id: "flowers", name: "Spring Blossoms", icon: "🌸", effect: "sun", category: "seasonal", image: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=2400&q=85", description: "Vibrant spring blooms under clear skies" },
  { id: "autumn", name: "Autumn Foliage", icon: "🍂", effect: "sun", category: "seasonal", image: "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=2400&q=85", description: "Warm amber autumn leaves and crisp forest air" },
  { id: "citynight", name: "Metropolitan Night", icon: "🌃", effect: "aurora", category: "seasonal", image: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=2400&q=90", description: "City skyline glowing under cool night air" },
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
