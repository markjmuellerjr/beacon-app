import Link from "next/link";

export default function Home() {
  return (
    <div className="bg-[var(--surface-primary)]">
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="text-center">
          <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-full border-2 border-[var(--color-beacon-gold)] bg-[var(--color-beacon-gold)]/10">
            <span className="h-4 w-4 rounded-full bg-[var(--color-beacon-gold)]" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary-light)] sm:text-4xl md:text-5xl">
            Anonymous incident reporting.
            <br />
            <span className="text-[var(--color-beacon-gold)]">
              Your identity stays protected.
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-[var(--text-muted)]">
            Beacon lets you report incidents and alert your community without
            accounts, sign-up, or personal data. Evidence is encrypted on your
            device before it ever leaves your phone.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/how-it-works"
              className="min-h-[44px] min-w-[180px] rounded-full bg-[var(--color-beacon-gold)] px-6 py-3 text-center font-semibold text-[var(--text-primary-dark)] transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--color-beacon-gold)] focus:ring-offset-2 focus:ring-offset-[var(--surface-primary)]"
            >
              How It Works
            </Link>
            <Link
              href="/privacy"
              className="min-h-[44px] min-w-[180px] rounded-full border border-[var(--color-civic-teal)] bg-transparent px-6 py-3 text-center font-semibold text-[var(--color-civic-teal)] transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--color-civic-teal)] focus:ring-offset-2 focus:ring-offset-[var(--surface-primary)]"
            >
              Privacy & Security
            </Link>
          </div>
        </div>
      </section>

      {/* Trust & safety emphasis */}
      <section className="border-t border-white/10 bg-[var(--surface-primary)]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <h2 className="text-center text-2xl font-bold text-[var(--text-primary-light)] sm:text-3xl">
            Trust and safety first
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-center text-[var(--text-muted)]">
            Beacon is built for people who need to report without fear. Every
            design choice prioritizes your safety and anonymity.
          </p>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Complete anonymity",
                body: "No account or sign-up. No email, phone, or personal info. Only a random device ID—never linked to you.",
                icon: "🛡️",
              },
              {
                title: "Encrypted on your phone",
                body: "Media and sensitive details are protected on-device before upload. We never see your raw footage.",
                icon: "🔒",
              },
              {
                title: "Location privacy",
                body: "Your exact spot is hidden. Public maps use a coarse ~400m grid; only authorized officials can access precise location.",
                icon: "📍",
              },
              {
                title: "Public by default, private when it matters",
                body: "Share a short public summary and category with the community. Your full narrative and evidence stay protected.",
                icon: "📋",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-white/10 bg-white/5 p-5"
              >
                <div className="mb-3 text-2xl" aria-hidden>
                  {item.icon}
                </div>
                <h3 className="font-semibold text-[var(--text-primary-light)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-white/10 py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)] sm:text-2xl">
            Ready to use Beacon?
          </h2>
          <p className="mt-2 text-[var(--text-muted)]">
            Download the app, open it, and start reporting or viewing nearby
            incidents—no account required.
          </p>
          <Link
            href="/how-it-works"
            className="mt-6 inline-block min-h-[44px] rounded-full bg-[var(--color-beacon-gold)] px-6 py-3 font-semibold text-[var(--text-primary-dark)] transition-opacity hover:opacity-90"
          >
            See full walkthrough
          </Link>
        </div>
      </section>
    </div>
  );
}
