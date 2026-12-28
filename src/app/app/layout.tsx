import React from 'react';
import { RiderShell } from '@/components/shells/RiderShell';

export default function RiderLayout({ children }: { children: React.ReactNode }) {
  return <RiderShell>{children}</RiderShell>;
}
