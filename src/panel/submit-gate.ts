// Pre-submit gate: capture form submits + clicks on common submit
// triggers. If the panel currently shows ⚠ items, prevent the submit and
// pop the gate modal. Non-blocking — the user can choose "Submit anyway"
// which sets `bypassNext` and re-fires the submit.

import type { PanelState } from './types';

export type SubmitGateAPI = {
  attach(): void;
  detach(): void;
};

export function installSubmitGate(opts: {
  getState: () => PanelState;
  showModal: (state: PanelState) => Promise<'submit' | 'fix'>;
}): SubmitGateAPI {
  let bypassNext = false;

  const submitHandler = async (event: Event) => {
    if (bypassNext) {
      bypassNext = false;
      return;
    }
    const state = opts.getState();
    if (state.needs.length === 0) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const decision = await opts.showModal(state);
    if (decision === 'submit') {
      bypassNext = true;
      const form = event.target as HTMLFormElement | null;
      if (form && typeof form.submit === 'function') {
        // Programmatic submit bypasses the event listener.
        form.submit();
      }
    }
  };

  const clickHandler = async (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    const submitLike = target.closest<HTMLElement>(
      'button[type="submit"], input[type="submit"], [aria-label*="submit" i], [aria-label*="apply" i]',
    );
    if (!submitLike) return;
    if (bypassNext) return;

    const state = opts.getState();
    if (state.needs.length === 0) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const decision = await opts.showModal(state);
    if (decision === 'submit') {
      bypassNext = true;
      submitLike.click();
    }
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
