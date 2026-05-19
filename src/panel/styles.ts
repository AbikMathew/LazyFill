// Panel styles, injected as a <style> tag inside the shadow root. Kept as
// a string so it travels with the bundle without needing CSS Modules
// plumbing inside the shadow tree. Editorial/utilitarian aesthetic:
// restrained neutrals, sans for UI, mono for values, generous whitespace.

export const PANEL_CSS = `
  :host {
    all: initial;
    display: block;
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI',
      system-ui, sans-serif;
    color: #1a1a1a;
    font-size: 13px;
    line-height: 1.5;
  }

  .lf-panel,
  .lf-panel * {
    box-sizing: border-box;
  }

  .lf-panel {
    position: fixed;
    top: 20px;
    right: 20px;
    width: 420px;
    max-width: calc(100vw - 40px);
    max-height: calc(100vh - 40px);
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
    display: flex;
    flex-direction: column;
    z-index: 2147483647;
  }

  .lf-header {
    padding: 14px 16px;
    border-bottom: 1px solid #e5e7eb;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  .lf-header-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .lf-title-row {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }

  .lf-title {
    display: block;
    margin: 0;
    padding: 0;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
  }

  .lf-version {
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    font-size: 10px;
    color: #9ca3af;
  }

  .lf-summary {
    display: block;
    margin: 0;
    padding: 0;
    color: #6b7280;
    font-size: 12px;
    line-height: 1.3;
  }

  .lf-close {
    background: transparent;
    border: none;
    cursor: pointer;
    padding: 0 6px;
    color: #6b7280;
    font-size: 18px;
    line-height: 1;
    flex-shrink: 0;
  }

  .lf-close:hover {
    color: #1a1a1a;
  }

  .lf-body {
    overflow-y: auto;
    flex: 1;
  }

  .lf-section {
    border-bottom: 1px solid #f3f4f6;
  }

  .lf-section:last-child {
    border-bottom: none;
  }

  .lf-section-header {
    padding: 10px 16px;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    user-select: none;
    background: transparent;
    border: none;
    width: 100%;
    text-align: left;
    font-family: inherit;
    color: inherit;
    font-size: inherit;
  }

  .lf-section-header:hover {
    background: #fafafa;
  }

  .lf-section-glyph {
    width: 18px;
    text-align: center;
    font-size: 12px;
    flex-shrink: 0;
  }

  .lf-section-glyph.ok { color: #059669; }
  .lf-section-glyph.draft { color: #6366f1; }
  .lf-section-glyph.warn { color: #b45309; }

  .lf-section-title {
    font-weight: 500;
    flex: 1;
    min-width: 0;
  }

  .lf-section-count {
    color: #6b7280;
    font-size: 12px;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    flex-shrink: 0;
  }

  .lf-section-body {
    padding: 4px 16px 14px;
  }

  /* Items: use an explicit flex column with gap so children are
     GUARANTEED to stack vertically regardless of any inheritance quirks
     from :host { all: initial } or odd browser defaults. Block-level
     stacking on its own kept collapsing into the same line on some
     sites (see PR #3). */
  .lf-item {
    padding: 12px 0;
    border-top: 1px solid #f3f4f6;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .lf-item:first-child {
    border-top: none;
    padding-top: 6px;
  }

  .lf-item-label {
    display: block;
    font-size: 12px;
    line-height: 1.4;
    color: #6b7280;
    margin: 0;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .lf-item-value {
    display: block;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    font-size: 12px;
    line-height: 1.4;
    margin: 0;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .lf-item-detail {
    display: block;
    font-size: 12px;
    line-height: 1.4;
    color: #6b7280;
    margin: 0;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  /* Needs section — chip on its own line, label below, Jump on the right */
  .lf-needs-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  .lf-needs-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .lf-needs-chip-row {
    display: block;
  }

  .lf-needs-label {
    display: block;
    font-weight: 500;
    overflow-wrap: anywhere;
    word-break: break-word;
    margin: 0;
    padding: 0;
    color: #1a1a1a;
    line-height: 1.4;
  }

  .lf-chip {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    background: #fef3c7;
    color: #92400e;
    line-height: 1.4;
  }

  .lf-chip.unmapped { background: #fee2e2; color: #991b1b; }
  .lf-chip.fill_failed { background: #fef3c7; color: #92400e; }
  .lf-chip.validation_error { background: #fef3c7; color: #92400e; }
  .lf-chip.manual_upload { background: #ede9fe; color: #5b21b6; }
  .lf-chip.missing { background: #e0f2fe; color: #075985; }

  .lf-button {
    background: transparent;
    border: 1px solid #e5e7eb;
    padding: 4px 10px;
    border-radius: 6px;
    cursor: pointer;
    font-size: 12px;
    font-family: inherit;
    color: #1a1a1a;
    flex-shrink: 0;
    white-space: nowrap;
  }

  .lf-button:hover {
    background: #f5f5f5;
  }

  .lf-button.primary {
    background: #1a1a1a;
    color: #fff;
    border-color: #1a1a1a;
  }

  .lf-button.primary:hover {
    background: #000;
  }

  .lf-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .lf-footer {
    padding: 10px 16px;
    border-top: 1px solid #e5e7eb;
    display: flex;
    justify-content: space-between;
    gap: 8px;
    flex-shrink: 0;
  }

  .lf-empty {
    padding: 14px 0;
    color: #9ca3af;
    text-align: center;
    font-size: 12px;
  }

  /* Submit gate modal */
  .lf-gate-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    z-index: 2147483646;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .lf-gate-modal {
    background: #fff;
    border-radius: 12px;
    padding: 22px;
    max-width: 420px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
  }

  .lf-gate-title {
    margin: 0 0 6px;
    font-size: 16px;
    font-weight: 600;
  }

  .lf-gate-body {
    margin: 0 0 18px;
    color: #4b5563;
    font-size: 13px;
  }

  .lf-gate-actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
  }

  /* Drafts */
  .lf-draft-input {
    width: 100%;
    padding: 8px;
    margin-top: 6px;
    border: 1px solid #e5e7eb;
    border-radius: 6px;
    font-size: 12px;
    font-family: inherit;
    color: inherit;
    resize: vertical;
    background: #fff;
  }

  .lf-draft-input:focus {
    outline: none;
    border-color: #1a1a1a;
  }

  .lf-draft-input:disabled {
    background: #f5f5f5;
    color: #6b7280;
  }

  .lf-draft-actions {
    margin-top: 8px;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .lf-draft-save {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    color: #6b7280;
    flex: 1;
    min-width: 0;
  }

  .lf-draft-source {
    font-size: 11px;
    color: #9ca3af;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  }
`;
