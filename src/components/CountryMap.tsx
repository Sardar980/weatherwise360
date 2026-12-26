"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, GeoJSON, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import type { GeoJsonObject } from "geojson";

export type CountryMapPlace = {
  name: string;
  lat: number;
  lng: number;
  detail?: string;
  kind?: string;
};

export type MapFocusTarget = {
  lat: number;
  lng: number;
  zoom: number;
  nonce: number;
};

function markerColor(kind?: string): string {
  switch (kind) {
    case "abbottabad":
      return "#f59e0b";
    case "mountain":
      return "#fb923c";
    case "dam":
      return "#a855f7";
    case "island":
    case "ocean":
    case "lake":
      return "#22d3ee";
    case "region":
      return "#10b981";
    default:
      return "#38bdf8";
  }
}

function createPinIcon(kind: string | undefined, isSelected: boolean) {
  const color = markerColor(kind);
  const size = isSelected ? 18 : 13;
  const ring = isSelected ? "0 0 0 4px rgba(251,191,36,0.45)" : "0 2px 6px rgba(0,0,0,0.55)";
  return L.divIcon({
    className: "ww-leaflet-pin",
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2px solid #ffffff;box-shadow:${ring};"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function MapController({
  countryFeature,
  activeRegionFeature,
  center,
  focusTarget,
  zoomCommand,
  resetNonce,
}: {
  countryFeature?: GeoJsonObject | null;
  activeRegionFeature?: GeoJsonObject | null;
  center: [number, number];
  focusTarget?: MapFocusTarget | null;
  zoomCommand?: { delta: number; nonce: number } | null;
  resetNonce: number;
}) {
  const map = useMap();

  // Fit country or province outline when loaded or reset
  useEffect(() => {
    const targetOutline = activeRegionFeature || countryFeature;
    if (targetOutline) {
      try {
        const layer = L.geoJSON(targetOutline);
        const bounds = layer.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [28, 28], maxZoom: activeRegionFeature ? 9 : 6 });
          return;
        }
      } catch {
        // Fallback to center
      }
    }
    map.setView(center, 5);
  }, [map, countryFeature, activeRegionFeature, center, resetNonce]);

  // Smooth zoom/flyTo specific city, Abbottabad, or landmark
  useEffect(() => {
    if (!focusTarget) return;
    map.flyTo([focusTarget.lat, focusTarget.lng], focusTarget.zoom, {
      duration: 1.05,
      easeLinearity: 0.25,
    });
  }, [map, focusTarget]);

  // External +/- zoom toolbar controls
  useEffect(() => {
    if (!zoomCommand || zoomCommand.nonce === 0) return;
    const nextZoom = Math.max(2, Math.min(17, map.getZoom() + zoomCommand.delta));
    map.setZoom(nextZoom);
  }, [map, zoomCommand]);

  return null;
}

export default function CountryMap({
  countryFeature,
  provinceFeatures = [],
  activeRegionFeature,
  center,
  places = [],
  selectedName,
  focusTarget,
  zoomCommand,
  resetNonce = 0,
  title,
  onSelectPlace,
}: {
  countryFeature?: GeoJsonObject | null;
  provinceFeatures?: GeoJsonObject[];
  activeRegionFeature?: GeoJsonObject | null;
  center: [number, number];
  places?: CountryMapPlace[];
  selectedName?: string | null;
  focusTarget?: MapFocusTarget | null;
  zoomCommand?: { delta: number; nonce: number } | null;
  resetNonce?: number;
  title: string;
  onSelectPlace?: (place: CountryMapPlace) => void;
}) {
  return (
    <div className="h-[58vh] min-h-[380px] w-full overflow-hidden rounded-2xl border border-cyan-400/25 sm:h-[68vh] sm:min-h-[540px]">
      <MapContainer center={center} zoom={5} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapController
          countryFeature={countryFeature}
          activeRegionFeature={activeRegionFeature}
          center={center}
          focusTarget={focusTarget}
          zoomCommand={zoomCommand}
          resetNonce={resetNonce}
        />

        {/* Complete Country Outline */}
        {countryFeature && (
          <GeoJSON
            key={`country-${title}`}
            data={countryFeature}
            style={{
              color: "#10b981",
              weight: 3,
              fillColor: "#0891b2",
              fillOpacity: 0.08,
            }}
          />
        )}

        {/* Province / State Administrative Boundaries */}
        {provinceFeatures.map((prov, idx) => (
          <GeoJSON
            key={`prov-${title}-${idx}`}
            data={prov}
            style={{
              color: "#38bdf8",
              weight: 1.4,
              dashArray: "4 4",
              fillColor: "#0ea5e9",
              fillOpacity: 0.04,
            }}
          />
        ))}

        {/* Highlighted Selected Province */}
        {activeRegionFeature && (
          <GeoJSON
            key={`active-region-${selectedName || title}`}
            data={activeRegionFeature}
            style={{
              color: "#fbbf24",
              weight: 3,
              fillColor: "#f59e0b",
              fillOpacity: 0.14,
            }}
          />
        )}

        {/* Interactive City, Landmark & Abbottabad Markers */}
        {places.map((p) => {
          const isSelected = selectedName === p.name;
          return (
            <Marker
              key={`${p.name}-${p.lat}-${p.lng}`}
              position={[p.lat, p.lng]}
              icon={createPinIcon(p.kind, isSelected)}
              eventHandlers={{
                click: () => onSelectPlace?.(p),
              }}
            >
              <Popup>
                <div style={{ minWidth: 160 }}>
                  <strong style={{ fontSize: 13 }}>{p.name}</strong>
                  {p.detail ? (
                    <div style={{ marginTop: 4, fontSize: 11, color: "#334155" }}>{p.detail}</div>
                  ) : null}
                  <div style={{ marginTop: 4, fontSize: 10, color: "#64748b" }}>
                    {p.lat.toFixed(4)}°, {p.lng.toFixed(4)}°
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
