'use client';
import { useState } from 'react';
import { community, FIELDS, type Field, type OwnProfile, type Visibility } from './api';
import { profileMessage } from './messages';

const labels: Record<Field, [string, string]> = {
  display_name: ['Nombre visible', 'Tu nombre y tus iniciales. El nombre se edita en Ajustes.'],
  bio: ['Biografía', 'Un texto corto de hasta 160 caracteres.'],
  streak: ['Racha de entrenamiento', 'Tus semanas seguidas entrenando.'],
  weekly_sessions: ['Sesiones de esta semana', 'Cuántas sesiones has completado esta semana.'],
};
const options: [Visibility, string][] = [['private', 'Solo yo (Privado)'], ['friends', 'Mis amigos (Amigos)'], ['public', 'Cualquiera (Público)']];

export function Privacy({ profile, onSaved }: { profile: OwnProfile; onSaved: (p: OwnProfile) => void }) {
  const [bio, setBio] = useState(profile.bio ?? '');
  const [saved, setSaved] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const flag = profile.public_profile_enabled;
  const shown = (field: Field): Visibility => !flag && profile.visibility[field] === 'public' ? 'friends' : profile.visibility[field];

  async function save(key: string, data: Parameters<typeof community.saveProfile>[0]) {
    setBusy(key); setErrors(e => ({ ...e, [key]: '' })); setSaved(null);
    try { const next = await community.saveProfile(data); onSaved(next); setSaved(key); }
    catch (e) { setErrors(current => ({ ...current, [key]: profileMessage(e) })); }
    setBusy(null);
  }
  const allPrivate = FIELDS.every(f => profile.visibility[f] === 'private');
  return <section className="community-card" id="community-privacy" tabIndex={-1} aria-labelledby="privacy-title">
    <h2 id="privacy-title">Privacidad</h2>
    <label>Biografía
      <textarea value={bio} maxLength={160} onChange={e => { setBio(e.target.value); setSaved(null); }} />
    </label>
    <p className="community-muted">{bio.length} de 160 caracteres</p>
    {errors.bio && <p className="community-field-error" role="alert">{errors.bio}</p>}
    <div className="community-row"><button type="button" disabled={busy === 'bio' || bio.trim() === (profile.bio ?? '')} onClick={() => void save('bio', { bio })}>Guardar biografía</button>{saved === 'bio' && <span role="status">Guardado</span>}</div>
    <p>Decide campo a campo quién lo ve. Por defecto todo es Privado.</p>
    {allPrivate && <p>Todo está en Privado. Nadie más ve tu perfil.</p>}
    {!flag && <p className="community-notice">La opción Público no está disponible todavía. Se activará cuando el perfil público esté habilitado. Mientras tanto, un campo guardado como Público se muestra solo a tus amigos.</p>}
    {FIELDS.map(field => <fieldset className="community-sunken" key={field}>
      <legend><strong>{labels[field][0]}</strong></legend>
      <p className="community-muted">{labels[field][1]}</p>
      <label>Quién puede verlo
        <select aria-label={'Visibilidad de ' + labels[field][0]} value={shown(field)} disabled={busy === field} onChange={e => void save(field, { visibility: { [field]: e.target.value as Visibility } })}>
          {options.map(([value, label]) => <option key={value} value={value} disabled={value === 'public' && !flag}>{value === 'public' && !flag ? label + ', no disponible' : label}</option>)}
        </select>
      </label>
      {saved === field && <span role="status">Guardado</span>}
      {errors[field] && <p className="community-field-error" role="alert">{errors[field]}</p>}
    </fieldset>)}
  </section>;
}
