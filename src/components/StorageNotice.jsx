export function StorageNotice({ status, error, onDismissError }) {
  const message = error || (status.kind !== 'ready' ? status.message : '');
  if (!message) return null;

  const isWarning = ['unavailable', 'write-error', 'recovered'].includes(status.kind) || error;
  return (
    <div className={`notice ${isWarning ? 'notice-warning' : 'notice-success'}`} role={isWarning ? 'alert' : 'status'}>
      <span>{message}</span>
      {error ? (
        <button className="notice-dismiss" onClick={onDismissError} aria-label="Dismiss error">
          Dismiss
        </button>
      ) : null}
    </div>
  );
}
