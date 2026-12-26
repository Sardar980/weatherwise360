export type WeatherAtmosphere =
  | "clear-day"
  | "clear-night"
  | "partly-cloudy"
  | "overcast"
  | "fog"
  | "rain"
  | "snow"
  | "storm";

export type WeatherConditionMeta = {
  label: string;
  shortLabel: string;
  atmosphere: WeatherAtmosphere;
  emoji: string;
};

export function describeWeatherCode(code: number, isDay = 1): WeatherConditionMeta {
  if (code === 0) {
    return {
      label: isDay ? "Clear sky" : "Clear night",
      shortLabel: "Clear",
      atmosphere: isDay ? "clear-day" : "clear-night",
      emoji: isDay ? "☀️" : "🌙",
    };
  }
  if (code <= 2) {
    return {
      label: code === 1 ? "Mainly clear" : "Partly cloudy",
      shortLabel: "Partly Cloudy",
      atmosphere: "partly-cloudy",
      emoji: isDay ? "⛅" : "☁️",
    };
  }
  if (code === 3) {
    return { label: "Overcast", shortLabel: "Overcast", atmosphere: "overcast", emoji: "☁️" };
  }
  if (code <= 48) {
    return { label: "Fog & mist", shortLabel: "Foggy", atmosphere: "fog", emoji: "🌫️" };
  }
  if (code <= 57) {
    return { label: "Light drizzle", shortLabel: "Drizzle", atmosphere: "rain", emoji: "🌦️" };
  }
  if (code <= 67) {
    return { label: "Rain", shortLabel: "Rain", atmosphere: "rain", emoji: "🌧️" };
  }
  if (code <= 77) {
    return { label: "Snowfall", shortLabel: "Snow", atmosphere: "snow", emoji: "❄️" };
  }
  if (code <= 82) {
    return { label: "Rain showers", shortLabel: "Showers", atmosphere: "rain", emoji: "🌧️" };
  }
  if (code <= 86) {
    return { label: "Snow showers", shortLabel: "Snow", atmosphere: "snow", emoji: "🌨️" };
  }
  return { label: "Thunderstorm", shortLabel: "Storm", atmosphere: "storm", emoji: "⛈️" };
}

export function compassDirection(deg: number): string {
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(deg / 45) % 8];
}

export function convertTemp(celsius: number, unit: "C" | "F"): number {
  return Math.round(unit === "C" ? celsius : (celsius * 9) / 5 + 32);
}

export function describeUvIndex(uv: number): { label: string; colorClass: string; advice: string } {
  if (uv < 3) {
    return {
      label: "Low",
      colorClass: "text-emerald-300",
      advice: "Minimal sun protection needed for routine outdoor activities.",
    };
  }
  if (uv < 6) {
    return {
      label: "Moderate",
      colorClass: "text-amber-300",
      advice: "Wear sunglasses and SPF 30+ sunscreen if outdoors midday.",
    };
  }
  if (uv < 8) {
    return {
      label: "High",
      colorClass: "text-orange-300",
      advice: "Seek shade near solar noon; use sunscreen, hat, and sunglasses.",
    };
  }
  if (uv < 11) {
    return {
      label: "Very High",
      colorClass: "text-rose-300",
      advice: "Limit direct sun between 11:00 and 15:00; protective clothing strongly advised.",
    };
  }
  return {
    label: "Extreme",
    colorClass: "text-fuchsia-300",
    advice: "Avoid prolonged sun exposure; maximum UV protection required.",
  };
}

export function describeUsAqi(aqi: number | null | undefined): {
  label: string;
  colorClass: string;
  bgClass: string;
  advice: string;
} {
  if (aqi === null || aqi === undefined || !Number.isFinite(aqi)) {
    return {
      label: "Unavailable",
      colorClass: "text-slate-400",
      bgClass: "bg-slate-500/15 border-slate-400/20",
      advice: "Air quality telemetry is currently unavailable for this location.",
    };
  }
  if (aqi <= 50) {
    return {
      label: "Good",
      colorClass: "text-emerald-300",
      bgClass: "bg-emerald-500/15 border-emerald-400/30",
      advice: "Clean air. Ideal for outdoor exercise and open windows.",
    };
  }
  if (aqi <= 100) {
    return {
      label: "Moderate",
      colorClass: "text-amber-300",
      bgClass: "bg-amber-500/15 border-amber-400/30",
      advice: "Acceptable air quality; unusually sensitive individuals should monitor symptoms.",
    };
  }
  if (aqi <= 150) {
    return {
      label: "Sensitive Groups",
      colorClass: "text-orange-300",
      bgClass: "bg-orange-500/15 border-orange-400/30",
      advice: "Children, elderly, and asthma-prone individuals should limit prolonged outdoor exertion.",
    };
  }
  if (aqi <= 200) {
    return {
      label: "Unhealthy",
      colorClass: "text-rose-300",
      bgClass: "bg-rose-500/15 border-rose-400/30",
      advice: "Reduce strenuous outdoor activity; consider wearing a particulate mask.",
    };
  }
  return {
    label: "Very Unhealthy",
    colorClass: "text-fuchsia-300",
    bgClass: "bg-fuchsia-500/15 border-fuchsia-400/30",
    advice: "Avoid outdoor exertion and keep indoor air filtered if possible.",
  };
}

export function computeComfortScore(input: {
  tempC: number;
  humidity: number;
  windKmh: number;
  uv: number;
  aqi?: number | null;
  rainProb: number;
}): { score: number; label: string } {
  let score = 100;
  // Ideal temperature band 18-25°C
  if (input.tempC < 18) score -= Math.min(35, (18 - input.tempC) * 1.6);
  if (input.tempC > 25) score -= Math.min(40, (input.tempC - 25) * 2.1);
  // Ideal humidity 35-65%
  if (input.humidity > 65) score -= Math.min(18, (input.humidity - 65) * 0.55);
  if (input.humidity < 30) score -= Math.min(12, (30 - input.humidity) * 0.45);
  // Wind penalty
  if (input.windKmh > 25) score -= Math.min(18, (input.windKmh - 25) * 0.6);
  // Rain probability penalty
  if (input.rainProb > 30) score -= Math.min(20, (input.rainProb - 30) * 0.28);
  // UV penalty
  if (input.uv >= 8) score -= Math.min(10, (input.uv - 7) * 2.5);
  // AQI penalty
  if (typeof input.aqi === "number" && input.aqi > 75) {
    score -= Math.min(25, (input.aqi - 75) * 0.2);
  }
  const clamped = Math.max(5, Math.min(100, Math.round(score)));
  const label =
    clamped >= 80
      ? "Excellent"
      : clamped >= 65
      ? "Comfortable"
      : clamped >= 45
      ? "Fair"
      : "Challenging";
  return { score: clamped, label };
}

export type DetailedWeatherBundle = {
  timezone: string;
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    dew_point_2m: number;
    is_day: number;
    precipitation: number;
    rain: number;
    weather_code: number;
    cloud_cover: number;
    surface_pressure: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    apparent_temperature: number[];
    relative_humidity_2m: number[];
    precipitation_probability: number[];
    precipitation: number[];
    weather_code: number[];
    cloud_cover: number[];
    visibility: number[];
    wind_speed_10m: number[];
    wind_gusts_10m: number[];
    uv_index: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    apparent_temperature_max: number[];
    apparent_temperature_min: number[];
    sunrise: string[];
    sunset: string[];
    daylight_duration: number[];
    uv_index_max: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
    wind_gusts_10m_max: number[];
  };
  airQuality: {
    us_aqi: number | null;
    european_aqi: number | null;
    pm2_5: number | null;
    pm10: number | null;
    ozone: number | null;
    nitrogen_dioxide: number | null;
  } | null;
};

export async function fetchDetailedWeather(
  latitude: number,
  longitude: number,
  forecastDays = 16,
  signal?: AbortSignal
): Promise<DetailedWeatherBundle> {
  const weatherParams = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      "temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,is_day,precipitation,rain,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
    hourly:
      "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,precipitation,weather_code,cloud_cover,visibility,wind_speed_10m,wind_gusts_10m,uv_index",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,daylight_duration,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max",
    forecast_days: String(forecastDays),
    timezone: "auto",
  });

  const aqParams = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "us_aqi,european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide",
    timezone: "auto",
  });

  const [weatherRes, aqRes] = await Promise.all([
    fetch(`https://api.open-meteo.com/v1/forecast?${weatherParams.toString()}`, { signal }),
    fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${aqParams.toString()}`, {
      signal,
    }).catch(() => null),
  ]);

  if (!weatherRes.ok) {
    throw new Error("Live weather service is temporarily unavailable. Please retry.");
  }

  const weatherJson = await weatherRes.json();
  let airQuality: DetailedWeatherBundle["airQuality"] = null;

  if (aqRes && aqRes.ok) {
    try {
      const aqJson = await aqRes.json();
      if (aqJson.current) {
        airQuality = {
          us_aqi: aqJson.current.us_aqi ?? null,
          european_aqi: aqJson.current.european_aqi ?? null,
          pm2_5: aqJson.current.pm2_5 ?? null,
          pm10: aqJson.current.pm10 ?? null,
          ozone: aqJson.current.ozone ?? null,
          nitrogen_dioxide: aqJson.current.nitrogen_dioxide ?? null,
        };
      }
    } catch {
      airQuality = null;
    }
  }

  return {
    timezone: weatherJson.timezone || "UTC",
    current: weatherJson.current,
    hourly: weatherJson.hourly,
    daily: weatherJson.daily,
    airQuality,
  };
}

export type DerivedAlert = {
  id: string;
  title: string;
  description: string;
  severity: "critical" | "warning" | "advisory";
};

export function deriveLiveAlerts(bundle: DetailedWeatherBundle): DerivedAlert[] {
  const alerts: DerivedAlert[] = [];
  if (bundle.current.weather_code >= 95) {
    alerts.push({
      id: "storm",
      title: "Thunderstorm Warning",
      description: "Active thunderstorm conditions reported. Avoid open areas and seek indoor shelter.",
      severity: "critical",
    });
  }
  if (bundle.current.wind_gusts_10m >= 55 || bundle.current.wind_speed_10m >= 40) {
    alerts.push({
      id: "wind",
      title: "High Wind & Gust Advisory",
      description: `Winds at ${Math.round(bundle.current.wind_speed_10m)} km/h with gusts up to ${Math.round(
        bundle.current.wind_gusts_10m
      )} km/h.`,
      severity: "warning",
    });
  }
  if (bundle.current.weather_code >= 71 && bundle.current.weather_code <= 86) {
    alerts.push({
      id: "snow",
      title: "Wintry Precipitation",
      description: "Snow or icy showers reported. Allow extra travel time and dress warmly.",
      severity: "warning",
    });
  }
  const next6Rain = bundle.hourly.precipitation_probability.slice(0, 6);
  const peakRain = next6Rain.length ? Math.max(...next6Rain) : 0;
  if (peakRain >= 70) {
    alerts.push({
      id: "rain",
      title: "High Rain Probability",
      description: `Up to ${peakRain}% chance of rain over the next 6 hours. Carry an umbrella.`,
      severity: "advisory",
    });
  }
  const uvMax = bundle.daily.uv_index_max[0] ?? 0;
  if (uvMax >= 8) {
    alerts.push({
      id: "uv",
      title: "Very High UV Index",
      description: `Peak UV index reaches ${uvMax.toFixed(1)} today. Use SPF 30+ sun protection.`,
      severity: "advisory",
    });
  }
  if (bundle.airQuality?.us_aqi && bundle.airQuality.us_aqi > 150) {
    alerts.push({
      id: "aqi",
      title: "Unhealthy Air Quality",
      description: `US AQI is ${Math.round(bundle.airQuality.us_aqi)}. Limit prolonged outdoor exertion.`,
      severity: "warning",
    });
  }
  return alerts;
}
