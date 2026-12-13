'use client';
import { Utensils } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, ButtonLink, Callout, Card, Skeleton, EmptyState} from '../ui';
import { nutrition, NutritionError, targetMessage } from './api';
import { date, kcal, macro } from './format';
import { TargetForm } from './TargetForm';
import { TargetHistory } from './TargetHistory';
import type { Target, TargetInput } from './types';
import './nutrition.css';

type Load = { status: 'loading' } | { status: 'error'; error: unknown } | { status: 'ready'; target: Target | null; history: Target[] };

export function Objetivo() {
  const [state, setState] = useState<Load>({ status: 'loading' }), [attempt, setAttempt] = useState(0), [warning, setWarning] = useState(false);
  useEffect(() => { let active = true; setState({ status: 'loading' }); Promise.all([nutrition.target(), nutrition.targets()]).then(([current, history]) => { if (active) setState({ status: 'ready', target: current.target, history }); }, error => { if (active) setState({ status: 'error', error }); }); return () => { active = false; }; }, [attempt]);
  const reload = () => { setWarning(false); setAttempt(value => value + 1); };
  async function save(input: TargetInput) {
    const { target } = await nutrition.setTarget(input);
    setWarning(target.coherence_warning);
    setState(old => old.status === 'ready' ? { status: 'ready', target, history: old.history } : { status: 'ready', target, history: [] });
    try { const [current, history] = await Promise.all([nutrition.target(), nutrition.targets()]); setState({ status: 'ready', target: current.target ?? target, history }); } catch { }
  }
  if (state.status === 'loading') return <Skeleton variant="card" label="Cargando tu objetivo…"/>;
  if (state.status === 'error') {
    const unauthorized = state.error instanceof NutritionError && state.error.status === 401;
    return <Callout tone="error" alert title={targetMessage(state.error)} actions={unauthorized ? <ButtonLink href="/login">Iniciar sesión</ButtonLink> : <Button onClick={reload}>Volver a cargar</Button>} />;
  }
  const target = state.target;
  return <section className="nutrition-goal">
    <Card as="section" aria-label="Objetivo activo">
      <h2>Objetivo activo</h2>
      {target ? <><p className="nutrition-target-values"><strong>{kcal(target.kcal)} kcal</strong> · P {macro(target.protein)} g · C {macro(target.carbs)} g · G {macro(target.fat)} g{target.fiber !== null && ` · Fibra ${macro(target.fiber)} g`}</p><p className="nutrition-muted">{target.source === 'self' ? 'Definido por ti' : target.source} · Desde el {date(target.effective_from)}</p></> : <EmptyState icon={Utensils} title="Aún no has definido un objetivo" />}
    </Card>
    {warning && <div role="status"><Callout tone="caution" title="Las calorías no coinciden con los macros (más de un 20 % de diferencia). Se ha guardado igualmente." /></div>}
    <TargetForm target={target} onSaved={save} />
    <TargetHistory targets={state.history} />
  </section>;
}
