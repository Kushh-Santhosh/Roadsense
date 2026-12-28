import React from 'react';
import { GovShell } from '@/components/shells/GovShell';

export default function GovLayout({ children }: { children: React.ReactNode }) {
  return <GovShell>{children}</GovShell>;
}
