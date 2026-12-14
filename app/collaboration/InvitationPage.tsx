'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button, ButtonLink, Callout, Field, Select, Skeleton } from '../ui';
import { AuthFrame } from '../auth/AuthFrame';
import { collaboration, CollaborationError, type Lookup, type Specialty } from './api';
import { SCOPE_DETAIL, SCOPE_LABEL, shortDate } from './format';
import './collaboration.css';

type Account = { email: string } | 'none' | 'member';
type Step = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; lookup: Lookup; account: Account } | { kind: 'done' };

const CLOSED: Record<string, string> = {
  expired: 'La invitación ya no está disponible. Ha caducado. Pide a quien te invitó que te envíe una nueva.',
  revoked: 'La invitación ya no está disponible. Quien te invitó la ha retirado.',
  declined: 'La invitación ya no está disponible. Fue rechazada.',
  accepted: 'Esta invitación ya fue aceptada. Puedes entrar con tu cuenta profesional.',
};

export function InvitationPage({ token }: { token: string }) {
  const [step, setStep] = useState<Step>({ kind: 'loading' });
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [specialty, setSpecialty] = useState<Specialty>('trainer');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [signedUp, setSignedUp] = useState(false);
  const [confirmLink, setConfirmLink] = useState(false);

  const load = useCallback(async () => {
    setStep({ kind: 'loading' });
    let lookup: Lookup;
    try { lookup = await collaboration.lookup(token); }
    catch (e) { setStep(e instanceof CollaborationError && e.status === 404 ? { kind: 'missing' } : { kind: 'error' }); return; }
    let account: Account = 'none';
    if (lookup.status === 'pending') {
      try { account = await collaboration.me(); }
      catch (e) { account = e instanceof CollaborationError && e.code === 'not_a_professional' ? 'member' : 'none'; }
    }
    setStep({ kind: 'ready', lookup, account });
  }, [token]);
  useEffect(() => { void load(); }, [load]);

  async function signup(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!name.trim() || password.length < 12) { setError(!name.trim() ? 'Escribe tu nombre.' : 'La contraseña debe tener al menos 12 caracteres.'); return; }
    setBusy(true); setError('');
    try {
      await collaboration.signup({ token, name: name.trim(), password, specialty });
      const me = await collaboration.me();
      setSignedUp(true);
      setStep((s) => (s.kind === 'ready' ? { ...s, account: { email: me.email } } : s));
    } catch (e) {
      if (e instanceof CollaborationError && (e.status === 404 || e.status === 410)) void load();
      else setError('No se ha podido crear la cuenta. Revisa los datos e inténtalo de nuevo.');
    }
    setBusy(false);
  }

  async function accept(lookup: Lookup, link: boolean) {
    if (busy) return;
    setBusy(true); setError('');
    try {
      let id = lookup.id;
      if (!id) {
        const match = (await collaboration.received()).find((i) => i.status === 'pending' && i.member_name === lookup.member_name && i.expires_at === lookup.expires_at);
        id = match?.id;
      }
      if (!id) throw new CollaborationError('unexpected_error');
      await collaboration.accept(id, link);
      setStep({ kind: 'done' });
    } catch (e) {
      const code = e instanceof CollaborationError ? e.code : '';
      if (code === 'email_mismatch') setConfirmLink(true);
      else if (code === 'client_limit') setError('Has alcanzado el límite de 20 clientes. La invitación sigue pendiente.');
      else if (code === 'invitation_unavailable') void load();
      else setError('No se ha podido aceptar la invitación. Inténtalo de nuevo.');
    }
    setBusy(false);
  }

  if (step.kind === 'loading') return <AuthFrame title="Invitación" description="Estamos comprobando tu invitación."><Skeleton variant="card" label="Cargando la invitación" /></AuthFrame>;
  if (step.kind === 'missing') return <AuthFrame title="Invitación no encontrada" description="Este enlace no corresponde a ninguna invitación. Revisa que lo hayas copiado entero." />;
  if (step.kind === 'error') return <AuthFrame title="No se ha podido cargar la invitación" description="Hubo un problema de conexión. No se ha cambiado nada." feedback={<Button onClick={() => void load()}>Reintentar</Button>} />;
  if (step.kind === 'done') return <AuthFrame title="Invitación aceptada" description="Ya puedes ver los datos que cada cliente ha decidido compartir contigo."><ButtonLink variant="primary" href="/pro/clientes">Ir a Clientes</ButtonLink></AuthFrame>;

  const { lookup, account } = step;
  if (lookup.status !== 'pending') return <AuthFrame title="Invitación no disponible" description={CLOSED[lookup.status]} />;

  const scopes = (
    <ul className="invite-page-scopes" aria-label="Qué podrás ver">
      {lookup.scopes.map((scope) => <li key={scope}><strong>{SCOPE_LABEL[scope]}</strong> <span className="collab-muted">{SCOPE_DETAIL[scope]}</span></li>)}
    </ul>
  );
  const intro = `${lookup.member_name} te invita a ver una parte de sus datos de FitOS. Es una ficha de solo lectura y no se conserva ninguna copia. Caduca el ${shortDate(lookup.expires_at)}.`;
  const feedback = error ? <Callout tone="error" alert title={error} /> : undefined;

  if (account === 'none' && !lookup.account_exists) {
    return (
      <AuthFrame title="Te han invitado a FitOS" description={intro} feedback={feedback}>
        {scopes}
        <form className="collab-form" onSubmit={(e) => void signup(e)} noValidate>
          <Field label="Correo" type="email" value={lookup.invited_email} readOnly hint="El correo de la invitación queda verificado con este enlace." />
          <Field label="Nombre" autoComplete="name" value={name} disabled={busy} onChange={(e) => setName(e.target.value)} />
          <Field label="Contraseña" type="password" autoComplete="new-password" value={password} disabled={busy} hint="Usa al menos 12 caracteres." onChange={(e) => setPassword(e.target.value)} />
          <Select label="Especialidad" value={specialty} disabled={busy} onChange={(e) => setSpecialty(e.target.value as Specialty)}><option value="trainer">Entrenador</option><option value="nutritionist">Nutricionista</option></Select>
          <Button type="submit" variant="primary" wide busy={busy}>Crear cuenta profesional</Button>
        </form>
      </AuthFrame>
    );
  }
  if (account === 'none') {
    return <AuthFrame title="Te han invitado a FitOS" description={intro} feedback={feedback}>{scopes}<ButtonLink variant="primary" wide href={'/login?next=' + encodeURIComponent('/invitacion/' + token)}>Iniciar sesión para aceptar</ButtonLink></AuthFrame>;
  }
  if (account === 'member') {
    return <AuthFrame title="Esta cuenta no es profesional" description="Una cuenta de miembro no puede aceptar invitaciones. Cierra sesión y entra con tu cuenta profesional." />;
  }
  const different = account.email.toLowerCase() !== lookup.invited_email.toLowerCase();
  if (different) {
    return (
      <AuthFrame title="Esta invitación es para otro correo" description={`${intro} Está dirigida a ${lookup.invited_email} y has entrado con ${account.email}.`} feedback={feedback}>
        {scopes}
        <p>Si aceptas, vincularás esta cuenta con la invitación. Se anotará en el registro de accesos del cliente.</p>
        <Button variant="primary" wide busy={busy} onClick={() => void accept(lookup, true)}>Vincular y aceptar</Button>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame title={signedUp ? 'Cuenta creada' : 'Te han invitado a FitOS'} description={intro} feedback={feedback}>
      {scopes}
      {confirmLink && <p>El correo de tu cuenta no coincide con el de la invitación.</p>}
      <Button variant="primary" wide busy={busy} onClick={() => void accept(lookup, false)}>Aceptar invitación</Button>
    </AuthFrame>
  );
}
