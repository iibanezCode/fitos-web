'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '../auth/api';
import { SPECIALTY_LABEL } from '../collaboration/format';
import { Button, Callout, Card, ListRow, PageHeader } from '../ui';
import { useProfessional } from './ProGuard';
import './professional.css';

export function Perfil() {
  const pro = useProfessional();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function signOut() {
    if (busy) return;
    setBusy(true); setError('');
    try { await auth.logout(); router.replace('/login'); router.refresh(); }
    catch { setError('No se ha podido cerrar la sesión. Inténtalo de nuevo.'); setBusy(false); }
  }
  if (!pro) return null;
  return <section className="pro-section">
    <PageHeader title="Perfil" />
    <Card as="section" aria-labelledby="pro-profile-title">
      <h2 id="pro-profile-title">Tu cuenta profesional</h2>
      <ul className="pro-list">
        <ListRow title="Nombre" value={<span className="pro-wrap">{pro.name}</span>} />
        <ListRow title="Especialidad" value={SPECIALTY_LABEL[pro.specialty]} />
        <ListRow title="Correo" value={<span className="pro-wrap">{pro.email}</span>} />
      </ul>
      <p className="pro-muted">Tu acceso es de solo lectura y llega siempre a través de las invitaciones de los miembros.</p>
    </Card>
    {error && <Callout tone="error" alert title={error} />}
    <div className="pro-actions"><Button disabled={busy} onClick={() => void signOut()}>Cerrar sesión</Button></div>
  </section>;
}
