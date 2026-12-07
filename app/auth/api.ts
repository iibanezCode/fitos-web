export type Member = { id: string; email: string; display_name: string | null; onboarded: boolean };
export class AuthError extends Error {
  constructor(public code: string, public status = 0, public retryAfter = 0) { super(code); }
}
function csrf() {
  const pair = document.cookie.split('; ').find((part) => part.startsWith('fitos_csrf='));
  if (!pair) return '';
  try { return decodeURIComponent(pair.slice('fitos_csrf='.length)); } catch { return ''; }
}
async function call<T>(path: string, data?: object, logout = false): Promise<T> {
  const headers: Record<string, string> = {};
  if (data !== undefined) headers['Content-Type'] = 'application/json';
  if (logout) { const token = csrf(); if (token) headers['X-CSRF-Token'] = token; }
  let response: Response;
  try { response = await fetch('/api/auth/' + path, { method: data === undefined && !logout ? 'GET' : 'POST', credentials: 'same-origin', cache: 'no-store', headers, ...(data !== undefined ? { body: JSON.stringify(data) } : {}) }); }
  catch { throw new AuthError('network_error'); }
  if (!response.ok) {
    let body: { error?: { code?: string; retry_after_s?: number } } = {};
    try { body = await response.json(); } catch { /* unexpected error */ }
    throw new AuthError(body.error?.code || 'unexpected_error', response.status, body.error?.retry_after_s || 0);
  }
  if (response.status === 204) return undefined as T;
  try { return await response.json() as T; } catch { throw new AuthError('unexpected_error', response.status); }
}
export const auth = {
  register: (email: string, password: string) => call<{status:string}>('register', {email,password}),
  verify: (token: string) => call<{status:string}>('verify', {token}),
  resend: (email: string) => call<{status:string}>('verify/resend', {email}),
  login: (email: string, password: string) => call<{member:Member}>('login', {email,password}),
  logout: () => call<void>('logout', undefined, true),
  me: () => call<Member>('me'),
  forgot: (email: string) => call<{status:string}>('password/forgot', {email}),
  reset: (token: string, password: string) => call<{status:string}>('password/reset', {token,password}),
};
export function message(error: unknown) {
  const code = error instanceof AuthError ? error.code : '';
  return ({password_too_short:'La contraseña debe tener al menos 12 caracteres.',invalid_credentials:'El correo o la contraseña no coinciden.',email_unverified:'Confirma tu correo antes de iniciar sesión.',rate_limited:'Demasiados intentos. Espera un momento y vuelve a intentarlo.',csrf_failed:'No se ha podido validar la solicitud. Recarga la página e inténtalo de nuevo.',network_error:'Comprueba tu conexión e inténtalo de nuevo.'} as Record<string,string>)[code] || 'No se ha podido completar la solicitud. Inténtalo de nuevo.';
}
