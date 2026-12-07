import { ProfileProvider } from '../account/ProfileProvider';
import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { Shell } from '../shell/Shell';
import { SessionGuard } from '../auth/SessionGuard';
export default function AppLayout({children}:{children:ReactNode}) {return <ProfileProvider><Suspense fallback={<p role="status">Comprobando tu sesión…</p>}><SessionGuard><Shell>{children}</Shell></SessionGuard></Suspense></ProfileProvider>;}
