'use client';
import { useState } from 'react';
import { ConfirmDialog } from '../ui';
import { community } from './api';
import { blockMessage } from './messages';

export function BlockSheet({ handle, opener, onClose, onBlocked }: { handle: string; onClose: () => void; onBlocked: () => void; opener?: HTMLElement | null }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function confirm() {
    if (busy) return;
    setBusy(true); setError(null);
    try { await community.block(handle); onBlocked(); }
    catch (e) { setError(blockMessage(e)); setBusy(false); }
  }
  return <ConfirmDialog title={`Bloquear a @${handle}`} confirmLabel="Bloquear" busy={busy} error={error} opener={opener} onConfirm={() => void confirm()} onCancel={onClose}>
    El bloqueo se aplica a la vez en los dos sentidos. Dejaréis de ser amigos, se cancelarán las solicitudes pendientes y ninguno verá el perfil del otro. Puedes deshacerlo desde Miembros bloqueados, pero la amistad no se restablece. @{handle} no recibirá ningún aviso.
  </ConfirmDialog>;
}
