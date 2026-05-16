import { STORAGE_KEYS } from './keys';
import type { AnswerBankEntry } from './types';

// Curated synonyms — applied during normalization so semantically equivalent
// phrasings collapse to the same signature. Keep entries lowercase. Order
// matters only when one entry is a prefix of another; longer entries first.
const SYNONYMS: Array<[RegExp, string]> = [
  [/\bexpected\s+(ctc|salary|compensation)\b/g, 'compensation_expected'],
  [/\bcurrent\s+(ctc|salary|compensation)\b/g, 'compensation_current'],
  [/\bctc\b/g, 'compensation'],
  [/\bnotice\s+period\b/g, 'notice_period_days'],
  [/\byears?\s+of\s+experience\b/g, 'years_experience'],
  [/\bwilling\s+to\s+relocate\b/g, 'relocate'],
  [/\bauthori[sz]ation\s+to\s+work\b/g, 'work_authorization'],
  [/\brequire\s+sponsorship\b/g, 'needs_sponsorship'],
];

export function normalizeQuestion(raw: string): string {
  let s = raw.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
  s = s.replace(/[^a-z0-9?\s]/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  for (const [pattern, replacement] of SYNONYMS) {
    s = s.replace(pattern, replacement);
  }
  return s;
}

export async function listAnswers(): Promise<AnswerBankEntry[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.answerBank);
  return (result[STORAGE_KEYS.answerBank] as AnswerBankEntry[]) ?? [];
}

async function writeAnswers(entries: AnswerBankEntry[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.answerBank]: entries });
}

export async function findAnswer(
  questionRaw: string,
): Promise<AnswerBankEntry | undefined> {
  const signature = normalizeQuestion(questionRaw);
  const entries = await listAnswers();
  return entries.find((e) => e.question_signature === signature);
}

export async function saveAnswer(
  input: Omit<
    AnswerBankEntry,
    'id' | 'question_signature' | 'created_at' | 'last_used_at' | 'use_count'
  >,
): Promise<AnswerBankEntry> {
  const signature = normalizeQuestion(input.question_raw);
  const entries = await listAnswers();
  const existing = entries.find((e) => e.question_signature === signature);
  const now = Date.now();

  if (existing) {
    existing.answer = input.answer;
    existing.field_kind = input.field_kind;
    existing.context_tags = input.context_tags;
    existing.source = input.source;
    existing.last_used_at = now;
    existing.use_count += 1;
    await writeAnswers(entries);
    return existing;
  }

  const entry: AnswerBankEntry = {
    ...input,
    id: crypto.randomUUID(),
    question_signature: signature,
    created_at: now,
    last_used_at: now,
    use_count: 1,
  };
  entries.push(entry);
  await writeAnswers(entries);
  return entry;
}

export async function deleteAnswer(id: string): Promise<void> {
  const entries = await listAnswers();
  await writeAnswers(entries.filter((e) => e.id !== id));
}
