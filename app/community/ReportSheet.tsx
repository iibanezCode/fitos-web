'use client';
import { useEffect, useRef, useState } from 'react';
import { community, REASONS, type Reason } from './api';
import { reasonLabels, reportMessage } from './messages';

export function ReportSheet({ handle, onClose }: { handle: string; onClose: () => void }) {
  const [reason, setReason] = useState<Reason>('harassment');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => { sheet.current?.focus(); }, []);
  async function send() {
    if (busy) return;
    setBusy(true); setError(null);
    try { await community.report({ handle, reason, ...(note.trim() ? { note: note.trim() } : {}) }); setDone(true); }
    catch (e) { setError(reportMessage(e)); }
    setBusy(false);
  }
  return <div className="community-sheet" role="dialog" aria-modal="true" aria-label={`Reportar a @${handle}`} tabIndex={-1} ref={sheet} onKeyDown={e => { if (e.key === 'Escape' && !busy) onClose(); }}>
    <h3>Reportar a @{handle}</h3>
    {done ? <>
      <p className="community-notice" role="status">Hemos recibido tu reporte.</p>
      <div className="community-actions"><button type="button" className="secondary" onClick={onClose}>Cerrar</button></div>
    </> : <>
      <p>Un reporte no cambia por sí mismo vuestra amistad ni bloquea a nadie. No te diremos el resultado.</p>
      <label>Motivo
        <select aria-label="Motivo del reporte" value={reason} onChange={e => setReason(e.target.value as Reason)}>{REASONS.map(r => <option key={r} value={r}>{reasonLabels[r]}</option>)}</select>
      </label>
      <label>Nota (opcional)
        <textarea aria-label="Nota del reporte" maxLength={500} value={note} onChange={e => setNote(e.target.value.slice(0, 500))} />
      </label>
      <p className="community-muted" aria-live="polite">{note.length} de 500 caracteres</p>
      {error && <p className="community-field-error" role="alert">{error}</p>}
      <div className="community-actions"><button type="button" disabled={busy} onClick={() => void send()}>Enviar reporte</button><button type="button" className="secondary" disabled={busy} onClick={onClose}>Cancelar</button></div>
    </>}
  </div>;
}
