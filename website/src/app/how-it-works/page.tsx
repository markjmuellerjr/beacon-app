import type { ComponentType } from "react";
import PhoneMockup from "@/components/iPhoneMockup";
import {
  SampleHomeScreen,
  SampleCaptureScreen,
  SampleDetailsScreen,
  SampleLocationScreen,
  SampleReviewScreen,
  SampleMapFeedScreen,
  SampleIncidentDetailScreen,
} from "@/components/mockup-screens";

type StepConfig = {
  id: string;
  title: string;
  body: string;
  label?: string;
  Screen?: ComponentType;
};

const steps: StepConfig[] = [
  {
    id: "home",
    title: "Home – Map and actions",
    body: "Open Beacon and see your area on the map. From the action bar you can send a beacon alert, record evidence (video or photo), upload from your gallery, or browse nearby incident reports. No account or sign-in required.",
    Screen: SampleHomeScreen,
    label: "Home map with Beacon, Record, and View Reports",
  },
  {
    id: "capture",
    title: "Capture evidence",
    body: "Record video (up to 45 seconds) or take a photo. Media stays on your phone until you choose to submit. Camera and microphone are used only when you capture; we don’t stream or store raw footage on our servers.",
    Screen: SampleCaptureScreen,
    label: "Capture video or photo",
  },
  {
    id: "details",
    title: "Add details",
    body: "Enter a category (e.g. checkpoint, detention, use of force), a short public summary (max 160 characters), and optional private notes. The public summary is what others see on the map; private notes are encrypted and only available to authorized officials.",
    Screen: SampleDetailsScreen,
    label: "Category, summary, and private notes",
  },
  {
    id: "location",
    title: "Set location",
    body: "Confirm or adjust the report location. Your exact coordinates are never stored in plain text. We use a coarse grid (about 400m) with jitter for public pins, so your precise position stays private while still showing the general area.",
    Screen: SampleLocationScreen,
    label: "Location & Beacon – map and beacon toggle",
  },
  {
    id: "review",
    title: "Review and submit",
    body: "Review your report and choose whether to share media publicly. Then tap Secure & Submit. Your narrative, exact location, and media are encrypted on your device before upload. Our servers only store ciphertext; we cannot decrypt your private evidence.",
    Screen: SampleReviewScreen,
    label: "Review and secure submit",
  },
  {
    id: "feed",
    title: "Browse nearby incidents",
    body: "From the home screen, open the list view to see anonymized reports near you. Each card shows category, public summary, and approximate distance. Tap one to see full public details and any shared media.",
    Screen: SampleMapFeedScreen,
    label: "Nearby incidents list",
  },
  {
    id: "detail",
    title: "Incident detail",
    body: "On the detail screen you see the category, full public summary, approximate location (e.g. intersection), and any photos or videos the reporter chose to share publicly. Private evidence remains encrypted and is not visible here.",
    Screen: SampleIncidentDetailScreen,
    label: "Incident detail with sample data",
  },
];

export const metadata = {
  title: "How It Works – Beacon",
  description:
    "Step-by-step walkthrough of Beacon: report incidents anonymously, capture evidence, and browse nearby reports with full privacy.",
};

export default function HowItWorksPage() {
  return (
    <div className="bg-[var(--surface-primary)]">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary-light)] sm:text-4xl">
          How Beacon works
        </h1>
        <p className="mt-4 text-lg text-[var(--text-muted)]">
          A full walkthrough of the app with sample screens. Every step is
          designed to protect your identity and keep your data under your
          control.
        </p>

        {/* TestFlight CTA - Top */}
        <div className="mt-8 flex justify-center sm:justify-start">
          <a
            href="https://testflight.apple.com/join/kDA1Dm96"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 rounded-2xl border border-[#0D84FF]/30 bg-gradient-to-r from-[#0D84FF]/10 to-[#0D84FF]/5 px-6 py-4 transition-all hover:border-[#0D84FF]/50 hover:from-[#0D84FF]/20 hover:to-[#0D84FF]/10 focus:outline-none focus:ring-2 focus:ring-[#0D84FF] focus:ring-offset-2 focus:ring-offset-[var(--surface-primary)]"
          >
            <img
              src="/testflight-icon.png"
              alt="TestFlight"
              className="h-10 w-10"
            />
            <div className="text-left">
              <span className="block text-sm text-[#0D84FF]">Download Beta on</span>
              <span className="block text-lg font-semibold text-[var(--text-primary-light)]">TestFlight</span>
            </div>
          </a>
        </div>

        <ol className="mt-12 space-y-16">
          {steps.map((step, index) => {
            const StepScreen = step.Screen;
            return (
              <li key={step.id} className="scroll-mt-24">
                <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-12">
                  <div className="flex-1">
                    <span className="text-sm font-medium text-[var(--color-beacon-gold)]">
                      Step {index + 1}
                    </span>
                    <h2 className="mt-1 text-xl font-bold text-[var(--text-primary-light)] sm:text-2xl">
                      {step.title}
                    </h2>
                    <p className="mt-4 leading-relaxed text-[var(--text-muted)]">
                      {step.body}
                    </p>
                  </div>
                  {StepScreen ? (
                    <div className="flex shrink-0 justify-center lg:justify-end">
                      <PhoneMockup label={step.label}>
                        <StepScreen />
                      </PhoneMockup>
                    </div>
                  ) : (
                    <div className="flex shrink-0 justify-center lg:justify-end">
                      <PhoneMockup label={step.label}>
                        <div className="flex h-full w-full flex-col bg-[var(--surface-primary)] p-4">
                          <p className="text-center text-xs text-[var(--text-muted)]">
                            Map view: confirm or adjust pin. Exact coordinates
                            encrypted on submit.
                          </p>
                          <div className="mt-4 flex flex-1 items-center justify-center rounded-lg border border-white/10 bg-[#0a1628]">
                            <span className="text-[var(--text-muted)]">
                              Map placeholder
                            </span>
                          </div>
                        </div>
                      </PhoneMockup>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-16 rounded-lg border border-[var(--color-civic-teal)]/30 bg-[var(--color-civic-teal)]/10 p-6">
          <h3 className="font-semibold text-[var(--text-primary-light)]">
            Sample data in mockups
          </h3>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            The screens in this walkthrough use example content (e.g. category
            “checkpoint”, summary “Vehicle stop at Main & 5th”) to show what the
            app looks like. No real user data is displayed.
          </p>
        </div>

        {/* TestFlight CTA - Bottom */}
        <div className="mt-12 flex flex-col items-center text-center">
          <h3 className="text-xl font-bold text-[var(--text-primary-light)]">
            Ready to try Beacon?
          </h3>
          <p className="mt-2 text-[var(--text-muted)]">
            Download the beta and start reporting or viewing incidents—no account required.
          </p>
          <a
            href="https://testflight.apple.com/join/kDA1Dm96"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-3 rounded-2xl border border-[#0D84FF]/30 bg-gradient-to-r from-[#0D84FF]/10 to-[#0D84FF]/5 px-6 py-4 transition-all hover:border-[#0D84FF]/50 hover:from-[#0D84FF]/20 hover:to-[#0D84FF]/10 focus:outline-none focus:ring-2 focus:ring-[#0D84FF] focus:ring-offset-2 focus:ring-offset-[var(--surface-primary)]"
          >
            <img
              src="/testflight-icon.png"
              alt="TestFlight"
              className="h-10 w-10"
            />
            <div className="text-left">
              <span className="block text-sm text-[#0D84FF]">Download Beta on</span>
              <span className="block text-lg font-semibold text-[var(--text-primary-light)]">TestFlight</span>
            </div>
          </a>
        </div>
      </div>
    </div>
  );
}
