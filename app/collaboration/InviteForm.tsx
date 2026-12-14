'use client';
import { useRef, useState, type FormEvent } from 'react';
import { Button, Callout, Card, Checkbox, Field } from '../ui';
import { collaboration, CollaborationError, SCOPES, type Invitation, type Scope } from './api';
import { inviteMessage, SCOPE_DETAIL, SCOPE_LABEL } from './format';

export function InviteForm({ onInvited }: { onInvited: (invitation: Invitation) => void }) {
  const [email, setEmail] = useState('');
  const [chosen, setChosen] = useState<Scope[]>([]);
  const [emailError, setEmailError] = useState('');
  const [scopeError, setScopeError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    setEmailError(''); setScopeError(''); setError('');
    const address = email.trim();
    const badEmail = !/^\S+@\S+\.\S+$/.test(address);
    if (badEmail) setEmailError('Escribe un correo válido.');
    if (!chosen.length) setScopeError('Elige al menos un ámbito para compartir.');
    if (badEmail || !chosen.length) return;
    sending.current = true; setBusy(true);
    try {
      const invitation = await collaboration.invite(address, SCOPES.filter((s) => chosen.includes(s)));
      setEmail(''); setChosen([]);
      onInvited(invitation);
    } catch (e) {
      const code = e instanceof CollaborationError ? e.code : '';
      const field = e instanceof CollaborationError ? e.field : undefined;
      if (code === 'invalid_invitation' && field === 'scopes') setScopeError(inviteMessage(code, field));
      else if (code === 'invalid_invitation') setEmailError(inviteMessage(code, field));
      else setError(inviteMessage(code));
    } finally { sending.current = false; setBusy(false); }
  }
  return (
    <Card as="section" aria-labelledby="collab-invite-title">
      <h2 id="collab-invite-title">Invitar a un profesional</h2>
      <p>Invita a tu entrenador o nutricionista por correo y elige qué puede ver. La invitación dura 7 días. Puedes retirar el acceso cuando quieras.</p>
      <form className="collab-form" onSubmit={(e) => void submit(e)} noValidate>
        <Field label="Correo del profesional" type="email" autoComplete="email" value={email} error={emailError || undefined} disabled={busy} onChange={(e) => setEmail(e.target.value)} />
        <fieldset className="collab-scopes" aria-describedby={scopeError ? 'collab-scope-error' : undefined}>
          <legend>Qué compartes</legend>
          {SCOPES.map((scope) => <Checkbox key={scope} label={<><strong>{SCOPE_LABEL[scope]}</strong> <span className="collab-muted">{SCOPE_DETAIL[scope]}</span></>} checked={chosen.includes(scope)} disabled={busy} onChange={(e) => setChosen(e.target.checked ? [...chosen, scope] : chosen.filter((s) => s !== scope))} />)}
          {scopeError && <div id="collab-scope-error"><Callout tone="error" alert title={scopeError} /></div>}
        </fieldset>
        {error && <Callout tone="error" alert title={error} />}
        <Button type="submit" variant="primary" busy={busy}>Enviar invitación</Button>
      </form>
    </Card>
  );
}
