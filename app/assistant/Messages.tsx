import { useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '../ui';
import type { AssistantMessage } from './types';
import type { AssistantAction } from './types';
import { assistant, actionMessage, validAction } from './api';
import { formatDate, formatFigure, formatRange } from './format';

export function ActionCard({ value }: { value: Record<string, unknown> }) {
  const [action, setAction] = useState<AssistantAction | null>(validAction(value) ? value : null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [asking, setAsking] = useState(false);
  const discardButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!validAction(value)) return; let active = true; assistant.getAction(value.id).then(result => { if (active) { setAction(result); setError(''); } }, cause => { if (active) { setAction(null); setError(actionMessage(cause)); } }); return () => { active = false; }; }, [value]);
  if (!action) return error ? <p role="alert">{error}</p> : null;
  const refresh = async () => { try { setAction(await assistant.getAction(action.id)); } catch (cause) { setAction(null); setError(actionMessage(cause)); } };
  const discard = async () => { setAsking(false); setBusy(true); setError(''); try { await assistant.discardAction(action.id); setAction({ ...action, status: 'discarded' }); } catch { await refresh(); } finally { setBusy(false); } };
  const href = action.type === 'log_meal' ? '/app/nutricion/anadir?ai_action=' : '/app/entreno/rutinas/nueva?ai_action=';
  return <section className="assistant-action" aria-label="Acción propuesta"><h3>{action.type === 'log_meal' ? 'Registrar comida' : 'Crear rutina'}</h3>
    {action.type === 'log_meal' ? <><ul>{action.payload.entries.map((entry, i) => <li key={i}>{entry.name} · {entry.quantity} {entry.unit}</li>)}</ul>{action.payload.unmatched.length > 0 && <p>Sin identificar: {action.payload.unmatched.join(', ')}</p>}</> : <><p>{action.payload.name}</p><ul>{action.payload.exercises.map((exercise, i) => <li key={i}>{exercise.name} · {exercise.sets} series, {exercise.reps} repeticiones</li>)}</ul>{action.payload.rejected.length > 0 && <p>Sin identificar: {action.payload.rejected.join(', ')}</p>}</>}
    {action.status === 'pending' ? <div className="assistant-action-controls"><a href={href + encodeURIComponent(action.id)}>Revisar</a><button ref={discardButton} type="button" disabled={busy} onClick={() => setAsking(true)}>{busy ? 'Descartando…' : 'Descartar'}</button></div> : <p role="status">{action.status === 'accepted' ? 'Guardada' : 'Descartada'}</p>}
    {error && <p role="alert">{error}</p>}
    {asking && <ConfirmDialog title="¿Descartar esta propuesta?" confirmLabel="Descartar" opener={discardButton.current} onConfirm={() => void discard()} onCancel={() => setAsking(false)} />}
  </section>;
}

export function Messages({ messages }: { messages: AssistantMessage[] }) {
  return <div className="assistant-messages" aria-live="polite">{messages.map(item => <article key={item.id} className={'assistant-message ' + item.role}>
    <p className="assistant-speaker">{item.role === 'user' ? 'Tú' : 'Asistente'}</p>
    <p className="assistant-message-text">{item.text}</p>
    {item.refusal !== 'medical' && <>
      {item.range && <p className="assistant-range">{formatRange(item.range)}</p>}
      {item.facts.length > 0 && <div className="assistant-facts"><p>Calculado por el servidor</p><dl>{item.facts.map((fact, i) => <div key={i}><dt>{fact.label}</dt><dd>{formatFigure(fact.value, fact.unit)}</dd></div>)}</dl></div>}
      {item.sources.length > 0 && <div className="assistant-sources" aria-label="Fuentes">{item.sources.map((source, i) => <span key={source.kind + ':' + ('id' in source ? source.id : source.date) + ':' + i}>{source.kind === 'workout' ? 'Entreno' : `Nutrición · ${formatDate(source.date)}`}</span>)}</div>}
      {item.action && <ActionCard value={item.action} />}
    </>}
  </article>)}</div>;
}
