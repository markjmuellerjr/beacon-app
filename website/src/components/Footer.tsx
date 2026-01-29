import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[var(--surface-primary)]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-[var(--text-primary-light)]">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--color-beacon-gold)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-beacon-gold)]" />
            </span>
            <span className="font-semibold">Beacon</span>
          </div>
          <nav className="flex flex-wrap gap-6 text-sm" aria-label="Footer">
            <Link
              href="/"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary-light)]"
            >
              Home
            </Link>
            <Link
              href="/how-it-works"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary-light)]"
            >
              How It Works
            </Link>
            <Link
              href="/api"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary-light)]"
            >
              API
            </Link>
            <Link
              href="/privacy"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary-light)]"
            >
              Privacy & Security
            </Link>
          </nav>
        </div>
        <p className="mt-6 text-xs text-[var(--text-muted)]">
          Anonymous, public-by-default incident reporting with on-device
          encryption. No account required. Your identity stays protected.
        </p>
      </div>
    </footer>
  );
}
