/** Sample Add Details screen – matches app layout: labels, inputs, Next: Location */
export function SampleDetailsScreen() {
  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[var(--surface-primary)] p-3">
      <h2 className="mb-2 text-sm font-bold text-[var(--text-primary-light)]">
        Incident Details
      </h2>
      <label className="mb-1 text-[10px] text-[var(--text-muted)]">
        Category
      </label>
      <div className="mb-2 rounded border border-[var(--text-muted)]/40 bg-transparent px-2 py-1.5 text-xs text-[var(--text-primary-light)]">
        checkpoint
      </div>
      <label className="mb-1 text-[10px] text-[var(--text-muted)]">
        Public Summary (max 160)
      </label>
      <div className="mb-1 rounded border border-[var(--text-muted)]/40 bg-transparent px-2 py-1.5 text-xs text-[var(--text-primary-light)]">
        Vehicle stop at Main & 5th. No citation.
      </div>
      <p className="mb-2 text-right text-[10px] text-[var(--text-muted)]">
        42/160
      </p>
      <label className="mb-1 text-[10px] text-[var(--text-muted)]">
        Private Notes (protected)
      </label>
      <div className="mb-3 rounded border border-[var(--text-muted)]/40 bg-transparent px-2 py-1.5 text-xs text-[var(--text-muted)]">
        Optional
      </div>
      <button
        type="button"
        className="rounded-lg bg-[var(--color-beacon-gold)] py-2 text-xs font-semibold text-[var(--text-primary-dark)]"
      >
        Next: Location
      </button>
    </div>
  );
}
