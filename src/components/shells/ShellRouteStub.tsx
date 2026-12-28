import React from 'react';

export function ShellRouteStub({
  title,
  description,
  phase,
}: {
  title: string;
  description: string;
  phase: string;
}) {
  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 space-y-2">
        <span className="inline-flex rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-2.5 py-0.5 text-xs font-medium text-[var(--rs-text-muted)]">
          {phase}
        </span>
        <h1 className="text-xl font-bold tracking-tight text-[var(--rs-text)]">{title}</h1>
        <p className="text-sm text-[var(--rs-text-muted)]">{description}</p>
      </div>
    </div>
  );
}
