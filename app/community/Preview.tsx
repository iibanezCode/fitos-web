'use client';
import { useEffect, useState } from 'react';
import { community, type Preview as Data } from './api';

export function Preview({ version, enabled }: { version: number; enabled: boolean }) {
  const [as, setAs] = useState<'friend' | 'public'>('friend');
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    setData(null); setFailed(false);
    community.preview(as).then(d => { if (live) setData(d); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [as, version, enabled, attempt]);
  const who = as === 'friend' ? 'un amigo' : 'un visitante';
  const p = data?.profile;
  return <section className="community-card" aria-labelledby="preview-title">
    <h2 id="preview-title">Vista previa</h2>
    <p>Esto es exactamente lo que ve {who}.</p>
    <div className="community-row" role="group" aria-label="Ver como">
      <button type="button" className={as === 'friend' ? undefined : 'secondary'} aria-pressed={as === 'friend'} onClick={() => setAs('friend')}>Como amigo</button>
      <button type="button" className={as === 'public' ? undefined : 'secondary'} aria-pressed={as === 'public'} onClick={() => setAs('public')}>Como visitante</button>
    </div>
    {!enabled && <p className="community-muted">Elige primero tu nombre de usuario para ver la vista previa. Hasta entonces nadie ve nada de tu perfil.</p>}
    {enabled && !data && !failed && <p role="status" className="community-muted">Cargando la vista previa…</p>}
    {failed && <div role="alert"><p>No se ha podido cargar la vista previa.</p><button type="button" onClick={() => setAttempt(n => n + 1)}>Reintentar</button></div>}
    {data && !data.visible && <div className="community-sunken"><p><strong>Nadie ve nada todavía.</strong></p><p>Para {as === 'friend' ? 'tus amigos' : 'un visitante'} tu perfil no existe. Para que se muestre algo, cambia la visibilidad de un campo.</p><button type="button" className="secondary" onClick={() => { const el = document.getElementById('community-privacy'); el?.scrollIntoView?.({ block: 'start' }); el?.focus(); }}>Cambiar la visibilidad</button></div>}
    {data?.visible && p && <div className="community-sunken">
      <div className="community-row">{p.initials && <span className="community-avatar" aria-hidden="true">{p.initials}</span>}{p.display_name && <strong>{p.display_name}</strong>}</div>
      {p.bio && <p>{p.bio}</p>}
      {p.streak_weeks !== undefined && <p><strong>{p.streak_weeks} {p.streak_weeks === 1 ? 'semana' : 'semanas'}</strong> de racha</p>}
      {p.sessions_this_week !== undefined && <p><strong>{p.sessions_this_week} {p.sessions_this_week === 1 ? 'sesión' : 'sesiones'}</strong> esta semana</p>}
    </div>}
  </section>;
}
