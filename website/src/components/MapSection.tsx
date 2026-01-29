"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Leaflet CSS (required for markers/popups)
import "leaflet/dist/leaflet.css";

const MapContainer = dynamic(
  () => import("react-leaflet").then((m) => m.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import("react-leaflet").then((m) => m.TileLayer),
  { ssr: false }
);
const Circle = dynamic(
  () => import("react-leaflet").then((m) => m.Circle),
  { ssr: false }
);
const CircleMarker = dynamic(
  () => import("react-leaflet").then((m) => m.CircleMarker),
  { ssr: false }
);

// San Francisco center (same as app default)
const CENTER: [number, number] = [37.7749, -122.4194];
const BEACON_CENTER: [number, number] = [37.776, -122.418];
const ZOOM = 14;

/** Map that fills its container – for use inside iPhone mockups */
export function MapInMockup({ className = "h-full w-full" }: { className?: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className={`bg-[#0a1628] ${className}`} style={{ minHeight: 120 }} aria-hidden>
        <div className="flex h-full min-h-[80px] items-center justify-center text-[10px] text-[var(--text-muted)]">
          …
        </div>
      </div>
    );
  }

  return (
    <div
      className={`[&_.leaflet-container]:h-full [&_.leaflet-container]:w-full [&_.leaflet-container]:rounded-none ${className}`}
      style={{ height: "100%", width: "100%", minHeight: 120 }}
    >
      <MapContainer
        center={CENTER}
        zoom={ZOOM}
        className="h-full w-full"
        style={{ background: "#0F1F2E", height: "100%", width: "100%", minHeight: 120 }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        <Circle
          center={BEACON_CENTER}
          radius={100}
          pathOptions={{
            fillColor: "rgba(255, 159, 28, 0.15)",
            fillOpacity: 1,
            color: "rgba(255, 159, 28, 0.6)",
            weight: 2,
          }}
        />
        <CircleMarker
          center={BEACON_CENTER}
          radius={6}
          pathOptions={{
            fillColor: "#F2B705",
            fillOpacity: 1,
            color: "#F2B705",
            weight: 2,
          }}
        />
      </MapContainer>
    </div>
  );
}
