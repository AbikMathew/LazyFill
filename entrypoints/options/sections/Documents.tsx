import { useEffect, useRef, useState } from 'react';
import {
  type StoredDocument,
  addDocument,
  deleteDocument,
  getDocumentBlob,
  listDocuments,
} from '~/src/storage';
import { SelectField, TextField } from '../components/Field';
import { Section } from '../components/Section';

export function DocumentsSection() {
  const [docs, setDocs] = useState<StoredDocument[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listDocuments().then(setDocs);
  }, []);

  const refresh = () => listDocuments().then(setDocs);

  async function onFile(file: File, kind: StoredDocument['kind'], label: string) {
    setUploading(true);
    try {
      await addDocument(
        {
          kind,
          label: label || file.name,
          filename: file.name,
          mime: file.type || 'application/octet-stream',
          size_bytes: file.size,
        },
        file,
      );
      await refresh();
    } finally {
      setUploading(false);
    }
  }

  async function onDownload(doc: StoredDocument) {
    const blob = await getDocumentBlob(doc.id);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onDelete(doc: StoredDocument) {
    await deleteDocument(doc.id);
    await refresh();
  }

  if (!docs) return <p className="muted">Loading…</p>;

  return (
    <div>
      <Section
        title="Upload"
        description="CV variants, cover letters, photo, transcripts. Blobs live in IndexedDB on this machine only."
      >
        <UploadForm
          uploading={uploading}
          onSubmit={onFile}
          fileInputRef={fileInputRef}
        />
      </Section>

      <Section title="Library">
        {docs.length === 0 ? (
          <p className="muted small">No documents yet.</p>
        ) : (
          <ul className="doc-list">
            {docs.map((d) => (
              <li key={d.id} className="doc-item">
                <div className="doc-info">
                  <span className="doc-label">{d.label}</span>
                  <span className="doc-meta">
                    {d.kind} · {d.filename} · {formatBytes(d.size_bytes)}
                  </span>
                </div>
                <div className="doc-actions">
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => onDownload(d)}
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    className="ghost danger"
                    onClick={() => onDelete(d)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function UploadForm({
  uploading,
  onSubmit,
  fileInputRef,
}: {
  uploading: boolean;
  onSubmit: (file: File, kind: StoredDocument['kind'], label: string) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
}) {
  const [kind, setKind] = useState<StoredDocument['kind']>('resume');
  const [label, setLabel] = useState('');
  const [pending, setPending] = useState<File | null>(null);

  return (
    <div className="upload-form">
      <div className="upload-form-row">
        <SelectField
          label="Kind"
          value={kind}
          onChange={(v) => setKind(v)}
          options={[
            { value: 'resume', label: 'Resume / CV' },
            { value: 'cover_letter', label: 'Cover letter' },
            { value: 'photo', label: 'Photo' },
            { value: 'transcript', label: 'Transcript' },
            { value: 'other', label: 'Other' },
          ]}
        />
        <TextField
          label="Label"
          value={label}
          placeholder="e.g. Frontend-focused CV"
          onChange={setLabel}
        />
      </div>
      <div className="upload-form-row upload-form-file">
        <input
          ref={fileInputRef}
          type="file"
          className="file-input"
          onChange={(e) => setPending(e.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          className="primary"
          disabled={!pending || uploading}
          onClick={() => {
            if (pending) {
              onSubmit(pending, kind, label);
              setPending(null);
              setLabel('');
              if (fileInputRef.current) fileInputRef.current.value = '';
            }
          }}
        >
          {uploading ? 'Uploading…' : 'Upload'}
        </button>
      </div>
    </div>
  );
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
