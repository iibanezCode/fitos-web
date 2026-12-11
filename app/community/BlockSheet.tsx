'use client';
import { useEffect, useRef, useState } from 'react';
import { community } from './api';
import { blockMessage } from './messages';

export function BlockSheet({ handle, onClose, onBlocked }: { handle: string; onClose: () => void; onBlocked: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => { sheet.current?.focus(); }, []);
  async function confirm() {
    if (busy) return;
    setBusy(true); setError(null);
    try { await community.block(handle); onBlocked(); }
    catch (e) { setError(blockMessage(e)); setBusy(false); }
  }
  return <div className="community-sheet" role="dialog" aria-modal="true" aria-label={`Bloquear a @${handle}`} tabIndex={-1} ref={sheet} onKeyDown={e => { if (e.key === 'Escape' && !busy) onClose(); }}>
    <h3>Bloquear a @{handle}</h3>
    <p>El bloqueo se aplica a la vez en los dos sentidos. Dejaréis de ser amigos, se cancelarán las solicitudes pendientes y ninguno verá el perfil del otro. Puedes deshacerlo desde Miembros bloqueados, pero la amistad no se restablece. @{handle} no recibirá ningún aviso.</p>
    {error && <p className="community-field-error" role="alert">{error}</p>}
    <div className="community-actions"><button type="button" className="danger" disabled={busy} onClick={() => void confirm()}>Bloquear</button><button type="button" className="secondary" disabled={busy} onClick={onClose}>Cancelar</button></div>
  </div>;
}
