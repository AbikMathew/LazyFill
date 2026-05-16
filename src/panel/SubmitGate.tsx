import type { PanelState } from './types';

export function SubmitGate({
  state,
  onSubmit,
  onFix,
}: {
  state: PanelState;
  onSubmit: () => void;
  onFix: () => void;
}) {
  const count = state.needs.length;
  return (
    <div className="lf-gate-backdrop" role="dialog" aria-modal="true">
      <div className="lf-gate-modal">
        <h3 className="lf-gate-title">
          {count} field{count === 1 ? '' : 's'} still need attention
        </h3>
        <p className="lf-gate-body">
          LazyFill flagged these as missing, unmapped, or rejected by the
          site. Submitting now will send the form as-is.
        </p>
        <div className="lf-gate-actions">
          <button type="button" className="lf-button" onClick={onFix}>
            Fix first
          </button>
          <button
            type="button"
            className="lf-button primary"
            onClick={onSubmit}
          >
            Submit anyway
          </button>
        </div>
      </div>
    </div>
  );
}
