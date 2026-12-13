"use client";
import { useId } from 'react';
import { ChevronLeft, Sparkles, Trash2 } from 'lucide-react';
import { Card, IconButton, ListRow, EmptyState } from '../ui';
import type { ConversationSummary } from './types';
import { formatTimestamp } from './format';

type Props = {
  id: string; backId: string; rows: ConversationSummary[]; selected: string | null; busy: boolean; timezone: string;
  onSelect: (id: string) => void; onBack: () => void; onDelete: (id: string, trigger: HTMLButtonElement) => void;
};

function Row({ row, selected, busy, timezone, onSelect, onDelete }: { row: ConversationSummary } & Pick<Props, 'busy' | 'timezone' | 'onSelect' | 'onDelete'> & { selected: boolean }) {
  const titleId = useId();
  // The delete button keeps the name «Eliminar»; the title describes it (product owner, 2026-12-13).
  return <ListRow title={<span id={titleId}>{row.title}</span>} detail={formatTimestamp(row.last_message_at, timezone)} selected={selected} disabled={busy} onSelect={() => onSelect(row.id)}
    action={<IconButton variant="quiet" label="Eliminar" icon={<Trash2 />} aria-describedby={titleId} disabled={busy} onClick={event => onDelete(row.id, event.currentTarget)} />} />;
}

/** The conversation list: a carved list with the selected row raised; below 768 px its own view. */
export function Conversations({ id, backId, rows, selected, busy, timezone, onSelect, onBack, onDelete }: Props) {
  return <aside id={id} className="assistant-conversations" aria-label="Conversaciones">
    <div className="assistant-list-head">
      <span className="assistant-only-mobile"><IconButton id={backId} label="Volver" icon={<ChevronLeft />} onClick={onBack} /></span>
      <h2>Conversaciones</h2>
    </div>
    {rows.length === 0 ? <EmptyState icon={Sparkles} title="Aún no hay conversaciones." /> : <div className="assistant-list">
      <Card as="ul">{rows.map(row => <Row key={row.id} row={row} selected={selected === row.id} busy={busy} timezone={timezone} onSelect={onSelect} onDelete={onDelete} />)}</Card>
    </div>}
  </aside>;
}
