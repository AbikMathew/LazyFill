// Pre-submit gate: capture form submits + clicks on common submit
// triggers. Re-verifies the form state at the moment of submission (the
// user may have manually filled fields after the last pipeline run), and
// only blocks if ⚠ items remain. Non-blocking — the user can choose
// "Submit anyway" which sets `bypassNext` and re-fires the submit.

import type { PanelState } from './types';

export type SubmitGateAPI = {
  attach(): void;
  detach(): void;
};

export function installSubmitGate(opts: {
  getState: () => PanelState;
  reverify: () => Promise<PanelState>;
  showModal: (state: PanelState) => Promise<'submit' | 'fix'>;
}): SubmitGateAPI {
  let bypassNext = false;
  let inFlight = false;

  const handleAttempt = async (
    event: Event,
    proceed: () => void,
  ): Promise<void> => {
    if (bypassNext) {
      bypassNext = false;
      return;
    }
    if (inFlight) return;

    inFlight = true;
    event.preventDefault();
    event.stopImmediatePropagation();

    try {
      // Re-scan + re-resolve so user-typed values are picked up. The
      // pipeline auto-captures manual fills into the profile too.
      const updated = await opts.reverify();
      if (updated.needs.length === 0) {
        bypassNext = true;
        proceed();
        return;
      }
      const decision = await opts.showModal(updated);
      if (decision === 'submit') {
        bypassNext = true;
        proceed();
      }
    } finally {
      inFlight = false;
    }
  };

  const submitHandler = (event: Event) => {
    const form = event.target as HTMLFormElement | null;
    void handleAttempt(event, () => {
      if (form && typeof form.submit === 'function') form.submit();
    });
  };

  const clickHandler = (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    const submitLike = target.closest<HTMLElement>(
      'button[type="submit"], input[type="submit"], [aria-label*="submit" i], [aria-label*="apply" i]',
    );
    if (!submitLike) return;
    void handleAttempt(event, () => submitLike.click());
  };

  const attach = () => {
    document.addEventListener('submit', submitHandler, true);
    document.addEventListener('click', clickHandler, true);
  };

  const detach = () => {
    document.removeEventListener('submit', submitHandler, true);
    document.removeEventListener('click', clickHandler, true);
  };

  return { attach, detach };
}
