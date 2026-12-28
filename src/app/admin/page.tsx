import React from 'react';

export default function AdminShellPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-[var(--rs-text)]">
        RoadSense Platform Administration
      </h1>
      <p className="text-sm text-[var(--rs-text-muted)]">
        Manage city corporations, divisions, ward GeoJSON boundaries, officer invitations, SLA
        policies, and demo data resets.
      </p>
    </div>
  );
}
