import {
  requestGenerationViaBackground,
} from '~/src/ai/messages';
import type { MappingDecision } from '~/src/ai/types';
import type { FieldDescriptor } from '~/src/scanner/types';
import { findAnswer, saveAnswer, type Profile } from '~/src/storage';
import type { PanelItemDraft } from './types';

/**
 * For each "generate_text" decision from the mapping call, produce a
 * draft. Answer bank wins over generation when the question signature
 * matches a saved answer. Failed generations are silently skipped — the
 * field stays in the ⚠ list.
 */
export async function buildDrafts(
  decisions: MappingDecision[],
  descriptors: FieldDescriptor[],
  profile: Profile,
): Promise<PanelItemDraft[]> {
  const drafts: PanelItemDraft[] = [];

  for (const decision of decisions) {
    if (decision.decision !== 'generate_text') continue;
    const d = descriptors.find((x) => x.uid === decision.uid);
    if (!d || !d.label) continue;

    const bank = await findAnswer(d.label);
    if (bank && typeof bank.answer === 'string') {
      drafts.push({
        uid: d.uid,
        label: d.label,
        question: d.label,
        draft: bank.answer,
        source: 'bank',
        placed: false,
      });
      continue;
    }

    const response = await requestGenerationViaBackground({
      question: d.label,
      job_context: extractJobContext(),
      candidate_slice: buildCandidateSlice(profile, d.label),
    });
    if (!response) continue;

    drafts.push({
      uid: d.uid,
      label: d.label,
      question: d.label,
      draft: response.draft,
      source: 'generated',
      placed: false,
    });
  }

  return drafts;
}

/**
 * Persist a draft to the answer bank, keyed by the question signature.
 * Called when the user clicks "Save to bank" (default on for placed drafts).
 */
export async function saveDraftToBank(
  draft: PanelItemDraft,
): Promise<void> {
  await saveAnswer({
    question_raw: draft.question,
    field_kind: 'free_text',
    answer: draft.draft,
    source:
      draft.source === 'bank' ? 'user_provided' : 'ai_drafted_user_approved',
  });
}

function extractJobContext(): {
  title?: string;
  company?: string;
  jd_excerpt?: string;
} {
  const titleEl = document.querySelector('h1');
  const title = titleEl?.textContent?.trim();

  // Heuristic: a meta tag, or the hostname stripped of subdomains.
  const ogSite = document
    .querySelector<HTMLMetaElement>('meta[property="og:site_name"]')
    ?.content?.trim();
  const company = ogSite ?? location.hostname.split('.').slice(-2, -1)[0];

  // JD excerpt: scrape visible text near a likely heading.
  let jdExcerpt: string | undefined;
  const jdHeading = Array.from(document.querySelectorAll<HTMLElement>(
    'h2, h3',
  )).find((h) => /job description|about the role|the role|responsibilities/i.test(h.textContent ?? ''));
  if (jdHeading) {
    const text = collectFollowingText(jdHeading, 600);
    if (text) jdExcerpt = text;
  }

  const ctx: { title?: string; company?: string; jd_excerpt?: string } = {};
  if (title) ctx.title = title;
  if (company) ctx.company = company;
  if (jdExcerpt) ctx.jd_excerpt = jdExcerpt;
  return ctx;
}

function collectFollowingText(start: HTMLElement, maxLen: number): string {
  let out = '';
  let node: Element | null = start.nextElementSibling;
  while (node && out.length < maxLen) {
    const text = node.textContent?.trim();
    if (text) out += `${text}\n`;
    node = node.nextElementSibling;
  }
  return out.slice(0, maxLen);
}

/**
 * Pick the slice of profile data likely to be relevant to a question. The
 * model sees only this slice — never the full profile — so PII exposure
 * stays minimal.
 */
function buildCandidateSlice(
  profile: Profile,
  question: string,
): Record<string, unknown> {
  const q = question.toLowerCase();
  const slice: Record<string, unknown> = {};

  // Always include skills and most-recent experience as baseline context.
  if (profile.skills.length) slice.skills = profile.skills;
  if (profile.experience.length) {
    slice.recent_experience = profile.experience.slice(0, 2).map((e) => ({
      title: e.title,
      company: e.company,
      description: e.description,
    }));
  }

  if (/education|degree|school|university/.test(q) && profile.education.length) {
    slice.education = profile.education.slice(0, 2);
  }
  if (/why|interest|motivation|excited/.test(q) && profile.employment.current_title) {
    slice.current_title = profile.employment.current_title;
  }

  return slice;
}
