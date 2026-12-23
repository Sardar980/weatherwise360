"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, GeoJSON, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";

type Place = { name: string; lat: number; lng: number; detail?: string };

function FitView({ feature, center }: { feature?: any; center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    if (feature) {
      try {
        const layer = L.geoJSON(feature);
        const bounds = layer.getBounds();
        if (bounds.isValid()) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 8 });
        else map.setView(center, 5);
      } catch { map.setView(center, 5); }
    } else {
      map.setView(center, 5);
    }
  }, [map, feature, center]);
  return null;
}

export default function CountryMap({
  feature, center, places = [], title
}: {
  feature?: any;
  center: [number, number];
  places?: Place[];
  title: string;
}) {
  return (
    <div className="h-[68vh] min-h-[520px] w-full overflow-hidden rounded-2xl border border-cyan-400/20 sm:h-[calc(100vh-190px)] sm:min-h-[650px]">
      <MapContainer center={center} zoom={5} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitView feature={feature} center={center} />
        {feature && <GeoJSON key={title} data={feature} style={{
          color: "#22d3ee", weight: 2, fillColor: "#0891b2", fillOpacity: 0.12
        }} />}
        {places.map((p) => (
          <Marker key={`${p.name}-${p.lat}`} position={[p.lat, p.lng]}>
            <Popup><strong>{p.name}</strong>{p.detail ? <><br />{p.detail}</> : null}</Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
