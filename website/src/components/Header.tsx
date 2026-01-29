import Link from "next/link";

const nav = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/api", label: "API" },
  { href: "/privacy", label: "Privacy & Security" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[var(--surface-primary)]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-semibold text-[var(--text-primary-light)]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--color-beacon-gold)] bg-[var(--color-beacon-gold)]/20">
            <span className="h-2 w-2 rounded-full bg-[var(--color-beacon-gold)]" />
          </span>
          Beacon
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
          {nav.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="min-h-[44px] min-w-[44px] px-3 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary-light)] focus:text-[var(--text-primary-light)] focus:outline-none focus:ring-2 focus:ring-[var(--color-beacon-gold)] focus:ring-offset-2 focus:ring-offset-[var(--surface-primary)]"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
