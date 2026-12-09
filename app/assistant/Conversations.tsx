import type { ConversationSummary } from './types';
import { formatTimestamp } from './format';

export function Conversations({ rows, selected, busy, timezone, onSelect, onNew, onDelete }: {
  rows: ConversationSummary[]; selected: string | null; busy: boolean; timezone: string;
  onSelect: (id: string) => void; onNew: () => void; onDelete: (id: string, trigger: HTMLButtonElement) => void;
}) {
  return <aside className="assistant-conversations" aria-label="Conversaciones"><div className="assistant-list-head"><h2>Conversaciones</h2><button type="button" disabled={busy} onClick={onNew}>Nueva conversación</button></div>
    {rows.length === 0 && <p>Aún no hay conversaciones.</p>}
    <ul>{rows.map(row => <li key={row.id}>
      <button type="button" className="assistant-conversation" aria-current={selected === row.id ? 'true' : undefined} disabled={busy} onClick={() => onSelect(row.id)}><span>{row.title}</span><small>{formatTimestamp(row.last_message_at, timezone)}</small></button>
      <button type="button" disabled={busy} onClick={e => onDelete(row.id, e.currentTarget)}>Eliminar</button>
    </li>)}</ul>
  </aside>;
}
