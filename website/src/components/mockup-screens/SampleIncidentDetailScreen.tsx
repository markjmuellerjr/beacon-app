import Image from "next/image";

/** Sample Incident Detail screen – matches app: category badge, title, media grid, location */
// Two Unsplash images: traffic stop in city (Salt Lake City, San Francisco)
const INCIDENT_IMAGES = [
  "https://images.unsplash.com/photo-1711317098469-f8714ca2ac86?w=560&q=80", // Traffic stop, Salt Lake City (Alex Moliski)
  "https://images.unsplash.com/photo-1691681748095-db7d77dd5ee9?w=560&q=80", // Police car parked, San Francisco (Mos Sukjaroenkraisri)
];

export function SampleIncidentDetailScreen() {
  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[var(--surface-primary)] p-3">
      <div className="mb-2 flex w-fit items-center gap-1.5 rounded-full border border-[var(--color-beacon-gold)]/40 bg-[var(--color-beacon-gold)]/10 px-2 py-1">
        <span className="text-[var(--color-beacon-gold)]">●</span>
        <span className="text-xs font-medium text-[var(--text-primary-light)]">
          checkpoint
        </span>
      </div>
      <h1 className="mb-3 text-sm font-semibold leading-tight text-[var(--text-primary-light)]">
        Vehicle stop at Main & 5th. No citation.
      </h1>
      <div className="mb-3 grid grid-cols-2 gap-1">
        {INCIDENT_IMAGES.map((src, i) => (
          <div key={i} className="relative aspect-square overflow-hidden rounded">
            <Image
              src={src}
              alt={`Traffic stop evidence ${i + 1} – city street`}
              fill
              className="object-cover"
              sizes="140px"
            />
          </div>
        ))}
      </div>
      <p className="text-[10px] text-[var(--text-muted)]">
        Approx. location: Main St & 5th Ave · Reported Jan 15
      </p>
    </div>
  );
}
