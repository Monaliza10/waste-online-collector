"use client";
import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import { divIcon, type LeafletMouseEvent } from "leaflet";
import "leaflet/dist/leaflet.css";

const arrowPinIcon = divIcon({
  className: "",
  html: '<div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-8px)"><div style="width:18px;height:18px;border-radius:9999px;background:#16a34a;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.25)"></div><div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:10px solid #16a34a;margin-top:-2px"></div></div>',
  iconSize: [18, 28],
  iconAnchor: [9, 28],
});

function LocationMarker({ onChange }: { onChange: (lat: number, lng: number) => void }) {
  const [position, setPosition] = useState<[number, number] | null>(null);
  useMapEvents({
    click(e: LeafletMouseEvent) {
      setPosition([e.latlng.lat, e.latlng.lng]);
      onChange(e.latlng.lat, e.latlng.lng);
    },
  });
  return position === null ? null : <Marker position={position} icon={arrowPinIcon} />;
}

export default function LocationPicker({ onLocationSelect }: { onLocationSelect: (lat: number, lng: number) => void }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="my-6">
        <h3 className="font-semibold mb-2">Select Waste Location</h3>
        <div className="h-[300px] w-full rounded border border-slate-200 bg-slate-100" />
        <p className="text-xs text-gray-500 mt-2">Loading map...</p>
      </div>
    );
  }

  return (
    <div className="my-6">
      <h3 className="font-semibold mb-2">Select Waste Location</h3>
      <MapContainer center={[51.505, -0.09]} zoom={13} style={{ height: "300px", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationMarker onChange={onLocationSelect} />
      </MapContainer>
      <p className="text-xs text-gray-500 mt-2">Click on the map to set the location.</p>
    </div>
  );
}
