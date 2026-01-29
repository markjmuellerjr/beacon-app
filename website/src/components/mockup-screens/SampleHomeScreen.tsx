"use client";

import { MapInMockup } from "@/components/MapSection";

/** Sample Home / Map screen – matches app layout: full map, top buttons, action bar */
export function SampleHomeScreen() {
  return (
    <div className="relative h-full w-full bg-black" style={{ height: 560 }}>
      {/* Map area – full bleed */}
      <div className="absolute inset-0 z-0">
        <MapInMockup className="h-full w-full" />
      </div>
      {/* Top-right buttons: My Data, Help */}
      <div className="absolute right-2 top-2 z-10 flex gap-1.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[rgba(20,20,20,0.9)] shadow-md">
          <span className="text-sm text-white">👤</span>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[rgba(20,20,20,0.9)] shadow-md">
          <span className="text-sm text-white">?</span>
        </div>
      </div>
      {/* Bottom action bar – rounded bar, 4 items, Beacon & Record raised */}
      <div className="absolute bottom-0 left-0 right-0 z-10 rounded-t-[20px] bg-[rgba(20,20,20,0.9)] pt-4 pb-2">
        <div className="flex items-end justify-center gap-1.5 px-2">
          {/* View Reports – secondary */}
          <div className="flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2C2C2E] text-white shadow">
              <span className="text-lg">≡</span>
            </div>
          </div>
          {/* Beacon – primary, raised */}
          <div className="flex flex-col items-center -translate-y-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FF9F1C] text-white shadow-lg">
              <span className="text-2xl">◉</span>
            </div>
            <span className="mt-1 text-[10px] font-semibold text-white/90">
              Beacon
            </span>
          </div>
          {/* Record – primary, raised */}
          <div className="flex flex-col items-center -translate-y-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FF3B30] text-white shadow-lg">
              <span className="text-2xl">▶</span>
            </div>
            <span className="mt-1 text-[10px] font-semibold text-white/90">
              Record
            </span>
          </div>
          {/* Upload – secondary */}
          <div className="flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2C2C2E] text-white shadow">
              <span className="text-lg">↑</span>
            </div>
          </div>
        </div>
        <p className="mt-1 text-center text-[10px] text-white/60">
          Long-press any button for help
        </p>
      </div>
    </div>
  );
}
