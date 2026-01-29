export const metadata = {
  title: "Privacy & Security – Beacon",
  description:
    "How Beacon protects your identity and data: anonymity, on-device encryption, location privacy, and trust-first design.",
};

export default function PrivacyPage() {
  return (
    <div className="bg-[var(--surface-primary)]">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary-light)] sm:text-4xl">
          Privacy & Security
        </h1>
        <p className="mt-4 text-lg text-[var(--text-muted)]">
          Beacon is built for trust and safety. We collect the minimum data
          needed to provide public incident reporting while protecting your
          anonymity and securing your evidence.
        </p>

        <section className="mt-12 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)]">
            Trust principles
          </h2>
          <ul className="mt-4 space-y-3 text-[var(--text-muted)]">
            <li className="flex gap-3">
              <span className="text-[var(--color-civic-teal)]" aria-hidden>✓</span>
              <span>
                <strong className="text-[var(--text-primary-light)]">No account required.</strong> Use the app without email, phone, or sign-up. We don’t know who you are.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="text-[var(--color-civic-teal)]" aria-hidden>✓</span>
              <span>
                <strong className="text-[var(--text-primary-light)]">Encryption on your device.</strong> Sensitive data (exact location, full narrative, media) is encrypted on your phone before it is sent. Our servers store only ciphertext and cannot decrypt it.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="text-[var(--color-civic-teal)]" aria-hidden>✓</span>
              <span>
                <strong className="text-[var(--text-primary-light)]">Location privacy.</strong> Your precise GPS is never stored in plain text. Public maps use a coarse ~400m grid with jitter so your exact position stays private.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="text-[var(--color-civic-teal)]" aria-hidden>✓</span>
              <span>
                <strong className="text-[var(--text-primary-light)]">No advertising or tracking.</strong> We don’t use advertising IDs or sell data. Session tokens are anonymous and rotatable.
              </span>
            </li>
          </ul>
        </section>

        <section className="mt-12 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)]">
            What we store (servers)
          </h2>
          <p className="mt-3 text-[var(--text-muted)]">
            On our systems we store only what’s needed for the service:
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[var(--text-muted)]">
            <li>Public incident fields: category, short public summary, timestamp, coarse location (grid cell), and optional public media you choose to share.</li>
            <li>Encrypted bundles: ciphertext of your full report and media. We cannot decrypt these; only authorized partners with the right keys can.</li>
            <li>Anonymous session and device identifiers for rate limiting and abuse prevention—not linked to your identity.</li>
          </ul>
        </section>

        <section className="mt-12 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)]">
            What we don’t collect
          </h2>
          <ul className="mt-3 space-y-1 text-[var(--text-muted)]">
            <li>No account or identity data (email, phone, name)</li>
            <li>No precise GPS in any public or server-side database</li>
            <li>No advertising identifiers or cross-site tracking</li>
            <li>No device fingerprinting for identification</li>
          </ul>
        </section>

        <section className="mt-12 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)]">
            Safety and abuse prevention
          </h2>
          <p className="mt-3 text-[var(--text-muted)]">
            We use rate limiting, anonymous session checks, and abuse scoring to
            reduce spam and misuse. We do not use your data for marketing or
            third-party sharing. For security or privacy inquiries, contact the
            address provided in the app or documentation.
          </p>
        </section>

        <section className="mt-12 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)]">
            Transparency
          </h2>
          <p className="mt-3 text-[var(--text-muted)]">
            Our design system, security overview, and privacy practices are
            documented so you can see how Beacon works. We prioritize clarity and
            predictability—no hidden tracking or surprise data use.
          </p>
        </section>
      </div>
    </div>
  );
}
