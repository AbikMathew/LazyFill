import { useState } from 'react';
import { jumpToField } from './jump';
import {
  type PanelItemDraft,
  type PanelItemNeeds,
  type PanelState,
  REASON_LABEL,
} from './types';

function getExtensionVersion(): string | undefined {
  try {
    return chrome.runtime.getManifest().version;
  } catch {
    return undefined;
  }
}

export function Panel({
  initialState,
  onReverify,
  onPlaceDraft,
  onClose,
}: {
  initialState: PanelState;
  onReverify: () => Promise<PanelState>;
  onPlaceDraft: (draft: PanelItemDraft, saveToBank: boolean) => Promise<boolean>;
  onClose: () => void;
}) {
  const [state, setState] = useState<PanelState>(initialState);
  const [reverifying, setReverifying] = useState(false);

  async function handleReverify() {
    setReverifying(true);
    try {
      const next = await onReverify();
      setState(next);
    } finally {
      setReverifying(false);
    }
  }

  const readyCount = state.filled.length;
  const draftsCount = state.drafts.length;
  const needsCount = state.needs.length;

  async function handlePlace(draft: PanelItemDraft, edited: string, saveToBank: boolean) {
    const placed = await onPlaceDraft(
      { ...draft, draft: edited },
      saveToBank,
    );
    if (placed) {
      setState((s) => ({
        ...s,
        drafts: s.drafts.map((d) =>
          d.uid === draft.uid ? { ...d, draft: edited, placed: true } : d,
        ),
      }));
    }
  }

  const version = getExtensionVersion();

  return (
    <div className="lf-panel">
      <header className="lf-header">
        <div className="lf-header-text">
          <div className="lf-title-row">
            <h2 className="lf-title">LazyFill</h2>
            {version && <span className="lf-version">v{version}</span>}
          </div>
          <p className="lf-summary">
            {readyCount} of {state.total} ready
            {draftsCount > 0 ? ` · ${draftsCount} drafted` : ''}
            {needsCount > 0 ? ` · ${needsCount} need you` : ''}
          </p>
        </div>
        <button
          className="lf-close"
          type="button"
          aria-label="Close"
          onClick={onClose}
        >
          ×
        </button>
      </header>

      <div className="lf-body">
        <FilledSection items={state.filled} />
        <DraftsSection items={state.drafts} onPlace={handlePlace} />
        <NeedsSection items={state.needs} />
      </div>

      <footer className="lf-footer">
        <button
          type="button"
          className="lf-button"
          onClick={handleReverify}
          disabled={reverifying}
        >
          {reverifying ? 'Re-verifying…' : 'Re-verify'}
        </button>
        <button type="button" className="lf-button" onClick={onClose}>
          Dismiss
        </button>
      </footer>
    </div>
  );
}

function FilledSection({ items }: { items: PanelState['filled'] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lf-section">
      <button
        className="lf-section-header"
        type="button"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="lf-section-glyph ok">✓</span>
        <span className="lf-section-title">Filled from profile</span>
        <span className="lf-section-count">{items.length}</span>
      </button>
      {open && (
        <div className="lf-section-body">
          {items.length === 0 ? (
            <div className="lf-empty">Nothing filled.</div>
          ) : (
            items.map((it) => (
              <div key={it.uid} className="lf-item">
                <div className="lf-item-label">{it.label}</div>
                <div className="lf-item-value">{it.value}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function DraftsSection({
  items,
  onPlace,
}: {
  items: PanelItemDraft[];
  onPlace: (
    draft: PanelItemDraft,
    edited: string,
    saveToBank: boolean,
  ) => Promise<void>;
}) {
  if (items.length === 0) return null;
  return (
    <div className="lf-section">
      <div className="lf-section-header" style={{ cursor: 'default' }}>
        <span className="lf-section-glyph draft">✦</span>
        <span className="lf-section-title">AI-drafted</span>
        <span className="lf-section-count">{items.length}</span>
      </div>
      <div className="lf-section-body">
        {items.map((d) => (
          <DraftItem key={d.uid} draft={d} onPlace={onPlace} />
        ))}
      </div>
    </div>
  );
}

function DraftItem({
  draft,
  onPlace,
}: {
  draft: PanelItemDraft;
  onPlace: (
    draft: PanelItemDraft,
    edited: string,
    saveToBank: boolean,
  ) => Promise<void>;
}) {
  const [text, setText] = useState(draft.draft);
  const [saveToBank, setSaveToBank] = useState(draft.source === 'generated');
  const [busy, setBusy] = useState(false);

  async function handle() {
    setBusy(true);
    try {
      await onPlace(draft, text, saveToBank);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="lf-item">
      <div className="lf-item-label">{draft.question}</div>
      <textarea
        className="lf-draft-input"
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={draft.placed || busy}
      />
      <div className="lf-draft-actions">
        <label className="lf-draft-save">
          <input
            type="checkbox"
            checked={saveToBank}
            onChange={(e) => setSaveToBank(e.target.checked)}
          />
          Save to answer bank
        </label>
        <span className="lf-draft-source">
          {draft.source === 'bank' ? 'from bank' : 'generated'}
        </span>
        <button
          type="button"
          className="lf-button primary"
          disabled={draft.placed || busy}
          onClick={handle}
        >
          {draft.placed ? 'Placed' : busy ? 'Placing…' : 'Place'}
        </button>
        <button
          type="button"
          className="lf-button"
          onClick={() => jumpToField(draft.uid)}
        >
          Jump
        </button>
      </div>
    </div>
  );
}

function NeedsSection({ items }: { items: PanelItemNeeds[] }) {
  return (
    <div className="lf-section">
      <div className="lf-section-header" style={{ cursor: 'default' }}>
        <span className="lf-section-glyph warn">⚠</span>
        <span className="lf-section-title">Needs you</span>
        <span className="lf-section-count">{items.length}</span>
      </div>
      <div className="lf-section-body">
        {items.length === 0 ? (
          <div className="lf-empty">Everything resolved.</div>
        ) : (
          items.map((it) => (
            <div key={it.uid} className="lf-item">
              <div className="lf-needs-row">
                <div className="lf-needs-text">
                  <div className="lf-needs-chip-row">
                    <span className={`lf-chip ${it.reason}`}>
                      {REASON_LABEL[it.reason]}
                    </span>
                  </div>
                  <div className="lf-needs-label">{it.label}</div>
                  {it.detail && <div className="lf-item-detail">{it.detail}</div>}
                </div>
                <button
                  type="button"
                  className="lf-button"
                  onClick={() => jumpToField(it.uid)}
                >
                  Jump
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
