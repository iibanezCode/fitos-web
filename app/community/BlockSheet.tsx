'use client';
import { useState } from 'react';
import { community } from './api';
import { blockMessage } from './messages';
import { Sheet } from './Sheet';

export function BlockSheet({ handle, opener, onClose, onBlocked }: { handle: string; onClose: () => void; onBlocked: () => void; opener?: HTMLElement | null }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function confirm() {
    if (busy) return;
    setBusy(true); setError(null);
    try { await community.block(handle); onBlocked(); }
    catch (e) { setError(blockMessage(e)); setBusy(false); }
  }
  return <Sheet label={`Bloquear a @${handle}`} busy={busy} opener={opener} onClose={onClose}>
    <h3>Bloquear a @{handle}</h3>
    <p>El bloqueo se aplica a la vez en los dos sentidos. Dejaréis de ser amigos, se cancelarán las solicitudes pendientes y ninguno verá el perfil del otro. Puedes deshacerlo desde Miembros bloqueados, pero la amistad no se restablece. @{handle} no recibirá ningún aviso.</p>
    {error && <p className="community-field-error" role="alert">{error}</p>}
    <div className="community-actions"><button type="button" className="danger" disabled={busy} onClick={() => void confirm()}>Bloquear</button><button type="button" className="secondary" data-autofocus disabled={busy} onClick={onClose}>Cancelar</button></div>
  </Sheet>;
}
