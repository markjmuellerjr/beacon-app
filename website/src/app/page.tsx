import Link from "next/link";
import { FAQAccordion, type FAQItem } from "@/components/FAQAccordion";
import { HeroPhoneMockup } from "@/components/HeroPhoneMockup";

const faqItems: FAQItem[] = [
  {
    id: "who-sees-reports",
    question: "Who can see my reports? What’s public vs. private?",
    answer:
      "Only the short public summary (max 160 characters) and category appear on the map and in the incident feed—visible to anyone using Beacon. Your exact location is never shown in plain form; we use a coarse ~400m grid with jitter so the pin is approximate. Your full narrative, private notes, and any media you don’t explicitly choose to share publicly are encrypted on your device and stored as ciphertext. Only authorized officials with the proper keys can ever decrypt that content—we cannot.",
  },
  {
    id: "how-encryption",
    question: "How does encryption work?",
    answer:
      "Sensitive data (exact location, full narrative, private notes, and media) is encrypted on your phone before it is sent to our servers. We use standard, well-understood encryption; our servers store only ciphertext and do not have the keys to decrypt it. We never see your raw footage or precise coordinates. Only authorized partners with the correct keys can decrypt private evidence when legally required.",
  },
  {
    id: "need-account",
    question: "Do I need an account or sign up?",
    answer:
      "No. Beacon does not require an account, email, phone number, or any personal information. You open the app and can report or browse nearby incidents immediately. We use an anonymous, rotatable device identifier for rate limiting and abuse prevention only—it is not linked to your identity.",
  },
  {
    id: "location-privacy",
    question: "What happens to my location?",
    answer:
      "Your precise GPS is never stored in plain text. When you submit a report, we convert your location into a coarse grid cell (about 400m) and add jitter before displaying anything publicly. The exact coordinates are encrypted with the rest of your private data. Public maps and incident cards show only this approximate area (e.g. an intersection or block), not your exact position.",
  },
  {
    id: "who-access-private",
    question: "Who can access my private notes and media?",
    answer:
      "Private notes and media are encrypted on your device and stored as ciphertext on our servers. We cannot decrypt them. Access is limited to authorized officials (e.g. law enforcement or designated responders) who have been given the decryption keys through a separate, controlled process. This is documented in our privacy and security materials.",
  },
  {
    id: "abuse-fake-reports",
    question: "How do you prevent abuse or fake reports?",
    answer:
      "We use rate limiting, anonymous session checks, and abuse scoring to reduce spam and misuse. We do not use your data for marketing or third-party sharing. Our systems are designed to detect patterns that suggest abuse while preserving anonymity for legitimate reporters. For security or privacy concerns, you can contact the address provided in the app or documentation.",
  },
  {
    id: "delete-report",
    question: "Can I delete a report after submitting?",
    answer:
      "Beacon is designed so that we do not store identity data, which means we cannot tie a report back to you to perform a user-initiated delete. If you have a legal or safety need to request removal of content, contact the address provided in the app or documentation; we handle such requests in line with our policies and applicable law.",
  },
  {
    id: "devices-availability",
    question: "What devices is Beacon available on?",
    answer:
      "Beacon is currently available as a beta on iOS (iPhone) through TestFlight. Android support is coming soon. The app requires no account—just download, open, and start reporting or viewing incidents immediately.",
  },
];

export default function Home() {
  return (
    <div className="bg-[var(--surface-primary)]">
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="flex flex-col items-center gap-12 lg:flex-row lg:items-center lg:justify-between lg:gap-16">
          <div className="flex-1 text-center lg:text-left">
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
            <p className="mx-auto mt-4 max-w-2xl text-lg text-[var(--text-muted)] lg:mx-0">
              Beacon lets you report incidents and alert your community without
              accounts, sign-up, or personal data. Evidence is encrypted on your
              device before it ever leaves your phone.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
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

            {/* Social Links */}
            <div className="mt-6 flex items-center justify-center gap-4 lg:justify-start">
              <a
                href="https://discord.gg/ZMZ7wAzC"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#5865F2]/30 bg-[#5865F2]/10 text-[#5865F2] transition-all hover:border-[#5865F2]/50 hover:bg-[#5865F2]/20"
                aria-label="Join Discord"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                </svg>
              </a>
              <a
                href="https://bsky.app/profile/markmueller.bsky.social"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#0085FF]/30 bg-[#0085FF]/10 text-[#0085FF] transition-all hover:border-[#0085FF]/50 hover:bg-[#0085FF]/20"
                aria-label="Follow on Bluesky"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 568 501"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M123.121 33.664C188.241 82.553 258.281 181.68 284 234.873c25.719-53.192 95.759-152.32 160.879-201.21C491.866-1.611 568-28.906 568 57.947c0 17.346-9.945 145.713-15.778 166.555-20.275 72.453-94.155 90.933-159.875 79.748C507.222 323.8 536.444 388.56 473.333 453.32c-119.86 122.992-172.272-30.859-185.702-70.281-2.462-7.227-3.614-10.608-3.631-7.733-.017-2.875-1.169.506-3.631 7.733-13.43 39.422-65.842 193.273-185.702 70.281-63.111-64.76-33.89-129.52 80.986-149.071-65.72 11.185-139.6-7.295-159.875-79.748C9.945 203.659 0 75.291 0 57.946 0-28.906 76.135-1.612 123.121 33.664z" />
                </svg>
              </a>
            </div>
          </div>
          <div className="shrink-0">
            <HeroPhoneMockup />
          </div>
        </div>
      </section>

      {/* Availability – iOS Beta & Android Coming Soon */}
      <section className="border-t border-white/10 bg-white/5">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <h2 className="text-center text-2xl font-bold text-[var(--text-primary-light)] sm:text-3xl">
            Available now on iOS
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-[var(--text-muted)]">
            Join the beta via TestFlight to help test Beacon on iPhone and iPad.
            Android version coming soon.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
            <a
              href="https://testflight.apple.com/join/kDA1Dm96"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl border border-[#0D84FF]/30 bg-[#0D84FF]/10 px-6 py-4 transition-all hover:border-[#0D84FF]/50 hover:bg-[#0D84FF]/20"
            >
              <img
                src="/testflight-icon.png"
                alt="TestFlight"
                className="h-8 w-8"
              />
              <div>
                <span className="font-semibold text-[var(--text-primary-light)]">iOS Beta</span>
                <p className="text-sm text-[#0D84FF]">Download on TestFlight</p>
              </div>
            </a>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-6 py-4">
              <span className="text-3xl" aria-hidden>🤖</span>
              <div>
                <span className="font-semibold text-[var(--text-primary-light)]">Android</span>
                <p className="text-sm text-[var(--text-muted)]">Coming soon</p>
              </div>
            </div>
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

      {/* FAQ */}
      <section className="border-t border-white/10 bg-white/5">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
          <h2 className="text-center text-2xl font-bold text-[var(--text-primary-light)] sm:text-3xl">
            Frequently asked questions
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-[var(--text-muted)]">
            In-depth answers about anonymity, encryption, and how Beacon works.
          </p>
          <div className="mt-10">
            <FAQAccordion items={faqItems} />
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
            Download the beta on TestFlight, open it, and start reporting or viewing nearby
            incidents—no account required.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href="https://testflight.apple.com/join/kDA1Dm96"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] rounded-full bg-[#0D84FF] px-6 py-3 font-semibold text-white transition-opacity hover:opacity-90"
            >
              <img
                src="/testflight-icon.png"
                alt=""
                className="h-5 w-5"
              />
              Download on TestFlight
            </a>
            <Link
              href="/how-it-works"
              className="inline-block min-h-[44px] rounded-full border border-[var(--color-beacon-gold)] bg-transparent px-6 py-3 font-semibold text-[var(--color-beacon-gold)] transition-opacity hover:opacity-90"
            >
              See full walkthrough
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
