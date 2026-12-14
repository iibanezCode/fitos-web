import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ProGuard } from '../professional/ProGuard';
import { ProShell } from '../professional/ProShell';

export const metadata: Metadata = { title: 'FitOS Profesional', robots: { index: false, follow: false } };

export default function ProLayout({ children }: { children: ReactNode }) {
  return <ProGuard><ProShell>{children}</ProShell></ProGuard>;
}
