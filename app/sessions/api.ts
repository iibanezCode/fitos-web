import {routines,ARCHIVED_MESSAGE} from '../routines/api';
import type {CardioBody, CardioEntry, CardioFinishResult, CardioResult, Draft, DraftExercise, FinishResult, LastTime, TimerAction} from './types';
export class SessionError extends Error {
 constructor(public code: string, public status = 0, public details: {exercise_index?: number; set_index?: number; reason?: string} = {}) {super(code);}
}
export class SessionConflictError extends SessionError {
 constructor(code: string, public draft: Draft | null) {super(code, 409);}
}
function unwrap(body: unknown): Draft | null {
 if (!body || typeof body !== 'object') return null;
 const value = 'draft' in body ? body.draft : body;
 return value && typeof value === 'object' && 'version' in value && 'exercises' in value ? value as Draft : null;
}
async function call(path: string, method = 'GET', data?: unknown, base = '/api/sessions/draft'): Promise<unknown> {
 const headers: Record<string, string> = {};
 if (data !== undefined) headers['Content-Type'] = 'application/json';
 if (method !== 'GET') {
  const cookie = document.cookie.split(';').map(s => s.trim()).find(s => s.startsWith('fitos_csrf='));
  if (cookie) try {headers['X-CSRF-Token'] = decodeURIComponent(cookie.slice(11));} catch {/* malformed cookie */}
 }
 let response: Response;
 try {response = await fetch(base + path, {method, headers, credentials: 'same-origin', cache: 'no-store', ...(data !== undefined ? {body: JSON.stringify(data)} : {})});}
 catch {throw new SessionError('network_error');}
 let body: any = null;
 if (response.status !== 204) {
  const text = await response.text();
  if (text.trim()) try {body = JSON.parse(text);} catch {throw new SessionError('unexpected_error', response.status);}
 }
 if (!response.ok) {
  const code = body?.error?.code || body?.code || (typeof body?.error === 'string' ? body.error : 'unexpected_error');
  if (response.status === 409) throw new SessionConflictError(code, unwrap(body?.draft || body?.error?.draft));
  throw new SessionError(code, response.status, {...body?.error, ...body});
 }
 return body;
}
async function draftCall(method: string, data?: unknown): Promise<Draft> {
 const draft = unwrap(await call('', method, data));
 if (!draft) throw new SessionError('unexpected_error');
 return draft;
}
export const sessions = {
 draft: async () => unwrap(await call('')),
 start: (routineId: string) => draftCall('POST', {routine_id: routineId}),
 startFree: (name?: string) => draftCall('POST', name === undefined ? {} : {name}),
 save: (baseVersion: number, exercises: DraftExercise[], startedAt: string, name?: string) => draftCall('PUT', {
  base_version: baseVersion, started_at: startedAt, ...(name !== undefined ? {name} : {}),
  exercises: exercises.map(({exercise_id, notes, sets}) => ({exercise_id, ...(notes !== undefined ? {notes} : {}), sets: sets.map(({weight_kg, reps, completed}) => ({weight_kg: weight_kg ?? null, reps, completed}))}))
 }),
 startCardio: (name?: string) => draftCall('POST', {kind: 'cardio', ...(name === undefined ? {} : {name})}),
 saveCardio: (baseVersion: number, entries: Pick<CardioEntry, 'exercise_id' | 'duration_s' | 'distance_km' | 'avg_hr' | 'notes'>[], name?: string) => draftCall('PUT', {
  base_version: baseVersion, ...(name !== undefined ? {name} : {}),
  entries: entries.map(e => ({exercise_id: e.exercise_id, ...(e.duration_s != null ? {duration_s: e.duration_s} : {}), ...(e.distance_km != null ? {distance_km: e.distance_km} : {}), ...(e.avg_hr != null ? {avg_hr: e.avg_hr} : {}), ...(e.notes ? {notes: e.notes} : {})}))
 }),
 timer: async (baseVersion: number, action: TimerAction, entryIndex: number): Promise<Draft> => {
  const draft = unwrap(await call('/timer', 'POST', {base_version: baseVersion, action, entry_index: entryIndex}));
  if (!draft) throw new SessionError('unexpected_error');
  return draft;
 },
 finishCardio: async (baseVersion: number) => await call('/finish', 'POST', {base_version: baseVersion}) as CardioFinishResult,
 logCardio: async (body: CardioBody) => await call('', 'POST', body, '/api/sessions/cardio') as CardioResult,
 discard: async () => {await call('', 'DELETE');},
 finish: async (baseVersion: number) => await call('/finish', 'POST', {base_version: baseVersion}) as FinishResult,
 lastTime: async (id: string): Promise<LastTime | null> => {
  let response: Response;
  try {response = await fetch('/api/exercises/' + encodeURIComponent(id) + '/last-time', {credentials: 'same-origin', cache: 'no-store'});}
  catch {throw new SessionError('network_error');}
  if (response.status === 204) return null;
  let body: unknown;
  try {body = await response.json();} catch {throw new SessionError('unexpected_error', response.status);}
  if (!response.ok) {
   const error = body as {error?: {code?: string}};
   throw new SessionError(error?.error?.code || 'unexpected_error', response.status);
  }
  return body as LastTime;
 },
};
export async function resolveDraftNames(draft: Draft): Promise<Draft> {
 if (draft.exercises.every(e => e.name)) return draft;
 let catalog: Awaited<ReturnType<typeof routines.exercises>> = [];
 try {catalog = await routines.exercises();} catch {/* retain the draft without the catalog */}
 return {...draft, exercises: draft.exercises.map(e => ({...e, name: e.name || catalog.find(c => c.id === e.exercise_id)?.name || 'Ejercicio desconocido'}))};
}
export function sessionMessage(error: unknown): string {
 if (error instanceof SessionError) {
  if (error.status === 401) return 'Tu sesión ha caducado';
  if (error.code === 'routine_archived') return ARCHIVED_MESSAGE;
  if (error.code === 'csrf_failed') return 'No se ha podido validar la solicitud. Recarga la página e inténtalo de nuevo.';
  if (error.code === 'invalid_timer_action') return 'El cronómetro ya estaba en ese estado.';
  if (error.code === 'timer_running') return 'Pausa el cronómetro antes de cambiar la sesión.';
  if (error.status === 404) return 'Rutina no encontrada';
  if (error.code === 'invalid_entry' || error.code === 'no_entries' || error.code === 'invalid_started_at') return 'Revisa los datos del cardio.';
  if (error.code === 'invalid_name') return 'El nombre debe tener de 1 a 80 caracteres.';
  if (error.status === 422) return 'Revisa las series completadas';
  if (error.code === 'network_error') return 'Comprueba tu conexión e inténtalo de nuevo.';
 }
 return 'No se ha podido completar la solicitud. Inténtalo de nuevo.';
}
