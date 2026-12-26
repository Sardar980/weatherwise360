# WeatherWise 360 — World Geography Data Reference

The 3D World Geography & Earth Explorer (`src/lib/geography.ts`, `src/components/GlobeWeather.tsx`, `src/components/WorldDetail3D.tsx`) combines live Open-Meteo weather, Natural Earth vector boundaries, NASA Blue Marble + Earth Topology shading, and a verified structured natural-wonders dataset.

## Dataset Coverage (`WORLD_GEOGRAPHY_FEATURES`)
- **Northern Pakistan Priority Highlights (17 entries):**
  - **Mountains:** K2 (8,611 m), Nanga Parbat (8,126 m), Gasherbrum I (8,080 m), Broad Peak (8,051 m), Gasherbrum II (8,035 m), Rakaposhi (7,788 m), Tirich Mir (7,708 m), Hunza Valley & Passu Cones (6,106 m).
  - **Lakes:** Attabad Lake (2,559 m), Lake Saif-ul-Malook (3,224 m).
  - **Dams & Reservoirs:** Tarbela Dam (`Operational`), Mangla Dam (`Operational`), Warsak Dam (`Operational`), Diamer-Bhasha Dam (`Under Construction`), Mohmand Dam (`Under Construction`), Kalabagh Dam Site (`Proposed`).
  - **Islands, Seas, Rivers & Waterfalls:** Astola Island, Arabian Sea, Indus River (3,180 km), Manthokha Waterfall (~55 m).
- **Global Mountains:** Mount Everest, Mont Blanc, Matterhorn, Aconcagua, Denali, Mount Elbert, Mount Kilimanjaro, Jebel Toubkal, Mount Fuji.
- **Global Islands:** Greenland, Iceland, Madagascar, Borneo, Sri Lanka, Maldives Archipelago, Honshu.
- **Five Oceans & Major Seas:** Pacific, Atlantic, Indian, Southern, Arctic, Arabian Sea, Mediterranean Sea, Red Sea.
- **World Lakes:** Lake Baikal, Caspian Sea, Lake Superior, Lake Victoria, Lake Tanganyika, Lake Geneva.
- **Global Dams & Reservoirs:** Three Gorges Dam, Itaipu Dam, Hoover Dam & Lake Mead, Aswan High Dam & Lake Nasser, Grand Ethiopian Renaissance Dam (all verified `Operational`).
- **World Rivers & Waterfalls:** Indus, Nile, Amazon, Yangtze; Angel Falls, Victoria Falls, Niagara Falls, Manthokha Waterfall.
- **3D Vector Paths (`WORLD_GEO_PATHS`):** Karakoram, Himalayas, Hindu Kush, European Alps, Andes Cordillera, Indus River, Nile River, Amazon River.

## Data Integrity Policy
- Every dam explicitly displays its verified status (`Operational`, `Under Construction`, or `Proposed`).
- Only verified attributes (elevation, surface area, depth, hydropower capacity, length) are populated; unavailable attributes are omitted or labeled unavailable rather than fabricated.
