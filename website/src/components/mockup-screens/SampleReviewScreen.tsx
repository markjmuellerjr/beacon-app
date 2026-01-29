/** Sample Review & Submit screen – matches app layout */
export function SampleReviewScreen() {
  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[var(--surface-primary)] p-3">
      <h2 className="mb-2 text-sm font-bold text-[var(--text-primary-light)]">
        Review & Submit
      </h2>
      <p className="text-[10px] text-[var(--text-muted)]">Category</p>
      <p className="mb-2 text-xs text-[var(--text-primary-light)]">
        checkpoint
      </p>
      <p className="text-[10px] text-[var(--text-muted)]">Public Summary</p>
      <p className="mb-2 text-xs text-[var(--text-primary-light)]">
        Vehicle stop at Main & 5th.
      </p>
      <p className="text-[10px] text-[var(--text-muted)]">Media</p>
      <p className="mb-2 text-xs text-[var(--text-primary-light)]">
        1 file(s)
      </p>
      <div className="mb-2 flex items-center justify-between rounded-lg border border-white/10 bg-white/5 p-2">
        <div>
          <span className="text-xs font-semibold text-[var(--text-primary-light)]">
            Share media publicly
          </span>
          <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
            Your photos and videos will be visible to other users.
          </p>
        </div>
        <div className="h-4 w-7 rounded-full bg-[var(--color-civic-teal)]" />
      </div>
      <p className="mb-3 text-[10px] text-[var(--text-muted)]">
        Your exact location, description, and media are protected on your phone
        before sending.
      </p>
      <button
        type="button"
        className="rounded-lg bg-[var(--color-beacon-gold)] py-2 text-xs font-semibold text-[var(--text-primary-dark)]"
      >
        Secure & Submit
      </button>
    </div>
  );
}
