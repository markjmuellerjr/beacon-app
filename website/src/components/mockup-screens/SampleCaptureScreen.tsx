"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/** Sample Capture Evidence screen – matches app: camera area, big circle button, Photo/Video tabs */
// Unsplash: protests and buildings on fire – things that would be reported in the app
const CAPTURE_SLIDES = [
  "https://images.unsplash.com/photo-1494192438109-373d5aa2c8c8?w=560&q=80", // People protesting (Pennsylvania Ave / Capitol)
  "https://images.unsplash.com/photo-1593091285708-8dc58f9ff4b5?w=560&q=80", // Burning building (Kittitas, WA)
  "https://images.unsplash.com/photo-1524860769472-246b6afea403?w=560&q=80", // Protest / demonstration
  "https://images.unsplash.com/photo-1590962467161-2555c3b99cf9?w=560&q=80", // Fire / flames
  "https://images.unsplash.com/photo-1488194975241-868e1419c554?w=560&q=80", // Protest / resistance
];

const SLIDE_INTERVAL_MS = 3500;

export function SampleCaptureScreen() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % CAPTURE_SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex h-full w-full flex-col bg-[var(--surface-primary)]">
      {/* Camera preview area – slideshow of sample evidence imagery */}
      <div className="relative flex-1 min-h-[200px] w-full overflow-hidden bg-zinc-800">
        {CAPTURE_SLIDES.map((src, i) => (
          <div
            key={i}
            className="absolute inset-0 transition-opacity duration-700 ease-in-out"
            style={{ opacity: i === index ? 1 : 0, zIndex: i === index ? 1 : 0 }}
          >
            <Image
              src={src}
              alt={`Sample evidence ${i + 1} – example of what might be reported`}
              fill
              className="object-cover"
              sizes="280px"
            />
          </div>
        ))}
        {/* Slide indicators */}
        <div className="absolute bottom-2 left-0 right-0 z-10 flex justify-center gap-1">
          {CAPTURE_SLIDES.map((_, i) => (
            <span
              key={i}
              className="h-1 w-1 rounded-full bg-white/60 transition-all duration-300"
              style={{
                opacity: i === index ? 1 : 0.4,
                transform: i === index ? "scale(1.2)" : "scale(1)",
              }}
              aria-hidden
            />
          ))}
        </div>
      </div>
      {/* Controls */}
      <div className="border-t border-white/10 bg-[var(--surface-primary)] p-3">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-transparent">
            <div className="h-12 w-12 rounded-full bg-white" />
          </div>
        </div>
        <div className="mt-2 flex justify-center gap-2">
          <span className="rounded-full border border-[var(--text-muted)] px-3 py-1 text-[10px] text-[var(--text-muted)]">
            Photo
          </span>
          <span className="rounded-full bg-[var(--color-civic-teal)] px-3 py-1 text-[10px] text-white">
            Video
          </span>
        </div>
        <p className="mt-2 text-center text-[10px] text-[var(--text-muted)]">
          Media stays on your phone until you submit.
        </p>
      </div>
    </div>
  );
}
