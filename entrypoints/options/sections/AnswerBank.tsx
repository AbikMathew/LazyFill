import { useEffect, useState } from 'react';
import {
  type AnswerBankEntry,
  deleteAnswer,
  listAnswers,
} from '~/src/storage';
import { Section } from '../components/Section';

export function AnswerBankSection() {
  const [entries, setEntries] = useState<AnswerBankEntry[] | null>(null);

  useEffect(() => {
    listAnswers().then(setEntries);
  }, []);

  if (!entries) return <p className="muted">Loading…</p>;

  async function onDelete(id: string) {
    await deleteAnswer(id);
    setEntries((await listAnswers()) ?? []);
  }

  return (
    <Section
      title="Saved answers"
      description="Questions you've answered get keyed by a normalized signature so they auto-resolve next time."
    >
      {entries.length === 0 ? (
        <p className="muted small">
          Empty for now. Answer a custom question on a form and it'll show up
          here.
        </p>
      ) : (
        <ul className="answer-list">
          {entries.map((e) => (
            <li key={e.id} className="answer-item">
              <div className="answer-question">{e.question_raw}</div>
              <div className="answer-body">
                {Array.isArray(e.answer)
                  ? e.answer.join(', ')
                  : String(e.answer)}
              </div>
              <div className="answer-meta muted small">
                {e.field_kind} · used {e.use_count}× ·{' '}
                <code>{e.question_signature}</code>
                <button
                  type="button"
                  className="ghost danger inline"
                  onClick={() => onDelete(e.id)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
