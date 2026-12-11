'use client';
import { useState } from 'react';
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
  return <section className="community-card" id="community-handle" aria-labelledby="handle-title">
    {first
      ? <><h2 id="handle-title">Elige tu nombre de usuario</h2><p>Aún no tienes nombre de usuario. Con él tus amigos podrán enviarte una solicitud. Nada de tu perfil se muestra a nadie hasta que tú lo decidas.</p></>
      : <><div className="community-row"><span className="community-avatar big" aria-hidden="true">{profile.initials}</span><div><h2 id="handle-title">{profile.display_name ?? '@' + profile.handle}</h2><p className="community-muted">@{profile.handle}</p></div></div>
        {profile.handle_available_from && <p>Tu nombre de usuario se puede cambiar a partir del {longDate(profile.handle_available_from, timeZone)}.</p>}</>}
    <form onSubmit={e => void submit(e)} noValidate>
      <label>{first ? 'Nombre de usuario' : 'Nuevo nombre de usuario'}
        <input value={value} onChange={e => setValue(e.target.value)} placeholder="por ejemplo, ana_fit" autoComplete="off" autoCapitalize="none" aria-describedby="handle-help" aria-invalid={error ? true : undefined} />
      </label>
      <p id="handle-help" className="community-muted">De 3 a 30 caracteres: letras minúsculas, números, guion bajo y guion. Empieza por una letra. Solo puedes cambiarlo una vez cada 30 días.</p>
      {error && <p className="community-field-error" role="alert">{error}</p>}
      <button type="submit" className={first ? undefined : 'secondary'} disabled={busy}>{first ? 'Guardar nombre de usuario' : 'Cambiar nombre de usuario'}</button>
    </form>
  </section>;
}
