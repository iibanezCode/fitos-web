import { CommunityError } from './api';

export function longDate(iso: string, timeZone?: string) {
  const date = new Date(iso);
  try { return new Intl.DateTimeFormat('es-ES', { timeZone, day: 'numeric', month: 'long', year: 'numeric' }).format(date); }
  catch { return new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(date); }
}
export function shortDate(iso: string, timeZone?: string) {
  try { return new Intl.DateTimeFormat('es-ES', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso)); } catch { return iso; }
}
const wait = (s?: number) => s && s > 0 ? ` Espera ${s < 60 ? s + ' segundos' : Math.ceil(s / 60) + ' minutos'} y vuelve a intentarlo.` : ' Espera un momento y vuelve a intentarlo.';
const generic = (e: unknown) => e instanceof CommunityError && e.code === 'network_error' ? 'Hubo un problema de conexión. No se ha cambiado nada. Inténtalo de nuevo.' : 'No se ha podido completar la acción. No se ha guardado el cambio. Puedes volver a intentarlo.';

export function handleMessage(e: unknown, timeZone?: string): string {
  if (!(e instanceof CommunityError)) return generic(e);
  if (e.code === 'invalid_handle') {
    if (e.detail.reason === 'length') return 'El nombre de usuario debe tener entre 3 y 30 caracteres.';
    if (e.detail.reason === 'format') return 'Usa solo letras minúsculas, números, guion bajo y guion, y empieza por una letra.';
    if (e.detail.reason === 'reserved') return 'Ese nombre está reservado. Elige otro.';
    return 'Ese nombre de usuario no es válido. Elige otro.';
  }
  if (e.code === 'handle_taken') return 'Ese nombre de usuario ya está en uso. Elige otro.';
  if (e.code === 'handle_change_too_soon') return 'Solo puedes cambiar tu nombre de usuario una vez cada 30 días.' + (e.detail.availableFrom ? ` Podrás cambiarlo el ${longDate(e.detail.availableFrom, timeZone)}.` : '');
  if (e.code === 'rate_limited') return 'Has hecho demasiados intentos seguidos.' + wait(e.detail.retryAfterS);
  return generic(e);
}
export function profileMessage(e: unknown): string {
  if (e instanceof CommunityError && e.code === 'public_profile_disabled') return 'Los perfiles públicos no están disponibles todavía. No se ha guardado el cambio.';
  if (e instanceof CommunityError && e.code === 'invalid_profile') return 'La biografía puede tener hasta 160 caracteres. No se ha guardado el cambio.';
  return generic(e);
}
export function addMessage(e: unknown): string {
  if (!(e instanceof CommunityError)) return generic(e);
  switch (e.code) {
    case 'not_found': return 'No hemos podido enviar la solicitud a ese nombre de usuario. Revisa que esté bien escrito.';
    case 'handle_required': return 'Necesitas un nombre de usuario propio para enviar solicitudes. Elígelo en la sección Nombre de usuario.';
    case 'request_exists': return 'Ya has enviado una solicitud a este miembro. Espera su respuesta.';
    case 'request_incoming': return 'Este miembro ya te ha enviado una solicitud. Acéptala en Solicitudes recibidas.';
    case 'already_friends': return 'Ya sois amigos.';
    case 'friend_limit': return 'Has llegado al límite de 100 amigos, o el otro miembro lo ha alcanzado.';
    case 'blocked': return 'Has bloqueado a este miembro. Desbloquéalo para enviarle una solicitud.';
    case 'self_request': return 'No puedes enviarte una solicitud a ti mismo.';
    case 'rate_limited': return e.detail.scope === 'target' ? 'Ya has enviado varias solicitudes a este miembro. Inténtalo de nuevo más tarde.' : 'Has enviado demasiadas solicitudes. Inténtalo de nuevo más tarde.';
    default: return generic(e);
  }
}
export function requestMessage(e: unknown): string {
  if (e instanceof CommunityError && (e.status === 404 || e.code === 'not_pending')) return 'Esta solicitud ya no está disponible.';
  if (e instanceof CommunityError && e.code === 'friend_limit') return 'Has llegado al límite de 100 amigos, o el otro miembro lo ha alcanzado.';
  return generic(e);
}
export const gone = (e: unknown) => e instanceof CommunityError && (e.status === 404 || e.code === 'not_pending');
export const friendMessage = (e: unknown) => generic(e);
export const reasonLabels: Record<string, string> = { harassment: 'Acoso', impersonation: 'Suplantación de identidad', inappropriate_content: 'Contenido inapropiado', spam: 'Spam', other: 'Otro' };
export function blockMessage(e: unknown): string {
  if (e instanceof CommunityError && e.status === 404) return 'Este perfil ya no está disponible.';
  return generic(e);
}
export function reportMessage(e: unknown): string {
  if (!(e instanceof CommunityError)) return generic(e);
  if (e.code === 'report_open') return 'Ya tienes un reporte abierto sobre este miembro. No hace falta que envíes otro.';
  if (e.code === 'rate_limited') return 'Has llegado al límite de reportes de hoy.' + wait(e.detail.retryAfterS);
  if (e.status === 404) return 'Este perfil ya no está disponible.';
  if (e.code === 'invalid_report') return 'Revisa el motivo y la nota (hasta 500 caracteres). No se ha enviado el reporte.';
  return generic(e);
}
