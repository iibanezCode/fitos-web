'use client';
import { useState } from 'react';
import { Badge, Button, Callout, Card, Checkbox, ConfirmDialog, ListRow, Sheet } from '../ui';
import { collaboration, SCOPES, type Relation, type Scope } from './api';
import { SCOPE_LABEL, scopeNames, shortDate, SPECIALTY_LABEL } from './format';

type Dialog = { kind: 'revoke' | 'scopes'; relation: Relation } | null;

export function Relations({ items, timeZone, onChanged }: { items: Relation[]; timeZone?: string; onChanged: (relation: Relation, notice?: string) => void }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const [chosen, setChosen] = useState<Scope[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function open(kind: 'revoke' | 'scopes', relation: Relation) { setError(''); setChosen(relation.scopes); setDialog({ kind, relation }); }
  function close() { if (!busy) { setDialog(null); setError(''); } }
  async function run(action: () => Promise<Relation>, notice: (relation: Relation) => string) {
    if (busy) return;
    setBusy(true); setError('');
    try { const relation = await action(); setDialog(null); onChanged(relation, notice(relation)); }
    catch (e) { setError((e as { code?: string }).code === 'relation_ended' ? 'Este acceso ya había finalizado.' : 'No se ha podido completar la acción. No se ha cambiado nada. Inténtalo de nuevo.'); }
    setBusy(false);
  }
  const name = dialog?.relation.professional.name ?? '';
  return (
    <Card as="section" aria-labelledby="collab-relations-title">
      <h2 id="collab-relations-title">Profesionales con acceso</h2>
      {items.length === 0 ? <p className="collab-muted">Nadie tiene acceso a tus datos ahora mismo.</p> : (
        <ul className="collab-list">{items.map((relation) => (
          <ListRow key={relation.id} title={<strong className="collab-wrap">{relation.professional.name} · {SPECIALTY_LABEL[relation.professional.specialty]}</strong>}
            detail={relation.status === 'active' ? `Desde ${shortDate(relation.started_at, timeZone)} · ${scopeNames(relation.scopes)}` : `Acceso finalizado el ${shortDate(relation.ended_at ?? relation.started_at, timeZone)}`}
            value={<Badge tone={relation.status === 'active' ? 'positive' : 'neutral'}>{relation.status === 'active' ? 'Activo' : 'Finalizado'}</Badge>}
            action={relation.status === 'active' ? <span className="collab-actions"><Button aria-label={`Cambiar ámbitos de ${relation.professional.name}`} onClick={() => open('scopes', relation)}>Cambiar ámbitos</Button><Button variant="danger" aria-label={`Retirar acceso a ${relation.professional.name}`} onClick={() => open('revoke', relation)}>Retirar acceso</Button></span> : undefined} />
        ))}</ul>
      )}
      {dialog?.kind === 'revoke' && (
        <ConfirmDialog alert title={`Retirar el acceso de ${name}`} confirmLabel="Retirar acceso" busy={busy} error={error || undefined} onCancel={close} onConfirm={() => void run(() => collaboration.revokeRelation(dialog.relation.id), () => `El acceso de ${name} ha finalizado.`)}>
          {name} dejará de ver tus datos ahora mismo y no conservará ninguna copia. Tus datos no se borran.
        </ConfirmDialog>
      )}
      {dialog?.kind === 'scopes' && (
        <Sheet title={`Cambiar ámbitos de ${name}`} busy={busy} onClose={close}
          onSubmit={(e) => { e.preventDefault(); if (!chosen.length) { setError('Elige al menos un ámbito para compartir.'); return; } void run(() => collaboration.changeScopes(dialog.relation.id, SCOPES.filter((s) => chosen.includes(s))), () => `Ámbitos de ${name} actualizados.`); }}
          actions={<><Button disabled={busy} onClick={close}>Cancelar</Button><Button type="submit" variant="primary" busy={busy}>Guardar ámbitos</Button></>}>
          <fieldset className="collab-scopes"><legend>Qué compartes</legend>
            {SCOPES.map((scope) => <Checkbox key={scope} label={SCOPE_LABEL[scope]} checked={chosen.includes(scope)} disabled={busy} onChange={(e) => setChosen(e.target.checked ? [...chosen, scope] : chosen.filter((s) => s !== scope))} />)}
          </fieldset>
          {error && <Callout tone="error" alert title={error} />}
        </Sheet>
      )}
    </Card>
  );
}
