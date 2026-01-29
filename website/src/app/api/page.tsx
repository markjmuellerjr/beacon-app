export const metadata = {
  title: "API Documentation – Beacon",
  description:
    "Beacon API documentation: public incidents API and Press API. How to get an API key and use the endpoints.",
};

export default function ApiPage() {
  return (
    <div className="bg-[var(--surface-primary)]">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary-light)] sm:text-4xl">
          API Documentation
        </h1>
        <p className="mt-4 text-lg text-[var(--text-muted)]">
          Beacon exposes two APIs: a public incidents API (no key required for
          read) and a Press API for organizations that need higher limits,
          filtering, and optional media access.
        </p>

        {/* Getting an API key */}
        <section className="mt-12 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)]">
            Getting an API key
          </h2>
          <p className="mt-3 text-[var(--text-muted)]">
            Press API keys are for organizations (newsrooms, researchers,
            partners) that need programmatic access to incident data with
            higher quotas and optional media downloads.
          </p>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-[var(--text-muted)]">
            <li>
              <strong className="text-[var(--text-primary-light)]">
                Request access.
              </strong>{" "}
              Contact us at{" "}
              <a
                href="mailto:api@beacon.example"
                className="text-[var(--color-civic-teal)] underline hover:no-underline"
              >
                api@beacon.example
              </a>{" "}
              with your organization name, contact email, and intended use. We
              will create an organization and send you an API key.
            </li>
            <li>
              <strong className="text-[var(--text-primary-light)]">
                Save your key securely.
              </strong>{" "}
              The API key is only returned once when the organization is
              created. Store it in a secure secret manager or environment
              variable; we cannot retrieve or resend it.
            </li>
            <li>
              <strong className="text-[var(--text-primary-light)]">
                Use the key in requests.
              </strong>{" "}
              Send it in the <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-sm">X-API-Key</code> header
              for all Press API requests (see Authentication below).
            </li>
          </ol>
          <div className="mt-4 rounded-lg border border-[var(--color-beacon-gold)]/30 bg-[var(--color-beacon-gold)]/10 p-4">
            <p className="text-sm font-medium text-[var(--text-primary-light)]">
              API key format
            </p>
            <p className="mt-1 font-mono text-sm text-[var(--text-muted)]">
              pk_live_&lt;random&gt; or pk_test_&lt;random&gt;
            </p>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Live keys are for production; test keys are for development and
              may have different limits.
            </p>
          </div>
        </section>

        {/* Authentication */}
        <section className="mt-12 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)]">
            Authentication (Press API)
          </h2>
          <p className="mt-3 text-[var(--text-muted)]">
            Include your API key on every Press API request using the{" "}
            <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-sm">X-API-Key</code> header.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-lg border border-white/10 bg-black/30 p-4 font-mono text-sm text-[var(--text-primary-light)]">
{`X-API-Key: pk_live_your_api_key_here`}
          </pre>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Do not expose your API key in client-side code or public repos. Use
            server-side only or secure environment variables.
          </p>
        </section>

        {/* Public API */}
        <section className="mt-12 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)]">
            Public API (no key required)
          </h2>
          <p className="mt-3 text-[var(--text-muted)]">
            These endpoints are used by the Beacon app and can be called without
            an API key for read access to public incidents.
          </p>
          <ul className="mt-4 space-y-6">
            <li className="rounded-lg border border-white/10 bg-white/5 p-4">
              <p className="font-mono text-sm font-medium text-[var(--color-beacon-gold)]">
                GET /health
              </p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Health check. Returns <code className="rounded bg-white/10 px-1 font-mono">{`{ "status": "ok" }`}</code>.
              </p>
            </li>
            <li className="rounded-lg border border-white/10 bg-white/5 p-4">
              <p className="font-mono text-sm font-medium text-[var(--color-beacon-gold)]">
                GET /incidents
              </p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                List public incidents. Query params: <code className="rounded bg-white/10 px-1 font-mono">id</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">cellIds</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">category</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">since</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">limit</code> (max 200, default 100). Response:{" "}
                <code className="rounded bg-white/10 px-1 font-mono">{`{ incidents: [...] }`}</code>.
              </p>
            </li>
          </ul>
          <p className="mt-4 text-sm text-[var(--text-muted)]">
            The mobile app also uses POST /session (with X-Device-Id) and POST
            /incidents, POST /incidents/:id/complete for submitting reports;
            those require an anonymous session token and are intended for the
            app, not third-party integrations.
          </p>
        </section>

        {/* Press API */}
        <section className="mt-12 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)]">
            Press API (API key required)
          </h2>
          <p className="mt-3 text-[var(--text-muted)]">
            Base path: <code className="rounded bg-white/10 px-1 py-0.5 font-mono">/press</code>. All
            requests require the <code className="rounded bg-white/10 px-1 py-0.5 font-mono">X-API-Key</code> header.
            Responses include normalized incident data and optional usage/quotas.
          </p>
          <ul className="mt-4 space-y-6">
            <li className="rounded-lg border border-white/10 bg-white/5 p-4">
              <p className="font-mono text-sm font-medium text-[var(--color-beacon-gold)]">
                GET /press/incidents
              </p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                List incidents with normalized location (~1 km precision).
                Query: <code className="rounded bg-white/10 px-1 font-mono">category</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">since</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">until</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">region_lat</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">region_lng</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">limit</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">offset</code>.
                Response includes <code className="rounded bg-white/10 px-1 font-mono">incidents</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">pagination</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">quotas</code>.
              </p>
            </li>
            <li className="rounded-lg border border-white/10 bg-white/5 p-4">
              <p className="font-mono text-sm font-medium text-[var(--color-beacon-gold)]">
                GET /press/incidents/:id
              </p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Get a single incident by ID. Returns normalized incident with
                location and media metadata.
              </p>
            </li>
            <li className="rounded-lg border border-white/10 bg-white/5 p-4">
              <p className="font-mono text-sm font-medium text-[var(--color-beacon-gold)]">
                GET /press/incidents/:id/media
              </p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                List media items for an incident (metadata only). Use the
                download endpoint to obtain actual file URLs (paid tiers).
              </p>
            </li>
            <li className="rounded-lg border border-white/10 bg-white/5 p-4">
              <p className="font-mono text-sm font-medium text-[var(--color-beacon-gold)]">
                POST /press/incidents/:id/media/:mediaId/download
              </p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Request a time-limited download URL for a media item. Requires a
                paid subscription and download permission. Response includes{" "}
                <code className="rounded bg-white/10 px-1 font-mono">download_url</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">expires_at</code>,{" "}
                <code className="rounded bg-white/10 px-1 font-mono">quotas</code>.
              </p>
            </li>
            <li className="rounded-lg border border-white/10 bg-white/5 p-4">
              <p className="font-mono text-sm font-medium text-[var(--color-beacon-gold)]">
                GET /press/categories
              </p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                List available incident categories with counts. Useful for
                filtering.
              </p>
            </li>
            <li className="rounded-lg border border-white/10 bg-white/5 p-4">
              <p className="font-mono text-sm font-medium text-[var(--color-beacon-gold)]">
                GET /press/account
              </p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Get current organization info, API key permissions, and usage
                quotas (api_calls, downloads).
              </p>
            </li>
          </ul>
        </section>

        {/* Rate limits & quotas */}
        <section className="mt-12 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)]">
            Rate limits and quotas
          </h2>
          <p className="mt-3 text-[var(--text-muted)]">
            Press API usage is tier-based. Typical limits (subject to change):
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[var(--text-muted)]">
            <li>
              <strong className="text-[var(--text-primary-light)]">Trial:</strong>{" "}
              1,000 API calls/month, 0 downloads, ~10 requests/min.
            </li>
            <li>
              <strong className="text-[var(--text-primary-light)]">Basic:</strong>{" "}
              10,000 API calls, 100 downloads, ~60/min.
            </li>
            <li>
              <strong className="text-[var(--text-primary-light)]">Professional:</strong>{" "}
              100,000 API calls, 1,000 downloads, ~200/min.
            </li>
            <li>
              <strong className="text-[var(--text-primary-light)]">Enterprise:</strong>{" "}
              Higher limits; contact us.
            </li>
          </ul>
          <p className="mt-4 text-sm text-[var(--text-muted)]">
            Exceeding rate limits returns 429. Exceeding monthly quotas returns
            429 with upgrade information. Use GET /press/account to check
            current usage.
          </p>
        </section>

        {/* Base URL */}
        <section className="mt-12 border-t border-white/10 pt-10">
          <h2 className="text-xl font-bold text-[var(--text-primary-light)]">
            Base URL
          </h2>
          <p className="mt-3 text-[var(--text-muted)]">
            Use your deployment base URL. Example:
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg border border-white/10 bg-black/30 p-4 font-mono text-sm text-[var(--text-primary-light)]">
            https://api.beacon.example
          </pre>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            All API requests use HTTPS. Replace with your actual API host when
            integrating.
          </p>
        </section>
      </div>
    </div>
  );
}
