import { useEffect, useRef } from 'react';

export function ResetDialog({ open, onCancel, onConfirm }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    function handleKeyDown(event) {
      if (event.key === 'Escape') onCancel();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onCancel, open]);

  if (!open) return null;

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={onCancel}>
      <section
        aria-describedby="reset-description"
        aria-labelledby="reset-title"
        aria-modal="true"
        className="dialog"
        onMouseDown={(event) => event.stopPropagation()}
        role="alertdialog"
      >
        <span className="dialog-mark" aria-hidden="true">!</span>
        <h2 id="reset-title">Reset all demo data?</h2>
        <p id="reset-description">
          This replaces changes made in every coach and client view with the original
          sample workspace. It cannot be undone.
        </p>
        <div className="dialog-actions">
          <button ref={cancelRef} className="button button-secondary" onClick={onCancel}>
            Keep my changes
          </button>
          <button className="button button-danger" onClick={onConfirm}>
            Reset demo data
          </button>
        </div>
      </section>
    </div>
  );
}
