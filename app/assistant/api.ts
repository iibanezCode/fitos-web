import type { AssistantStatus, ConversationSummary, Conversation, AssistantMessage, TurnResult } from './types';

export class AssistantError extends Error {
  constructor(public code: string, public status = 0) { super(code); }
}
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const string = (v: unknown): v is string => typeof v === 'string';
const date = (v: unknown) => string(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const fact = (v: unknown) => object(v) && string(v.label) && typeof v.value === 'number' && Number.isFinite(v.value) && (string(v.unit) || v.unit === null);
const source = (v: unknown) => object(v) && ((v.kind === 'workout' && string(v.id)) || (v.kind === 'nutrition_day' && date(v.date)));
const message = (v: unknown): v is AssistantMessage => object(v) && string(v.id) && (v.role === 'user' || v.role === 'assistant') && string(v.text) && (v.range === null || (object(v.range) && date(v.range.from) && date(v.range.to))) && Array.isArray(v.facts) && v.facts.every(fact) && Array.isArray(v.sources) && v.sources.every(source) && (v.refusal === null || v.refusal === 'medical') && (v.action === null || object(v.action));
const status = (v: unknown): v is AssistantStatus => object(v) && typeof v.enabled === 'boolean' && (string(v.provider) || v.provider === null) && typeof v.configured === 'boolean';
const summary = (v: unknown) => object(v) && string(v.id) && string(v.title) && string(v.last_message_at) && !Number.isNaN(Date.parse(v.last_message_at));
const summaries = (v: unknown): v is ConversationSummary[] => Array.isArray(v) && v.every(summary);
const conversation = (v: unknown): v is Conversation => object(v) && string(v.id) && Array.isArray(v.messages) && v.messages.every(message);
const created = (v: unknown): v is { id: string } => object(v) && string(v.id);
const turn = (v: unknown): v is TurnResult => object(v) && ((message(v.message) && v.degraded === undefined) || (v.message === undefined && object(v.degraded) && string(v.degraded.code) && string(v.degraded.message)));
const empty = (v: unknown): v is void => v === undefined;

async function call<T>(path: string, method: string, valid: (v: unknown) => v is T, data?: unknown): Promise<T> {
  const csrf = typeof document === 'undefined' ? '' : decodeURIComponent(document.cookie.split(';').map(x => x.trim()).find(x => x.startsWith('fitos_csrf='))?.slice(11) || '');
  let response: Response;
  try {
    response = await fetch('/api/ai' + path, { method, credentials: 'same-origin', cache: 'no-store', ...(method === 'GET' ? {} : { headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf } }), ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
  } catch { throw new AssistantError('network_error'); }
  if (response.ok && response.status === 204) {
    if (!valid(undefined)) throw new AssistantError('unexpected_error', 204);
    return undefined as T;
  }
  let body: unknown;
  try { body = await response.json(); } catch { throw new AssistantError('unexpected_error', response.status); }
  if (!response.ok) {
    const outer = object(body) ? body : {};
    const inner = object(outer.error) ? outer.error : {};
    const code = string(inner.code) ? inner.code : string(outer.code) ? outer.code : string(outer.error) ? outer.error : 'unexpected_error';
    throw new AssistantError(code, response.status);
  }
  if (!valid(body)) throw new AssistantError('unexpected_error', response.status);
  return body;
}
export const assistant = {
  status: () => call('/status', 'GET', status),
  conversations: () => call('/conversations', 'GET', summaries),
  createConversation: () => call('/conversations', 'POST', created),
  conversation: (id: string) => call('/conversations/' + encodeURIComponent(id), 'GET', conversation),
  deleteConversation: (id: string) => call('/conversations/' + encodeURIComponent(id), 'DELETE', empty),
  send: (id: string, text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 1 || trimmed.length > 2000) throw new AssistantError('invalid_text', 422);
    return call('/conversations/' + encodeURIComponent(id) + '/messages', 'POST', turn, { text: trimmed });
  },
};
