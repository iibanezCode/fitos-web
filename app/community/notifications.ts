export class NotificationsError extends Error {
  constructor(public code: string, public status = 0) { super(code); }
}
export type Notification = { id: string; type: string; group: string; created_at: string; read: boolean; payload: Record<string, unknown> };
export type NotificationsPage = { items: Notification[]; next_cursor: string | null; unread_count: number };

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const count = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const notification = (v: unknown): v is Notification => object(v) && text(v.id) && text(v.type) && text(v.group) && text(v.created_at) && !Number.isNaN(Date.parse(v.created_at)) && typeof v.read === 'boolean' && object(v.payload);
const page = (v: unknown): v is NotificationsPage => object(v) && Array.isArray(v.items) && v.items.every(notification) && (v.next_cursor === null || text(v.next_cursor)) && count(v.unread_count);
const unread = (v: unknown): v is { unread_count: number } => object(v) && count(v.unread_count);

function csrf() {
  if (typeof document === 'undefined') return '';
  const pair = document.cookie.split(';').map(x => x.trim()).find(x => x.startsWith('fitos_csrf='));
  if (!pair) return '';
  try { return decodeURIComponent(pair.slice('fitos_csrf='.length)); } catch { return ''; }
}
async function call<T>(path: string, valid: (v: unknown) => v is T, data?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api/notifications' + path, { method: data ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store', ...(data ? { headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf() }, body: JSON.stringify(data) } : {}) });
  } catch { throw new NotificationsError('network_error'); }
  let body: unknown;
  try { body = await response.json(); } catch { throw new NotificationsError('unexpected_error', response.status); }
  if (!response.ok) {
    const inner = object(body) && object(body.error) ? body.error : {};
    throw new NotificationsError(text(inner.code) ? inner.code : 'unexpected_error', response.status);
  }
  if (!valid(body)) throw new NotificationsError('unexpected_error', response.status);
  return body;
}
export const notifications = {
  list: (cursor?: string | null) => call('/' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''), page),
  unreadCount: async () => (await call('/unread-count', unread)).unread_count,
  markAllRead: async () => (await call('/read', unread, { all: true })).unread_count,
};
