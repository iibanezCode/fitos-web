'use client';
import { Plus, Utensils } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useProfile } from '../account/ProfileProvider';
import { Badge, Button, ButtonLink, Callout, Card, Skeleton, EmptyState} from '../ui';
import { nutrition, NutritionError, nutritionMessage } from './api';
import { DateStrip } from './DateStrip';
import { DaySummary } from './DaySummary';
import { EntrySheet } from './EntrySheet';
import { kcal, macro } from './format';
import type { Entry, NutritionDay } from './types';
import './nutrition.css';

type State = { day: NutritionDay | null; error: unknown; loading: boolean };
const unitLabel = (value: string, amount?: number | null) => value === 'serving' ? (amount === 1 ? 'ración' : 'raciones') : value;

export function Day({ selectedDate }: { selectedDate?: string }) {
  const profile = useProfile(), zone = profile.profile?.timezone || 'Europe/Madrid';
  const [state, setState] = useState<State>({ day: null, error: null, loading: true }), [attempt, setAttempt] = useState(0), generation = useRef(0);
  const [editing, setEditing] = useState<{ entry: Entry; mealId: string } | null>(null), [confirm, setConfirm] = useState<string | null>(null), [actionError, setActionError] = useState('');
  useEffect(() => {
    if (profile.status !== 'ready' && profile.status !== 'error') return;
    const id = ++generation.current;
    setState({ day: null, error: null, loading: true });
    nutrition.day(selectedDate).then(day => { if (id === generation.current) setState({ day, error: null, loading: false }); }, error => { if (id === generation.current) setState({ day: null, error, loading: false }); });
    return () => { generation.current++; };
  }, [profile.status, zone, selectedDate, attempt]);
  const reload = () => setAttempt(value => value + 1);
  async function remove(id: string) {
    setActionError('');
    try { await nutrition.deleteEntry(id); setConfirm(null); reload(); }
    catch (cause) { if (cause instanceof NutritionError && cause.status === 404) { setActionError('Ese registro ya no existe'); setConfirm(null); reload(); } else setActionError(nutritionMessage(cause)); }
  }
  const unauthorized = state.error instanceof NutritionError && state.error.status === 401, day = state.day;
  return <section className="nutrition-day" aria-label="Día de nutrición">
    {profile.status !== 'ready' && profile.status !== 'error' || state.loading ? <Skeleton variant="list" label="Cargando nutrición…"/>
      : state.error ? <Callout tone="error" alert title={nutritionMessage(state.error)} actions={unauthorized ? <ButtonLink href="/login">Iniciar sesión</ButtonLink> : <Button onClick={reload}>Volver a cargar</Button>} />
        : day && <>
          <DateStrip selected={day.date} zone={zone} />
          {day.readonly && <Callout tone="info" title="Día futuro · Solo lectura" />}
          <DaySummary totals={day.totals} target={day.target} remaining={day.remaining} />
          {actionError && <Callout tone="error" alert title={actionError} />}
          <div className="nutrition-day-links"><ButtonLink variant="tertiary" href="/app/nutricion/comidas">Gestionar comidas</ButtonLink></div>
          {!day.readonly && day.totals === null && <Card><EmptyState icon={Utensils} title="Aún no hay comidas" action={<ButtonLink variant="primary" href={`/app/nutricion/anadir?fecha=${day.date}`}>Añadir alimento</ButtonLink>} /></Card>}
          {day.meals.map(meal => <section className="nutrition-meal" key={meal.meal_id} aria-label={meal.name}>
            <Card>
              <header className="nutrition-meal-header"><h2>{meal.name}</h2>{!day.readonly && <ButtonLink icon={<Plus />} href={`/app/nutricion/anadir?fecha=${day.date}&comida=${encodeURIComponent(meal.meal_id)}`}>Añadir alimento</ButtonLink>}</header>
              {meal.entries.length === 0 ? <p className="nutrition-muted">Sin registros todavía</p> : <ul className="nutrition-entries">{meal.entries.map(entry => <li key={entry.id}>
                <div className="nutrition-entry-name"><strong>{entry.name}</strong>{entry.quantity !== null && entry.unit !== null && <span className="nutrition-muted"> · {macro(entry.quantity)} {unitLabel(entry.unit, entry.quantity)}</span>}{entry.source === 'manual_quick' && <Badge>Entrada rápida</Badge>}{entry.recipe_id && <Badge tone="positive">Receta</Badge>}</div>
                <div className="nutrition-entry-values"><strong>{kcal(entry.kcal)} kcal</strong><span>P {macro(entry.protein)} g · C {macro(entry.carbs)} g · G {macro(entry.fat)} g</span></div>
                {!day.readonly && <div className="nutrition-entry-actions"><Button onClick={() => setEditing({ entry, mealId: meal.meal_id })}>Editar</Button>{confirm === entry.id ? <><span>¿Eliminar este registro?</span><Button variant="danger" onClick={() => remove(entry.id)}>Confirmar eliminación</Button><Button onClick={() => setConfirm(null)}>Cancelar</Button></> : <Button variant="danger" onClick={() => setConfirm(entry.id)}>Eliminar</Button>}</div>}
              </li>)}</ul>}
            </Card>
          </section>)}
          {editing && <EntrySheet entry={editing.entry} mealId={editing.mealId} meals={day.meals} onClose={() => setEditing(null)} onChanged={() => { setEditing(null); reload(); }} onMissing={() => { setEditing(null); setActionError('Ese registro ya no existe'); reload(); }} />}
        </>}
  </section>;
}
