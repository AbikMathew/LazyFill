import type { AiConfig } from '~/src/storage';
import type {
  GenerationRequest,
  GenerationResponse,
  MappingRequest,
  MappingResponse,
} from './types';

const DEFAULT_MODELS = {
  anthropic: { mapping: 'claude-haiku-4-5', generation: 'claude-sonnet-4-6' },
  openai: { mapping: 'gpt-4o-mini', generation: 'gpt-4o' },
} as const;

const MAPPING_SYSTEM = `You classify job-application form fields. Given a list of field descriptors and the catalog of available profile keys, decide what each field maps to.

For every field, the decision MUST be exactly one of:
- a profile key from the provided catalog (e.g. "identity.first_name"), when the field unambiguously asks for that atomic piece of info
- "unknown" — when no key fits and the field isn't an open-ended question
- "generate_text" — when the field is a free-text question that needs an LLM-drafted answer (e.g. "Why this role?", "Tell us about a project")

Be conservative. Prefer "unknown" over a wrong mapping. Return one decision per descriptor uid.`;

const GENERATION_SYSTEM = `You write short, specific job-application answers in the candidate's voice. 2–4 sentences. No filler, no clichés. Use the candidate context to be concrete. If the question can't be answered from the context, write a brief honest answer rather than inventing details.`;

export async function callMapping(
  request: MappingRequest,
  config: AiConfig,
): Promise<MappingResponse> {
  if (config.provider === 'anthropic') {
    return callAnthropicMapping(request, config);
  }
  return callOpenAIMapping(request, config);
}

export async function callGeneration(
  request: GenerationRequest,
  config: AiConfig,
): Promise<GenerationResponse> {
  if (config.provider === 'anthropic') {
    return callAnthropicGeneration(request, config);
  }
  return callOpenAIGeneration(request, config);
}

// --- Anthropic --------------------------------------------------------------

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

async function callAnthropicMapping(
  request: MappingRequest,
  config: AiConfig,
): Promise<MappingResponse> {
  const tool = {
    name: 'output_mappings',
    description: 'Output the field-to-key mapping decisions.',
    input_schema: {
      type: 'object',
      properties: {
        mappings: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              uid: { type: 'string' },
              decision: { type: 'string' },
            },
            required: ['uid', 'decision'],
          },
        },
      },
      required: ['mappings'],
    },
  };

  const data = await anthropicRequest(config, {
    model: config.mapping_model ?? DEFAULT_MODELS.anthropic.mapping,
    max_tokens: 2000,
    system: MAPPING_SYSTEM,
    messages: [
      { role: 'user', content: JSON.stringify(request) },
    ],
    tools: [tool],
    tool_choice: { type: 'tool', name: 'output_mappings' },
  });

  const blocks = (data.content ?? []) as Array<{ type: string; input?: unknown }>;
  const toolUse = blocks.find((c) => c.type === 'tool_use');
  if (!toolUse?.input) {
    throw new Error('lazyfill: anthropic mapping returned no tool_use');
  }
  return toolUse.input as MappingResponse;
}

async function callAnthropicGeneration(
  request: GenerationRequest,
  config: AiConfig,
): Promise<GenerationResponse> {
  const data = await anthropicRequest(config, {
    model: config.generation_model ?? DEFAULT_MODELS.anthropic.generation,
    max_tokens: 600,
    system: GENERATION_SYSTEM,
    messages: [{ role: 'user', content: JSON.stringify(request) }],
  });
  const blocks = (data.content ?? []) as Array<{ type: string; text?: string }>;
  const text = blocks
    .filter((c) => c.type === 'text')
    .map((c) => c.text ?? '')
    .join('')
    .trim();
  if (!text) throw new Error('lazyfill: anthropic generation returned empty');
  return { draft: text };
}

async function anthropicRequest(
  config: AiConfig,
  body: Record<string, unknown>,
): Promise<{ content: unknown[] }> {
  const response = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'x-api-key': config.api_key,
      'anthropic-version': ANTHROPIC_VERSION,
      'anthropic-dangerous-direct-browser-access': 'true',
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`lazyfill: anthropic ${response.status}: ${errText}`);
  }
  return response.json();
}

// --- OpenAI ------------------------------------------------------------------

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

async function callOpenAIMapping(
  request: MappingRequest,
  config: AiConfig,
): Promise<MappingResponse> {
  const data = await openaiRequest(config, {
    model: config.mapping_model ?? DEFAULT_MODELS.openai.mapping,
    messages: [
      { role: 'system', content: MAPPING_SYSTEM },
      { role: 'user', content: JSON.stringify(request) },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'lazyfill_mappings',
        strict: true,
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            mappings: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  uid: { type: 'string' },
                  decision: { type: 'string' },
                },
                required: ['uid', 'decision'],
              },
            },
          },
          required: ['mappings'],
        },
      },
    },
  });
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string') {
    throw new Error('lazyfill: openai mapping returned no content');
  }
  return JSON.parse(content) as MappingResponse;
}

async function callOpenAIGeneration(
  request: GenerationRequest,
  config: AiConfig,
): Promise<GenerationResponse> {
  const data = await openaiRequest(config, {
    model: config.generation_model ?? DEFAULT_MODELS.openai.generation,
    messages: [
      { role: 'system', content: GENERATION_SYSTEM },
      { role: 'user', content: JSON.stringify(request) },
    ],
  });
  const text = (data.choices?.[0]?.message?.content as string | undefined)?.trim();
  if (!text) throw new Error('lazyfill: openai generation returned empty');
  return { draft: text };
}

async function openaiRequest(
  config: AiConfig,
  body: Record<string, unknown>,
): Promise<{ choices: Array<{ message: { content: string } }> }> {
  const response = await fetch(OPENAI_URL, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${config.api_key}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`lazyfill: openai ${response.status}: ${errText}`);
  }
  return response.json();
}
