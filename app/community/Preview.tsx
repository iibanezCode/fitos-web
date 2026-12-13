'use client';
import { useEffect, useState } from 'react';
import { Avatar, Button, Callout, Card, Segmented } from '../ui';
import { community, type Preview as Data } from './api';
import { ProfileFigures } from './ProfileFigures';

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
  function showPrivacy() {
    const el = document.getElementById('community-privacy');
    el?.scrollIntoView?.({ block: 'start' });
    el?.focus();
  }
  // Flat: what the viewer sees is the carved card (or a callout) inside it (DESIGN.md §9).
  return <Card as="section" variant="flat" aria-labelledby="preview-title">
    <h2 id="preview-title">Vista previa</h2>
    <p>Esto es exactamente lo que ve {who}.</p>
    <Segmented label="Ver como" value={as} onChange={value => setAs(value as 'friend' | 'public')} options={[{ value: 'friend', label: 'Como amigo' }, { value: 'public', label: 'Como visitante' }]} />
    {!enabled && <p className="community-muted">Elige primero tu nombre de usuario para ver la vista previa. Hasta entonces nadie ve nada de tu perfil.</p>}
    {enabled && !data && !failed && <p role="status" className="community-muted">Cargando la vista previa…</p>}
    {failed && <Callout tone="error" alert title="No se ha podido cargar la vista previa." actions={<Button onClick={() => setAttempt(n => n + 1)}>Reintentar</Button>} />}
    {data && !data.visible && <Callout title="Nadie ve nada todavía." actions={<Button onClick={showPrivacy}>Cambiar la visibilidad</Button>}>
      <p>Para {as === 'friend' ? 'tus amigos' : 'un visitante'} tu perfil no existe. Para que se muestre algo, cambia la visibilidad de un campo.</p>
    </Callout>}
    {data?.visible && p && <Card>
      <div className="community-identity">{p.initials && <span className="community-avatar" aria-hidden="true"><Avatar name={p.display_name ?? p.initials} initials={p.initials} /></span>}{p.display_name && <strong>{p.display_name}</strong>}</div>
      {p.bio && <p>{p.bio}</p>}
      <ProfileFigures streak={p.streak_weeks} sessions={p.sessions_this_week} />
    </Card>}
  </Card>;
}
