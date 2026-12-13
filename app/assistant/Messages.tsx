import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Dumbbell, Utensils } from 'lucide-react';
import { Badge, Button, ButtonLink, Callout, Card, Chip, ConfirmDialog, ListRow, Stat } from '../ui';
import { Mark } from '../shell/Logo';
import type { AssistantMessage } from './types';
import type { AssistantAction } from './types';
import { assistant, actionMessage, validAction } from './api';
import { formatDate, formatFigure, formatRange } from './format';

/** The compact mark and «Asistente» over each answer; the mark is decorative. */
export function Speaker() {
  return <p className="assistant-speaker"><span className="assistant-avatar" aria-hidden="true"><Mark /></span>Asistente</p>;
}

/** The supervised proposal (DESIGN.md «Assistant»): a raised card with Revisar and Descartar. */
export function ActionCard({ value }: { value: Record<string, unknown> }) {
  const [action, setAction] = useState<AssistantAction | null>(validAction(value) ? value : null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [asking, setAsking] = useState(false);
  const discardButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!validAction(value)) return; let active = true; assistant.getAction(value.id).then(result => { if (active) { setAction(result); setError(''); } }, cause => { if (active) { setAction(null); setError(actionMessage(cause)); } }); return () => { active = false; }; }, [value]);
  if (!action) return error ? <Callout tone="error" alert title={error} /> : null;
  const refresh = async () => { try { setAction(await assistant.getAction(action.id)); } catch (cause) { setAction(null); setError(actionMessage(cause)); } };
  const discard = async () => { setAsking(false); setBusy(true); setError(''); try { await assistant.discardAction(action.id); setAction({ ...action, status: 'discarded' }); } catch { await refresh(); } finally { setBusy(false); } };
  const href = action.type === 'log_meal' ? '/app/nutricion/anadir?ai_action=' : '/app/entreno/rutinas/nueva?ai_action=';
  const missing = action.type === 'log_meal' ? action.payload.unmatched : action.payload.rejected;
  return <Card as="section" variant="raised" aria-label="Acción propuesta">
    <p className="assistant-eyebrow">Propuesta</p>
    <h3 className="assistant-action-title">{action.type === 'log_meal' ? 'Registrar comida' : 'Crear rutina'}</h3>
    {action.type === 'create_routine' && <p className="assistant-action-name">{action.payload.name}</p>}
    <Card as="ul">{action.type === 'log_meal'
      ? action.payload.entries.map((entry, i) => <ListRow key={i} title={entry.name} value={`${entry.quantity} ${entry.unit}`} />)
      : action.payload.exercises.map((exercise, i) => <ListRow key={i} title={exercise.name} value={`${exercise.sets} series, ${exercise.reps} repeticiones`} />)}</Card>
    {missing.length > 0 && <Callout tone="caution" title={`Sin identificar: ${missing.join(', ')}`} />}
    {action.status === 'pending'
      ? <div className="assistant-action-controls"><ButtonLink variant="primary" href={href + encodeURIComponent(action.id)}>Revisar</ButtonLink><Button ref={discardButton} disabled={busy} onClick={() => setAsking(true)}>{busy ? 'Descartando…' : 'Descartar'}</Button></div>
      : <p className="assistant-action-status" role="status"><Badge tone={action.status === 'accepted' ? 'positive' : 'neutral'}>{action.status === 'accepted' ? 'Guardada' : 'Descartada'}</Badge></p>}
    {error && <Callout tone="error" alert title={error} />}
    {/* Rendered in the body, outside the chat's live log, so it is announced once (T05 advisory). */}
    {asking && createPortal(<ConfirmDialog title="¿Descartar esta propuesta?" confirmLabel="Descartar" opener={discardButton.current} onConfirm={() => void discard()} onCancel={() => setAsking(false)} />, document.body)}
  </Card>;
}

/** The messages of a conversation: answers in carved wells under the mark, the member's in solid colour. */
export function Messages({ messages }: { messages: AssistantMessage[] }) {
  return <div className="assistant-messages">{messages.map(item => <article key={item.id} className={'assistant-message ' + item.role}>
    {item.role === 'user' ? <p className="sr-only">Tú</p> : <Speaker />}
    <div className="assistant-bubble">
      <p className="assistant-message-text">{item.text}</p>
      {item.refusal !== 'medical' && <>
        {item.range && <p className="assistant-range">{formatRange(item.range)}</p>}
        {item.facts.length > 0 && <div className="assistant-facts"><p className="assistant-facts-title">Calculado por el servidor</p><div className="assistant-facts-grid">{item.facts.map((fact, i) => <Stat key={i} label={fact.label} value={formatFigure(fact.value, fact.unit)} />)}</div></div>}
        {item.sources.length > 0 && <div className="assistant-sources" role="group" aria-label="Fuentes">{item.sources.map((source, i) => <Chip key={source.kind + ':' + ('id' in source ? source.id : source.date) + ':' + i} icon={source.kind === 'workout' ? <Dumbbell /> : <Utensils />}>{source.kind === 'workout' ? 'Entreno' : `Nutrición · ${formatDate(source.date)}`}</Chip>)}</div>}
        {item.action && <ActionCard value={item.action} />}
      </>}
    </div>
  </article>)}</div>;
}
