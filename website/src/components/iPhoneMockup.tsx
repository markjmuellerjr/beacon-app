import { type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** Optional label below the mockup */
  label?: string;
  /** Scale: default 1, use smaller for side-by-side */
  scale?: number;
};

export default function iPhoneMockup({ children, label, scale = 1 }: Props) {
  return (
    <figure
      className="flex flex-col items-center gap-3"
      style={{ transform: scale !== 1 ? `scale(${scale})` : undefined }}
    >
      <div className="relative overflow-hidden rounded-[2.5rem] border-[10px] border-[#1c1c1e] bg-black shadow-xl">
        {/* Notch */}
        <div className="absolute left-1/2 top-0 z-10 h-6 w-32 -translate-x-1/2 rounded-b-2xl bg-[#1c1c1e]" />
        <div
          className="relative flex overflow-hidden bg-[var(--surface-primary)]"
          style={{
            width: 280,
            height: 560,
          }}
        >
          {children}
        </div>
      </div>
      {label && (
        <figcaption className="text-center text-sm text-[var(--text-muted)]">
          {label}
        </figcaption>
      )}
    </figure>
  );
}
