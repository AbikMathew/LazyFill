import type { ReactNode } from 'react';

export function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="section">
      <header className="section-header">
        <h3>{title}</h3>
        {description && <p className="muted">{description}</p>}
      </header>
      <div className="section-body">{children}</div>
    </div>
  );
}
