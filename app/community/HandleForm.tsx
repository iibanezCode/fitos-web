'use client';
import { useState } from 'react';
import { Avatar, Button, Card, Field } from '../ui';
import { community, type OwnProfile } from './api';
import { handleMessage, longDate } from './messages';

export function HandleForm({ profile, timeZone, onSaved }: { profile: OwnProfile; timeZone?: string; onSaved: (p: OwnProfile) => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const first = profile.handle === null;
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const handle = value.trim().replace(/^@/, '').toLowerCase();
    if (!handle) { setError('Escribe un nombre de usuario.'); return; }
    setBusy(true); setError(null);
    try { const next = await community.setHandle(handle); setValue(''); onSaved(next); }
    catch (e) { setError(handleMessage(e, timeZone)); }
    setBusy(false);
  }
  return <div id="community-handle" className="community-anchor">
    <Card as="section" aria-labelledby="handle-title">
      {first
        ? <><h2 id="handle-title">Elige tu nombre de usuario</h2><p>Aún no tienes nombre de usuario. Con él tus amigos podrán enviarte una solicitud. Nada de tu perfil se muestra a nadie hasta que tú lo decidas.</p></>
        : <><div className="community-identity"><span className="community-avatar" aria-hidden="true"><Avatar name={profile.display_name ?? profile.handle ?? ''} initials={profile.initials} size="lg" /></span><div><h2 id="handle-title">{profile.display_name ?? '@' + profile.handle}</h2><p className="community-muted">@{profile.handle}</p></div></div>
          {profile.handle_available_from && <p>Tu nombre de usuario se puede cambiar a partir del {longDate(profile.handle_available_from, timeZone)}.</p>}</>}
      <form className="community-form" onSubmit={e => void submit(e)} noValidate>
        <Field label={first ? 'Nombre de usuario' : 'Nuevo nombre de usuario'} value={value} onChange={e => setValue(e.target.value)} placeholder="por ejemplo, ana_fit" autoComplete="off" autoCapitalize="none"
          hint="De 3 a 30 caracteres: letras minúsculas, números, guion bajo y guion. Empieza por una letra. Solo puedes cambiarlo una vez cada 30 días." error={error ?? undefined} />
        <div className="community-actions"><Button type="submit" variant={first ? 'primary' : 'secondary'} busy={busy}>{first ? 'Guardar nombre de usuario' : 'Cambiar nombre de usuario'}</Button></div>
      </form>
    </Card>
  </div>;
}
