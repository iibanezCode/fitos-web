'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { collaboration, type Specialty } from '../collaboration/api';
import { Button, Callout, Skeleton } from '../ui';

export type Professional = { name: string; email: string; specialty: Specialty };
const ProContext = createContext<Professional | null>(null);
export const useProfessional = () => useContext(ProContext);

// The professional session is checked through GET /api/pro/me only: a member session answers
// 403 not_a_professional and goes to the member app, no session goes to the login (PRO-R09).
export function ProGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<{ status: 'loading' | 'ready' | 'off' | 'error'; pro?: Professional }>({ status: 'loading' });
  const check = useCallback(async () => {
    setState((s) => (s.status === 'ready' ? s : { status: 'loading' }));
    try { setState({ status: 'ready', pro: await collaboration.me() }); }
    catch (e) {
      const { status, code } = e as { status?: number; code?: string };
      if (status === 401) router.replace('/login?next=' + encodeURIComponent(pathname));
      else if (status === 403 && code === 'not_a_professional') router.replace('/app/hoy');
      else if (status === 404) setState({ status: 'off' });
      else setState((s) => (s.status === 'ready' ? s : { status: 'error' }));
    }
  }, [router, pathname]);
  useEffect(() => { void check(); }, [check]);
  if (state.status === 'loading') return <Skeleton variant="page" label="Comprobando tu sesión…" />;
  if (state.status === 'off') return <div className="pro-guard"><Callout tone="info" title="Esta sección no está disponible." /></div>;
  if (state.status === 'error') return <div className="pro-guard"><Callout tone="error" alert title="No se ha podido comprobar tu sesión." actions={<Button variant="primary" onClick={() => void check()}>Volver a intentar</Button>} /></div>;
  return <ProContext.Provider value={state.pro ?? null}>{children}</ProContext.Provider>;
}
