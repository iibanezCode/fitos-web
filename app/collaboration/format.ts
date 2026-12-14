import type { AuditEvent, InvitationStatus, Scope, Specialty } from './api';

export const SCOPE_LABEL: Record<Scope, string> = { training: 'Entreno', nutrition: 'Nutrición', progress: 'Progreso' };
export const SCOPE_DETAIL: Record<Scope, string> = {
  training: 'Tus sesiones de fuerza y cardio, tus rutinas y el volumen semanal.',
  nutrition: 'Tus días registrados, los macros y tu objetivo activo.',
  progress: 'La tendencia de peso y cintura, tus récords y tu racha.',
};
export const SPECIALTY_LABEL: Record<Specialty, string> = { trainer: 'Entrenador', nutritionist: 'Nutricionista' };
export const STATUS_LABEL: Record<InvitationStatus, string> = { pending: 'Pendiente', accepted: 'Aceptada', declined: 'Rechazada', revoked: 'Retirada', expired: 'Caducada' };

export const scopeNames = (scopes: Scope[]) => scopes.map((s) => SCOPE_LABEL[s]).join(', ');

export function shortDate(iso: string, timeZone?: string) {
  try { return new Intl.DateTimeFormat('es-ES', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso)); } catch { return iso; }
}
export function dateTime(iso: string, timeZone?: string) {
  try {
    const parts = new Intl.DateTimeFormat('es-ES', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso));
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    return `${get('day')}/${get('month')}/${get('year')} · ${get('hour')}:${get('minute')}`;
  } catch { return iso; }
}
export function expiry(status: InvitationStatus, iso: string, timeZone?: string) {
  const date = shortDate(iso, timeZone);
  if (status === 'pending') return `Caduca el ${date}`;
  if (status === 'expired') return `Caducó el ${date}`;
  return `Vencía el ${date}`;
}
export function eventTitle(event: AuditEvent) {
  const who = event.professional.name, scope = event.scope ? SCOPE_LABEL[event.scope] : '';
  switch (event.kind) {
    case 'read': return `${who} consultó ${scope}`;
    case 'grants_changed': return `Cambio de ámbitos de ${who}${scope ? `: ${scope}` : ''}`;
    case 'invitation_created': return `Invitación enviada a ${who}`;
    case 'invitation_accepted': return `Invitación aceptada por ${who}`;
    case 'invitation_declined': return `Invitación rechazada por ${who}`;
    case 'invitation_revoked': return `Invitación retirada para ${who}`;
    case 'invitation_expired': return `Invitación caducada para ${who}`;
    case 'relation_ended': return `Acceso de ${who} finalizado`;
    case 'account_linked': return `Cuenta de ${who} vinculada`;
  }
}
export function inviteMessage(code: string, field?: string) {
  if (code === 'invitation_pending') return 'Ya hay una invitación pendiente para este correo. Puedes retirarla antes de enviar otra.';
  if (code === 'relation_active') return 'Este profesional ya tiene acceso. Puedes cambiar sus ámbitos desde Profesionales con acceso.';
  if (code === 'invalid_invitation') return field === 'scopes' ? 'Elige al menos un ámbito para compartir.' : 'Escribe un correo válido que no sea el tuyo.';
  if (code === 'network_error') return 'Hubo un problema de conexión. No se ha cambiado nada. Inténtalo de nuevo.';
  return 'No se ha podido completar la acción. No se ha cambiado nada. Inténtalo de nuevo.';
}

export function clientsMessage(code: string) {
  if (code === 'network_error') return 'Hubo un problema de conexión. No se ha cambiado nada. Inténtalo de nuevo.';
  return 'No se han podido cargar tus clientes. No se ha cambiado nada. Inténtalo de nuevo.';
}

export function fileMessage(code: string) {
  if (code === 'network_error') return 'Hubo un problema de conexión. No se ha cambiado nada. Inténtalo de nuevo.';
  return 'No se ha podido cargar la ficha. No se ha cambiado nada. Inténtalo de nuevo.';
}

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
/** A number or the value of a measure object ({value}, {weight_kg}, ...); null when absent. */
export function pick(v: unknown, ...keys: string[]): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (v && typeof v === 'object') for (const k of keys) { const x = (v as Record<string, unknown>)[k]; if (typeof x === 'number' && Number.isFinite(x)) return x; }
  return null;
}
export const quantity = (value: number | null, unit: string) => value === null ? null : `${number.format(value)} ${unit}`;
export function duration(seconds: number) {
  const minutes = Math.round(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
}
export const weeks = (n: number) => `${n} ${n === 1 ? 'semana' : 'semanas'}`;
export const decimal = (n: number) => number.format(n);
