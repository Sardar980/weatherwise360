import { NextResponse } from "next/server";

type WeatherSnapshotPayload = {
  cityLabel: string;
  timezone: string;
  temperatureC: number;
  feelsLikeC: number;
  condition: string;
  humidity: number;
  windKmh: number;
  gustsKmh: number;
  pressureHpa: number;
  uvMax: number;
  rainProbToday: number;
  rainMmToday: number;
  usAqi: number | null;
  visibilityKm: string | null;
  alerts: Array<{ title: string; description: string; severity: string }>;
  nextDays: Array<{
    date: string;
    maxC: number;
    minC: number;
    rainProb: number;
    condition: string;
  }>;
};

type RequestBody = {
  message?: string;
  weather?: WeatherSnapshotPayload;
  history?: Array<{ role: "user" | "assistant"; text: string }>;
};

function buildDeterministicReply(message: string, w: WeatherSnapshotPayload): string {
  const q = message.toLowerCase();
  const temp = Math.round(w.temperatureC);
  const feels = Math.round(w.feelsLikeC);
  const lines: string[] = [];

  // Clothing / dressing advice
  if (/wear|cloth|outfit|jacket|coat|dress|shoe|umbrella|carry/.test(q)) {
    lines.push(`**Clothing & Preparation for ${w.cityLabel} (${temp}°C, feels like ${feels}°C, ${w.condition}):**`);
    if (feels <= 5) {
      lines.push("- Wear a heavy insulated coat, thermal base layer, gloves, and warm footwear.");
    } else if (feels <= 14) {
      lines.push("- Dress in layers: a warm jacket or fleece over a long-sleeve top works well.");
    } else if (feels <= 23) {
      lines.push("- Light, comfortable layers (breathable shirt + optional light overshirt for evening cooling).");
    } else if (feels <= 31) {
      lines.push("- Light, breathable cotton or linen clothing; stay hydrated.");
    } else {
      lines.push("- Ultra-light, loose breathable fabrics, sun hat, and regular hydration.");
    }

    if (w.rainProbToday >= 40 || w.rainMmToday > 0.2) {
      lines.push(`- **Rain gear:** ${w.rainProbToday}% rain probability (${w.rainMmToday.toFixed(1)} mm expected) — carry a compact umbrella or waterproof shell.`);
    } else {
      lines.push(`- **Rain gear:** Low rain risk today (${w.rainProbToday}%), umbrella likely unnecessary.`);
    }

    if (w.uvMax >= 6) {
      lines.push(`- **Sun protection:** Peak UV reaches ${w.uvMax.toFixed(1)} — sunglasses and SPF 30+ sunscreen are recommended.`);
    }
    if (w.windKmh >= 25 || w.gustsKmh >= 38) {
      lines.push(`- **Wind:** Breezy at ${Math.round(w.windKmh)} km/h (gusts ${Math.round(w.gustsKmh)} km/h) — a wind-resistant outer layer helps.`);
    }
    return lines.join("\n");
  }

  // Alerts & safety
  if (/alert|safe|danger|warning|storm|hazard|risk/.test(q)) {
    lines.push(`**Safety & Alerts Briefing for ${w.cityLabel}:**`);
    if (w.alerts.length > 0) {
      for (const a of w.alerts) {
        lines.push(`- **[${a.severity.toUpperCase()}] ${a.title}:** ${a.description}`);
      }
    } else {
      lines.push("- No severe weather threshold alerts are currently active.");
    }
    if (w.usAqi !== null) {
      lines.push(
        `- **Air Quality:** US AQI is ${Math.round(w.usAqi)} (${
          w.usAqi <= 50 ? "Good" : w.usAqi <= 100 ? "Moderate" : "Elevated — consider limiting heavy outdoor exertion"
        }).`
      );
    }
    lines.push(
      `- **Wind & Visibility:** Wind ${Math.round(w.windKmh)} km/h (gusts ${Math.round(w.gustsKmh)} km/h)${
        w.visibilityKm ? `, visibility ~${w.visibilityKm} km` : ""
      }.`
    );
    return lines.join("\n");
  }

  // Outdoor activity / running / sports / picnic / travel
  if (/outdoor|run|walk|jog|cycle|hike|picnic|sport|outside|best time|plan|travel/.test(q)) {
    const goodOutdoor =
      w.alerts.length === 0 &&
      w.rainProbToday < 50 &&
      w.windKmh < 32 &&
      (w.usAqi === null || w.usAqi <= 100) &&
      feels >= 8 &&
      feels <= 32;

    lines.push(
      `**Outdoor Activity Outlook for ${w.cityLabel}:** ${
        goodOutdoor ? "Generally favorable right now." : "Use caution or choose indoor alternatives."
      }`
    );
    lines.push(
      `- Current conditions: ${temp}°C (feels like ${feels}°C), ${w.condition}, humidity ${Math.round(
        w.humidity
      )}%, wind ${Math.round(w.windKmh)} km/h.`
    );
    if (w.rainProbToday >= 50) {
      lines.push(`- Rain chance is ${w.rainProbToday}% — schedule short trips or keep indoor backup plans.`);
    }
    if (w.uvMax >= 7) {
      lines.push(`- Peak UV is ${w.uvMax.toFixed(1)} — morning or late afternoon is much safer than midday sun.`);
    }
    if (w.usAqi !== null && w.usAqi > 100) {
      lines.push(`- US AQI is elevated at ${Math.round(w.usAqi)} — avoid intense outdoor cardio.`);
    }
    if (goodOutdoor) {
      lines.push("- Suggested activities: brisk walking, jogging, park visits, outdoor photography, or light cycling.");
    }
    return lines.join("\n");
  }

  // 7-day / weekly forecast summary
  if (/week|7-day|7 day|tomorrow|forecast|upcoming|trend|days/.test(q)) {
    lines.push(`**Upcoming Forecast Summary for ${w.cityLabel} (${w.timezone}):**`);
    for (const d of w.nextDays.slice(0, 5)) {
      lines.push(
        `- **${d.date}:** ${d.condition} · High ${Math.round(d.maxC)}°C / Low ${Math.round(
          d.minC
        )}°C · ${d.rainProb}% rain chance`
      );
    }
    const wettest = [...w.nextDays].sort((a, b) => b.rainProb - a.rainProb)[0];
    if (wettest && wettest.rainProb >= 40) {
      lines.push(
        `- Watch **${wettest.date}** for the highest rain likelihood (${wettest.rainProb}%).`
      );
    }
    return lines.join("\n");
  }

  // Air quality / UV specific
  if (/aqi|air|pollut|uv|sun|humid|pressure|wind/.test(q)) {
    lines.push(`**Atmospheric Telemetry Breakdown for ${w.cityLabel}:**`);
    lines.push(`- **Temperature:** ${temp}°C (Feels like ${feels}°C) · Humidity ${Math.round(w.humidity)}%`);
    lines.push(`- **Wind:** ${Math.round(w.windKmh)} km/h with gusts up to ${Math.round(w.gustsKmh)} km/h`);
    lines.push(`- **Pressure:** ${Math.round(w.pressureHpa)} hPa · Peak UV: ${w.uvMax.toFixed(1)}`);
    lines.push(
      `- **Air Quality (US AQI):** ${
        w.usAqi !== null ? `${Math.round(w.usAqi)}` : "Currently unavailable"
      }`
    );
    return lines.join("\n");
  }

  // General live briefing
  lines.push(`**Live Weather Briefing — ${w.cityLabel}:**`);
  lines.push(
    `- Right now it is **${temp}°C** (feels like **${feels}°C**) with **${w.condition}**.`
  );
  lines.push(
    `- Rain probability today is **${w.rainProbToday}%** (${w.rainMmToday.toFixed(
      1
    )} mm), humidity **${Math.round(w.humidity)}%**, and wind **${Math.round(
      w.windKmh
    )} km/h** (gusts ${Math.round(w.gustsKmh)} km/h).`
  );
  lines.push(
    `- Peak UV Index: **${w.uvMax.toFixed(1)}**${
      w.usAqi !== null ? ` · US AQI: **${Math.round(w.usAqi)}**` : ""
    }.`
  );
  if (w.alerts.length > 0) {
    lines.push(`- Active advisories: ${w.alerts.map((a) => a.title).join(", ")}.`);
  }
  lines.push(
    `- Ask me about **what to wear**, **outdoor activities**, **safety alerts**, or the **7-day forecast** for tailored guidance.`
  );
  return lines.join("\n");
}

async function tryCompareCitiesReply(message: string): Promise<string | null> {
  const match = message.match(
    /compare\s+([a-zA-Z\s-]{2,32}?)\s+(?:and|vs\.?|versus|with|to)\s+([a-zA-Z\s-]{2,32})/i
  );
  if (!match) return null;
  const cityA = match[1].trim();
  const cityB = match[2].trim().replace(/[?.!]+$/, "");
  if (!cityA || !cityB) return null;

  try {
    const [geoARes, geoBRes] = await Promise.all([
      fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          cityA
        )}&count=1&language=en&format=json`
      ),
      fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          cityB
        )}&count=1&language=en&format=json`
      ),
    ]);
    const [geoAJson, geoBJson] = await Promise.all([geoARes.json(), geoBRes.json()]);
    const locA = geoAJson?.results?.[0];
    const locB = geoBJson?.results?.[0];
    if (!locA || !locB) return null;

    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${locA.latitude},${locB.latitude}&longitude=${locA.longitude},${locB.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&timezone=auto`
    );
    if (!wxRes.ok) return null;
    const wxList = await wxRes.json();
    const list = Array.isArray(wxList) ? wxList : [wxList];
    if (list.length < 2) return null;

    const a = list[0]?.current;
    const b = list[1]?.current;
    const tempA = Math.round(Number(a?.temperature_2m ?? 0));
    const tempB = Math.round(Number(b?.temperature_2m ?? 0));
    const diff = Math.abs(tempA - tempB);
    const warmer = tempA >= tempB ? locA.name : locB.name;

    return [
      `**Live City Comparison — ${locA.name} (${locA.country || ""}) vs ${locB.name} (${locB.country || ""}):**`,
      `- **${locA.name}:** ${tempA}°C · Humidity ${Math.round(Number(a?.relative_humidity_2m ?? 0))}% · Wind ${Math.round(Number(a?.wind_speed_10m ?? 0))} km/h · Precip ${Number(a?.precipitation ?? 0)} mm`,
      `- **${locB.name}:** ${tempB}°C · Humidity ${Math.round(Number(b?.relative_humidity_2m ?? 0))}% · Wind ${Math.round(Number(b?.wind_speed_10m ?? 0))} km/h · Precip ${Number(b?.precipitation ?? 0)} mm`,
      `- **Summary:** ${warmer} is currently **${diff}°C warmer**. Open \`/compare\` for full 7-day charts.`,
    ].join("\n");
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RequestBody;
    const message = (body.message || "").trim();
    const weather = body.weather;

    if (!message) {
      return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
    }
    if (!weather) {
      return NextResponse.json(
        { error: "Live weather context is not loaded yet. Please wait a moment and retry." },
        { status: 400 }
      );
    }

    const systemContext = `You are the WeatherWise 360 Weather Assistant. Answer concisely and accurately using ONLY the live weather data provided below. Give practical clothing, outdoor activity, and safety guidance.
Live weather for ${weather.cityLabel} (${weather.timezone}):
- Current: ${weather.temperatureC}°C (feels like ${weather.feelsLikeC}°C), ${weather.condition}
- Humidity: ${weather.humidity}%, Wind: ${weather.windKmh} km/h (gusts ${weather.gustsKmh} km/h), Pressure: ${weather.pressureHpa} hPa
- Rain today: ${weather.rainProbToday}% (${weather.rainMmToday} mm), UV Max: ${weather.uvMax}
- US AQI: ${weather.usAqi ?? "Unavailable"}, Visibility: ${weather.visibilityKm ?? "Unavailable"} km
- Active alerts: ${weather.alerts.length ? weather.alerts.map((a) => `${a.title}: ${a.description}`).join("; ") : "None"}
- Next 5 days: ${weather.nextDays.slice(0, 5).map((d) => `${d.date}: ${d.condition} ${d.minC}-${d.maxC}°C (${d.rainProb}% rain)`).join(" | ")}`;

    // 1. Live Google Gemini API if configured on server
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemContext }] },
            contents: [
              ...(body.history || []).slice(-6).map((m) => ({
                role: m.role === "assistant" ? "model" : "user",
                parts: [{ text: m.text }],
              })),
              { role: "user", parts: [{ text: message }] },
            ],
          }),
        }
      );

      if (geminiRes.ok) {
        const geminiJson = await geminiRes.json();
        const text = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === "string" && text.trim()) {
          return NextResponse.json({
            mode: "ai",
            provider: "Google Gemini",
            reply: text.trim(),
          });
        }
      }
    }

    // 2. Live OpenAI API if configured on server
    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
      const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemContext },
            ...(body.history || []).slice(-6).map((m) => ({
              role: m.role,
              content: m.text,
            })),
            { role: "user", content: message },
          ],
          temperature: 0.4,
        }),
      });

      if (openaiRes.ok) {
        const openaiJson = await openaiRes.json();
        const text = openaiJson?.choices?.[0]?.message?.content;
        if (typeof text === "string" && text.trim()) {
          return NextResponse.json({
            mode: "ai",
            provider: "OpenAI",
            reply: text.trim(),
          });
        }
      }
    }

    // 3. Honest deterministic fallback grounded in real live Open-Meteo telemetry
    const comparisonReply = await tryCompareCitiesReply(message);
    return NextResponse.json({
      mode: "rule-based",
      provider: "WeatherWise Deterministic Weather Engine",
      reply: comparisonReply || buildDeterministicReply(message, weather),
    });
  } catch {
    return NextResponse.json(
      { error: "Assistant encountered an error while processing your request." },
      { status: 500 }
    );
  }
}
