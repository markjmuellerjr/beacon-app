"use client";

import { MapInMockup } from "@/components/MapSection";

/** Sample Location & Beacon screen – matches app: title, notice, map, beacon section, button */
export function SampleLocationScreen() {
  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[var(--surface-primary)]">
      <h2 className="px-3 pt-3 text-sm font-bold text-[var(--text-primary-light)]">
        Location & Beacon
      </h2>
      <p className="px-3 pb-2 text-[10px] text-[var(--text-muted)]">
        Your public location is approximate for safety (~1/4 mile).
      </p>
      {/* Map area */}
      <div className="h-[140px] w-full shrink-0">
        <MapInMockup className="h-full w-full" />
      </div>
      {/* Beacon section */}
      <div className="mx-2 mt-2 rounded-lg border border-[rgba(255,159,28,0.3)] bg-white/5 p-2">
        <div className="mb-1 flex items-center gap-1.5">
          <span className="text-[var(--color-beacon-gold)]">◉</span>
          <span className="text-xs font-semibold text-[var(--text-primary-light)]">
            Create Beacon Alert
          </span>
        </div>
        <p className="mb-2 text-[10px] text-[var(--text-muted)]">
          No active beacons in this area. Creating one will notify nearby users.
        </p>
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-[var(--text-primary-light)]">
            Send beacon to nearby users
          </span>
          <div className="h-4 w-7 rounded-full bg-[var(--color-civic-teal)]" />
        </div>
      </div>
      <p className="px-3 py-1 text-[10px] text-[var(--text-muted)]">
        Near: Main St & 5th Ave
      </p>
      <button
        type="button"
        className="mx-3 mb-3 mt-1 rounded-lg bg-[var(--color-beacon-gold)] py-2 text-xs font-semibold text-[var(--text-primary-dark)]"
      >
        Next: Review
      </button>
    </div>
  );
}
