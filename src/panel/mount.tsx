import { createRoot, type Root } from 'react-dom/client';
import { Panel } from './Panel';
import { runPipeline } from './orchestrate';
import { placeDraft } from './place-draft';
import { PANEL_CSS } from './styles';
import { SubmitGate } from './SubmitGate';
import { installSubmitGate } from './submit-gate';
import type { PanelItemDraft, PanelState } from './types';

export type MountedPanel = {
  unmount: () => void;
};

/**
 * Mount the in-page panel into a shadow DOM. Runs the full pipeline,
 * installs the submit gate, and returns a handle for unmounting.
 *
 * Replaces any existing mount in place so re-clicking the action button
 * just refreshes the panel.
 */
export async function mountPanel(): Promise<MountedPanel> {
  unmountExisting();

  const host = document.createElement('div');
  host.id = HOST_ID;
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = PANEL_CSS;
  shadow.appendChild(style);

  const container = document.createElement('div');
  shadow.appendChild(container);

  const root = createRoot(container);
  const initial = await runPipeline();

  // State is held in a closure so installSubmitGate can read current state
  // every time it fires.
  let currentState: PanelState = initial.state;

  const updateState = (next: PanelState) => {
    currentState = next;
    render();
  };

  const gate = installSubmitGate({
    getState: () => currentState,
    reverify: async () => {
      const next = await runPipeline();
      updateState(next.state);
      return next.state;
    },
    showModal: (state) =>
      new Promise<'submit' | 'fix'>((resolve) => {
        renderGate(state, (decision) => {
          renderGate(null);
          resolve(decision);
        });
      }),
  });
  gate.attach();

  function render() {
    root.render(
      <App
        state={currentState}
        onReverify={async () => {
          const next = await runPipeline();
          updateState(next.state);
          return next.state;
        }}
        onPlaceDraft={async (draft, saveToBank) =>
          placeDraft(draft, saveToBank)
        }
        onClose={unmount}
      />,
    );
  }

  let gateContainer: HTMLDivElement | null = null;
  let gateRoot: Root | null = null;
  function renderGate(
    state: PanelState | null,
    onDecision?: (d: 'submit' | 'fix') => void,
  ) {
    if (!state) {
      gateRoot?.unmount();
      gateRoot = null;
      gateContainer?.remove();
      gateContainer = null;
      return;
    }
    if (!gateContainer) {
      gateContainer = document.createElement('div');
      shadow.appendChild(gateContainer);
      gateRoot = createRoot(gateContainer);
    }
    gateRoot!.render(
      <SubmitGate
        state={state}
        onSubmit={() => onDecision?.('submit')}
        onFix={() => onDecision?.('fix')}
      />,
    );
  }

  function unmount() {
    gate.detach();
    renderGate(null);
    root.unmount();
    host.remove();
  }

  render();
  return { unmount };
}

const HOST_ID = 'lazyfill-panel-host';

function unmountExisting() {
  const existing = document.getElementById(HOST_ID);
  if (existing) existing.remove();
}

function App({
  state,
  onReverify,
  onPlaceDraft,
  onClose,
}: {
  state: PanelState;
  onReverify: () => Promise<PanelState>;
  onPlaceDraft: (
    draft: PanelItemDraft,
    saveToBank: boolean,
  ) => Promise<boolean>;
  onClose: () => void;
}) {
  // root.render is called from the imperative updater above whenever state
  // changes, which passes the fresh prop into Panel. No polling needed.
  return (
    <Panel
      initialState={state}
      onReverify={onReverify}
      onPlaceDraft={onPlaceDraft}
      onClose={onClose}
    />
  );
}
