"use client";

import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { Coords } from "@/lib/geo";

interface Props {
  center: Coords;
  onChange: (coords: Coords) => void;
}

const shopPinIcon = L.divIcon({
  className: "local-market-shop-pin",
  html: "<span style=\"display:block;font-size:34px;line-height:38px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))\">📍</span>",
  iconSize: [34, 38],
  iconAnchor: [17, 36],
});

function FollowCenter({ center }: { center: Coords }) {
  const map = useMap();

  useEffect(() => {
    map.setView([center.lat, center.lng], Math.max(map.getZoom(), 15), { animate: false });
  }, [center.lat, center.lng, map]);

  return null;
}

function TapToPlacePin({ onChange }: { onChange: Props["onChange"] }) {
  useMapEvents({
    click(event) {
      onChange({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });

  return null;
}

export default function ShopLocationMap({ center, onChange }: Props) {
  return (
    <div className="relative z-0 overflow-hidden rounded-xl border border-blue-200" style={{ height: 250 }}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={15}
        scrollWheelZoom
        style={{ height: "100%", width: "100%" }}
      >
        <FollowCenter center={center} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <TapToPlacePin onChange={onChange} />
        <Marker
          position={[center.lat, center.lng]}
          icon={shopPinIcon}
          draggable
          title="Shop location pin"
          eventHandlers={{
            dragend(event) {
              const marker = event.target as L.Marker;
              const point = marker.getLatLng();
              onChange({ lat: point.lat, lng: point.lng });
            },
          }}
        />
      </MapContainer>
    </div>
  );
}
