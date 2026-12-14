'use client';
import { useEffect, useState } from 'react';
import { Badge, Button, ButtonLink, Callout, Card, PageHeader, Segmented, Skeleton } from '../ui';
import { collaboration, type ClientSummary, type Scope } from '../collaboration/api';
import { fileMessage, SCOPE_LABEL, shortDate } from '../collaboration/format';
import { NutritionView, ProgressView, SummaryView, TrainingView, type ScopeData } from './ClientScopes';
import './professional.css';
import './clientfile.css';

export type FileTab = 'resumen' | 'entreno' | 'nutricion' | 'progreso';
const TAB_SCOPE: Record<Exclude<FileTab, 'resumen'>, Scope> = { entreno: 'training', nutricion: 'nutrition', progreso: 'progress' };
const TAB_SLUG: Record<Scope, string> = { training: 'entreno', nutrition: 'nutricion', progress: 'progreso' };
const ORDER: Scope[] = ['training', 'nutrition', 'progress'];

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'withdrawn' }
  | { kind: 'denied'; summary: ClientSummary; scope: Scope }
  | { kind: 'ready'; summary: ClientSummary; data: ScopeData };

// The client file (PRO-R09). The grants come from the summary on every load: the tabs hold only the
// granted scopes, a scope outside them is the access-not-granted state, and a 404 anywhere means the
// relation is gone, so every value on screen is dropped before the withdrawn state shows.
export function ClientFile({ id, tab }: { id: string; tab: FileTab }) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ kind: 'loading' });
    (async () => {
      try {
        const summary = await collaboration.summary(id);
        if (!live) return;
        if (tab === 'resumen') { setState({ kind: 'ready', summary, data: { scope: 'summary' } }); return; }
        const scope = TAB_SCOPE[tab];
        if (!summary.scopes.includes(scope)) { setState({ kind: 'denied', summary, scope }); return; }
        const data: ScopeData = scope === 'training' ? { scope, body: await collaboration.training(id) } : scope === 'nutrition' ? { scope, body: await collaboration.nutrition(id) } : { scope, body: await collaboration.progress(id) };
        if (live) setState({ kind: 'ready', summary, data });
      } catch (e) {
        if (!live) return;
        const { status, code } = e as { status?: number; code?: string };
        if (status === 404) setState({ kind: 'withdrawn' });
        else if (status === 403 && code === 'scope_not_granted' && tab !== 'resumen') {
          // The grant was removed after the summary: show the same state without the stale scope data.
          void collaboration.summary(id).then((summary) => live && setState({ kind: 'denied', summary, scope: TAB_SCOPE[tab] }), () => live && setState({ kind: 'withdrawn' }));
        } else setState({ kind: 'error', message: fileMessage(code ?? '') });
      }
    })();
    return () => { live = false; };
  }, [id, tab, attempt]);

  if (state.kind === 'loading') return <section className="pro-section"><Skeleton variant="lines" label="Cargando la ficha del cliente" /></section>;
  if (state.kind === 'error') return <section className="pro-section"><Callout tone="error" alert title="No se ha podido cargar la ficha" actions={<Button onClick={() => setAttempt((n) => n + 1)}>Reintentar</Button>}>{state.message}</Callout></section>;
  if (state.kind === 'withdrawn') return <section className="pro-section"><PageHeader title="Acceso retirado" /><Card as="section"><p>Este cliente ha retirado tu acceso o ya no está disponible. Ya no puedes ver sus datos y no se conserva ninguna copia.</p><ButtonLink href="/pro/clientes">Volver a Clientes</ButtonLink></Card></section>;
  const { summary } = state;
  const base = `/pro/clientes/${encodeURIComponent(id)}`;
  const options = [{ value: 'resumen', label: 'Resumen', href: base }, ...ORDER.filter((s) => summary.scopes.includes(s)).map((s) => ({ value: TAB_SLUG[s], label: SCOPE_LABEL[s], href: `${base}/${TAB_SLUG[s]}` }))];
  const started = typeof summary.client.started_at === 'string' ? shortDate(summary.client.started_at) : null;
  return <section className="pro-section pro-file">
    <div className="pro-file-head">
      <PageHeader title={summary.client.name} />
      <p className="pro-muted">{started ? `Cliente desde ${started}` : 'Cliente'} <span className="pro-chips">{ORDER.filter((s) => summary.scopes.includes(s)).map((s) => <Badge key={s} tone="neutral">{SCOPE_LABEL[s]}</Badge>)}</span></p>
      <p className="pro-muted">Ficha de solo lectura. No se puede editar ni descargar ningún dato.</p>
    </div>
    <Segmented label="Secciones de la ficha" options={options} value={tab} />
    {state.kind === 'denied'
      ? <Card as="section"><div role="alert"><h2>Acceso no concedido</h2><p>{summary.client.name} no comparte {SCOPE_LABEL[state.scope]} contigo, así que esa sección no está disponible. Puedes volver al resumen.</p><ButtonLink href={base}>Volver al resumen</ButtonLink></div></Card>
      : <FileBody state={state} name={summary.client.name} />}
  </section>;
}

function FileBody({ state, name }: { state: Extract<State, { kind: 'ready' }>; name: string }) {
  const { data, summary } = state;
  if (data.scope === 'summary') return <SummaryView summary={summary} />;
  if (data.scope === 'training') return <TrainingView data={data.body} name={name} />;
  if (data.scope === 'nutrition') return <NutritionView data={data.body} name={name} />;
  return <ProgressView data={data.body} name={name} />;
}
