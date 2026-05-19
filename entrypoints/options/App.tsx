import { useEffect, useState } from 'react';
import { getProfile, isProfileSeeded } from '~/src/storage';
import { ProfileSection } from './sections/Profile';
import { DocumentsSection } from './sections/Documents';
import { AnswerBankSection } from './sections/AnswerBank';
import { SettingsSection } from './sections/Settings';

type Tab = 'profile' | 'documents' | 'answers' | 'settings';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'profile', label: 'Profile' },
  { id: 'documents', label: 'Documents' },
  { id: 'answers', label: 'Answer bank' },
  { id: 'settings', label: 'Settings' },
];

export function App() {
  const [tab, setTab] = useState<Tab>('profile');
  const [seeded, setSeeded] = useState<boolean | null>(null);

  useEffect(() => {
    getProfile().then((p) => setSeeded(isProfileSeeded(p)));
  }, []);

  return (
    <main className="app">
      <header>
        <h1>LazyFill</h1>
        <p>Set up your info once. Stop retyping it.</p>
      </header>

      {seeded === false && (
        <div className="banner">
          <div>
            <strong>Welcome.</strong> Start by filling in the essentials —
            name, email, phone, address — under <em>Profile</em>. The
            extension auto-saves as you type.
          </div>
          <button
            type="button"
            className="ghost"
            onClick={() => setSeeded(true)}
          >
            Dismiss
          </button>
        </div>
      )}

      <nav role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? 'active' : ''}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <section className="panel">
        {tab === 'profile' && <ProfileSection />}
        {tab === 'documents' && <DocumentsSection />}
        {tab === 'answers' && <AnswerBankSection />}
        {tab === 'settings' && <SettingsSection />}
      </section>

      <footer>
        <small>v{chrome.runtime.getManifest().version} · local-first · BYOK</small>
      </footer>
    </main>
  );
}
