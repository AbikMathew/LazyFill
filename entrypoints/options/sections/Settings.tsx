import { useEffect, useState } from 'react';
import {
  type AiConfig,
  type AiProvider,
  clearAiConfig,
  getAiConfig,
  saveAiConfig,
} from '~/src/storage';
import { SelectField, TextField } from '../components/Field';
import { Section } from '../components/Section';

const DEFAULT_MODELS: Record<AiProvider, { mapping: string; generation: string }> = {
  anthropic: { mapping: 'claude-haiku-4-5', generation: 'claude-sonnet-4-6' },
  openai: { mapping: 'gpt-4o-mini', generation: 'gpt-4o' },
};

export function SettingsSection() {
  const [config, setConfig] = useState<AiConfig | null | undefined>(undefined);

  useEffect(() => {
    getAiConfig().then((c) => setConfig(c ?? null));
  }, []);

  if (config === undefined) return <p className="muted">Loading…</p>;

  const current: AiConfig = config ?? {
    provider: 'anthropic',
    api_key: '',
  };

  const update = (patch: Partial<AiConfig>) => {
    const next = { ...current, ...patch };
    setConfig(next);
    void saveAiConfig(next);
  };

  async function onClear() {
    await clearAiConfig();
    setConfig(null);
  }

  const defaults = DEFAULT_MODELS[current.provider];

  return (
    <div>
      <Section
        title="AI provider (BYOK)"
        description="Your API key is stored locally in chrome.storage. No telemetry; the extension only talks to the provider you choose."
      >
        <SelectField
          label="Provider"
          value={current.provider}
          onChange={(v) => update({ provider: v })}
          options={[
            { value: 'anthropic', label: 'Anthropic (Claude)' },
            { value: 'openai', label: 'OpenAI' },
          ]}
        />
        <TextField
          label="API key"
          type="text"
          value={current.api_key}
          placeholder={
            current.provider === 'anthropic' ? 'sk-ant-…' : 'sk-…'
          }
          onChange={(v) => update({ api_key: v })}
        />
        <TextField
          label="Mapping model"
          value={current.mapping_model ?? ''}
          placeholder={defaults.mapping}
          onChange={(v) => update({ mapping_model: v || undefined })}
          hint="Used for one call per form to decide which atom maps where."
        />
        <TextField
          label="Generation model"
          value={current.generation_model ?? ''}
          placeholder={defaults.generation}
          onChange={(v) => update({ generation_model: v || undefined })}
          hint="Used for free-text question drafts."
        />
        {config && (
          <div className="settings-actions">
            <button type="button" className="ghost danger" onClick={onClear}>
              Clear stored config
            </button>
          </div>
        )}
      </Section>

      <Section
        title="Privacy"
        description="What leaves your machine — and what doesn't."
      >
        <ul className="bullets">
          <li>
            <strong>Mapping call</strong> (one per form): field labels +
            profile key names. <em>No values.</em>
          </li>
          <li>
            <strong>Generation call</strong> (per free-text question): the
            question, a job context excerpt, and a trimmed slice of your
            profile relevant to the question.
          </li>
          <li>
            <strong>Everything else</strong> — profile, documents, answer
            bank — stays on this machine in <code>chrome.storage.local</code>{' '}
            and IndexedDB.
          </li>
          <li>
            <strong>Never stored:</strong> PAN, Aadhaar, bank account, any
            government ID. Always manual.
          </li>
        </ul>
      </Section>
    </div>
  );
}
