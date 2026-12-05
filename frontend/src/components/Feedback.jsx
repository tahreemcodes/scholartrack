// Shared UI for loading and error states

export function Loading({ text = "Brewing..." }) {
  return (
    <div className="loading">
      <span className="steam-cup" aria-hidden="true">☕</span>
      <span>{text}</span>
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="error-box" role="alert">
      <strong>Oops, a spilled cup</strong>
      <p style={{ whiteSpace: "pre-line" }}>{message}</p>
      {onRetry && (
        <button className="btn btn-sm btn-outline" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

// Looks like a library rubber stamp
export function StatusBadge({ status, label }) {
  return <span className={`stamp stamp-${status}`}>{label}</span>;
}
