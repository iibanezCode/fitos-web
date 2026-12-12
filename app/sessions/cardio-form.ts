import {segmentRoute} from '../app/entreno/segment';
import {decimalPlaces, parseDecimal} from '../shared/decimal';
import type {CardioBody} from './types';
export const cardioRoute = '/app/entreno/cardio';
export const historyRoute = segmentRoute('sesiones');
export const DURATION_MESSAGE = 'La duración debe ser de entre 1 minuto y 24 horas.';
export const DISTANCE_MESSAGE = 'La distancia debe estar entre 0,01 y 1000 km, con dos decimales como máximo.';
export const HEART_RATE_MESSAGE = 'Las pulsaciones medias deben ser un número entero entre 30 y 250.';
export const NOTES_MESSAGE = 'Las notas admiten hasta 500 caracteres.';
export const WHEN_MESSAGE = 'La sesión no puede terminar en el futuro ni haber empezado hace más de 30 días.';
export const WHEN_FORMAT_MESSAGE = 'Escribe la fecha y la hora con el formato 11/12/2026 10:30.';
export const NAME_MESSAGE = 'El nombre debe tener entre 1 y 80 caracteres.';
export type CardioField = 'name' | 'duration' | 'distance' | 'hr' | 'notes' | 'when';
export type CardioValues = {name: string; exerciseId: string; hours: string; minutes: string; distance: string; hr: string; notes: string; when: string; whenEdited: boolean};
export type CardioErrors = Partial<Record<CardioField, string>>;
const DAY = 86400000;
export function pad(n: number) {return String(n).padStart(2, '0');}
export function formatWhen(date: Date) {return pad(date.getDate()) + '/' + pad(date.getMonth() + 1) + '/' + date.getFullYear() + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());}
export function parseWhen(text: string): Date | null {
 const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/.exec(text.trim());
 if (!m) return null;
 const [d, mo, y, h, mi] = m.slice(1).map(Number), date = new Date(y, mo - 1, d, h, mi, 0, 0);
 return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d && date.getHours() === h && date.getMinutes() === mi ? date : null;
}
export function durationSeconds(values: Pick<CardioValues, 'hours' | 'minutes'>): number | null {
 const h = values.hours.trim() || '0', m = values.minutes.trim() || '0';
 if (!/^\d+$/.test(h) || !/^\d+$/.test(m)) return null;
 const total = Number(h) * 3600 + Number(m) * 60;
 return total >= 60 && total <= 86400 ? total : null;
}
export function parseDistance(text: string): number | null {
 const km = parseDecimal(text);
 if (km === null || decimalPlaces(text) > 2) return null;
 return km >= 0.01 && km <= 1000 ? km : null;
}
export function validateCardio(values: CardioValues, now: number): CardioErrors {
 const errors: CardioErrors = {}, name = values.name.trim();
 if (values.name.length > 0 && (name.length > 80)) errors.name = NAME_MESSAGE;
 const duration = durationSeconds(values);
 if (duration === null) errors.duration = DURATION_MESSAGE;
 if (values.distance.trim() && parseDistance(values.distance) === null) errors.distance = DISTANCE_MESSAGE;
 if (values.hr.trim()) {const hr = values.hr.trim(); if (!/^\d+$/.test(hr) || Number(hr) < 30 || Number(hr) > 250) errors.hr = HEART_RATE_MESSAGE;}
 if (values.notes.trim().length > 500) errors.notes = NOTES_MESSAGE;
 if (values.whenEdited) {
  const start = parseWhen(values.when);
  if (!start) errors.when = WHEN_FORMAT_MESSAGE;
  else if (start.getTime() < now - 30 * DAY || start.getTime() + (duration ?? 0) * 1000 > now) errors.when = WHEN_MESSAGE;
 }
 return errors;
}
export function buildCardioBody(values: CardioValues): CardioBody {
 const name = values.name.trim(), notes = values.notes.trim(), distance = values.distance.trim() ? parseDistance(values.distance) : null, hr = values.hr.trim();
 return {
  ...(name ? {name} : {}),
  ...(values.whenEdited ? {started_at: parseWhen(values.when)!.toISOString()} : {}),
  entries: [{exercise_id: values.exerciseId, duration_s: durationSeconds(values)!, ...(distance !== null ? {distance_km: distance} : {}), ...(hr ? {avg_hr: Number(hr)} : {}), ...(notes ? {notes} : {})}],
 };
}
export function formatPace(seconds: number | null | undefined): string | null {
 return typeof seconds === 'number' && Number.isFinite(seconds) ? (() => {const total = Math.round(seconds); return Math.floor(total / 60) + ':' + pad(total % 60) + ' min/km';})() : null;
}
const FIELD_OF: Record<string, CardioField> = {duration_s: 'duration', distance_km: 'distance', avg_hr: 'hr', notes: 'notes'};
const MESSAGE_OF: Record<CardioField, string> = {duration: DURATION_MESSAGE, distance: DISTANCE_MESSAGE, hr: HEART_RATE_MESSAGE, notes: NOTES_MESSAGE, when: WHEN_MESSAGE, name: NAME_MESSAGE};
export const UNAVAILABLE_MESSAGE = 'La actividad elegida ya no está disponible. Elige otra.';
export function serverCardioErrors(code: string, details: {fields?: {field?: string}[]}): CardioErrors | null {
 if (code === 'invalid_name') return {name: NAME_MESSAGE};
 if (code === 'invalid_started_at') return {when: WHEN_MESSAGE};
 if (code === 'invalid_entry' || code === 'no_entries') {
  const result: CardioErrors = {};
  for (const item of details.fields ?? []) {const field = FIELD_OF[item.field ?? '']; if (field) result[field] = MESSAGE_OF[field];}
  return Object.keys(result).length ? result : {duration: DURATION_MESSAGE};
 }
 return null;
}
