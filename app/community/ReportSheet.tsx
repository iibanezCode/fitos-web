'use client';
import { useState } from 'react';
import { Button, Callout, Select, Sheet, Textarea } from '../ui';
import { community, REASONS, type Reason } from './api';
import { reasonLabels, reportMessage } from './messages';

export function ReportSheet({ handle, opener, onClose }: { handle: string; onClose: () => void; opener?: HTMLElement | null }) {
  const [reason, setReason] = useState<Reason>('harassment');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function send() {
    if (busy) return;
    setBusy(true); setError(null);
    try { await community.report({ handle, reason, ...(note.trim() ? { note: note.trim() } : {}) }); setDone(true); }
    catch (e) { setError(reportMessage(e)); }
    setBusy(false);
  }
  if (done) return <Sheet title={`Reportar a @${handle}`} opener={opener} onClose={onClose} actions={<Button onClick={onClose}>Cerrar</Button>}>
    <p className="community-notice" role="status">Hemos recibido tu reporte.</p>
  </Sheet>;
  return <Sheet title={`Reportar a @${handle}`} busy={busy} opener={opener} onClose={onClose}
    actions={<><Button disabled={busy} onClick={onClose}>Cancelar</Button><Button variant="primary" disabled={busy} onClick={() => void send()}>Enviar reporte</Button></>}>
    <p>Un reporte no cambia por sí mismo vuestra amistad ni bloquea a nadie. No te diremos el resultado.</p>
    <Select label="Motivo" aria-label="Motivo del reporte" data-autofocus value={reason} onChange={e => setReason(e.target.value as Reason)}>{REASONS.map(r => <option key={r} value={r}>{reasonLabels[r]}</option>)}</Select>
    <Textarea label="Nota (opcional)" aria-label="Nota del reporte" maxLength={500} value={note} onChange={e => setNote(e.target.value.slice(0, 500))} />
    <p className="community-muted" aria-live="polite">{note.length} de 500 caracteres</p>
    {error && <Callout tone="error" alert title={error} />}
  </Sheet>;
}
