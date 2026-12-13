import { ProfileProvider } from '../account/ProfileProvider';
import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { Shell } from '../shell/Shell';
import { SessionGuard } from '../auth/SessionGuard';
import { Skeleton } from '../ui';
export default function AppLayout({children}:{children:ReactNode}) {return <ProfileProvider><Suspense fallback={<Skeleton variant="page" label="Comprobando tu sesión…"/>}><SessionGuard><Shell>{children}</Shell></SessionGuard></Suspense></ProfileProvider>;}
