'use client';
import { useState } from 'react';
import { Button, Card, Field } from '../ui';
import { community } from './api';
import { addMessage } from './messages';

export function AddFriend({ onSent }: { onSent: () => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [needsHandle, setNeedsHandle] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const handle = value.trim().replace(/^@/, '').toLowerCase();
    setSent(null); setNeedsHandle(false);
    if (!handle) { setError('Escribe el nombre de usuario de tu amigo.'); return; }
    setBusy(true); setError(null);
    try { const r = await community.sendRequest(handle); setSent(r.to.handle); setValue(''); onSent(); }
    catch (e) { setError(addMessage(e)); setNeedsHandle((e as { code?: string }).code === 'handle_required'); }
    setBusy(false);
  }
  function chooseHandle() {
    const el = document.getElementById('community-handle');
    el?.scrollIntoView?.({ block: 'start' });
    el?.querySelector('input')?.focus();
  }
  return <Card as="section" aria-labelledby="add-title">
    <h2 id="add-title">Añadir amigo</h2>
    <p>Añade a alguien con su nombre de usuario exacto. Recibirá tu solicitud y decidirá si la acepta. No hay búsqueda ni directorio.</p>
    <p className="community-status" role="status">{sent ? `Solicitud enviada a @${sent}` : ''}</p>
    <form className="community-form" onSubmit={e => void submit(e)} noValidate>
      <Field label="Nombre de usuario de tu amigo" value={value} onChange={e => setValue(e.target.value)} placeholder="por ejemplo, bea_run" autoComplete="off" autoCapitalize="none" error={error ?? undefined} />
      <div className="community-actions">
        {needsHandle && <Button onClick={chooseHandle}>Elegir mi nombre de usuario</Button>}
        <Button type="submit" variant="primary" busy={busy}>Enviar solicitud</Button>
      </div>
    </form>
  </Card>;
}
