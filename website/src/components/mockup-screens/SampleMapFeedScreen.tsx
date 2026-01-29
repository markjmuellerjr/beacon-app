"use client";

import { MapInMockup } from "@/components/MapSection";

/** Sample Nearby Incidents / Map Feed – matches app: map top, list below with cards */
export function SampleMapFeedScreen() {
  const sample = [
    {
      category: "checkpoint",
      summary: "Vehicle stop at Main & 5th.",
      dist: "0.2 mi",
    },
    {
      category: "detention",
      summary: "Pedestrian stop near park.",
      dist: "0.5 mi",
    },
  ];
  return (
    <div className="flex h-full w-full flex-col bg-[var(--surface-primary)]" style={{ minHeight: 560 }}>
      {/* Map – top half: fixed height so Leaflet gets a real size */}
      <div className="w-full shrink-0" style={{ height: 280 }}>
        <MapInMockup className="h-full w-full" />
      </div>
      {/* List container */}
      <div className="flex-1 overflow-y-auto p-2">
        <h2 className="mb-2 text-sm font-semibold text-[var(--text-primary-light)]">
          Nearby Reports
        </h2>
        {sample.map((item, i) => (
          <div
            key={i}
            className="mb-2 rounded-lg border border-[var(--text-muted)]/40 bg-[var(--surface-primary)] p-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary-light)]">
                {item.category}
              </span>
              <span className="text-[10px] font-semibold text-[#FF9F1C]">
                {item.dist}
              </span>
            </div>
            <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
              {item.summary}
            </p>
            <p className="mt-0.5 text-[9px] text-[var(--text-muted)]">
              Jan 15, 2025
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
