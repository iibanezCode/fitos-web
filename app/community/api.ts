export class CommunityError extends Error {
  constructor(public code: string, public status = 0, public detail: { reason?: string; availableFrom?: string; retryAfterS?: number; scope?: string } = {}) { super(code); }
}
export type Visibility = 'private' | 'friends' | 'public';
export const FIELDS = ['display_name', 'bio', 'streak', 'weekly_sessions'] as const;
export type Field = typeof FIELDS[number];
export type OwnProfile = { handle: string | null; display_name: string | null; initials: string; bio: string | null; visibility: Record<Field, Visibility>; handle_changed_at: string | null; handle_available_from: string | null; public_profile_enabled: boolean };
export type Shared = { display_name?: string; initials?: string; bio?: string | null; streak_weeks?: number; sessions_this_week?: number };
export type Preview = { as: 'friend' | 'public'; visible: boolean; profile: Shared | null };
export type FriendRequest = { id: string; handle: string; created_at: string };
export type Requests = { incoming: FriendRequest[]; outgoing: FriendRequest[] };
export type SentRequest = { id: string; status: string; to: { handle: string }; created_at: string };
export type Blocked = { handle: string; created_at: string };
export type Relation = 'self' | 'friend' | 'none';
export type PublicProfile = Shared & { handle: string; relation: Relation };
export const REASONS = ['harassment', 'impersonation', 'inappropriate_content', 'spam', 'other'] as const;
export type Reason = typeof REASONS[number];
export type Friend = { handle: string; since: string; profile: Shared };

type Obj = Record<string, unknown>;
const object = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const nullableText = (v: unknown) => v === null || typeof v === 'string';
const instant = (v: unknown): v is string => text(v) && !Number.isNaN(Date.parse(v));
const count = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const level = (v: unknown): v is Visibility => v === 'private' || v === 'friends' || v === 'public';
const shared = (v: unknown): v is Shared => object(v) && (v.display_name === undefined || text(v.display_name)) && (v.initials === undefined || text(v.initials)) && (v.bio === undefined || nullableText(v.bio)) && (v.streak_weeks === undefined || count(v.streak_weeks)) && (v.sessions_this_week === undefined || count(v.sessions_this_week));
const own = (v: unknown): v is OwnProfile => object(v) && (v.handle === null || text(v.handle)) && nullableText(v.display_name) && typeof v.initials === 'string' && nullableText(v.bio) && object(v.visibility) && FIELDS.every(f => level((v.visibility as Obj)[f])) && (v.handle_changed_at === null || instant(v.handle_changed_at)) && (v.handle_available_from === null || instant(v.handle_available_from)) && typeof v.public_profile_enabled === 'boolean';
const preview = (v: unknown): v is Preview => object(v) && (v.as === 'friend' || v.as === 'public') && typeof v.visible === 'boolean' && (v.profile === null ? !v.visible : v.visible && shared(v.profile));
const entry = (side: 'from' | 'to') => (v: unknown) => object(v) && text(v.id) && instant(v.created_at) && object(v[side]) && text((v[side] as Obj).handle);
const flat = (side: 'from' | 'to') => (v: unknown): FriendRequest => ({ id: (v as Obj).id as string, handle: ((v as Obj)[side] as Obj).handle as string, created_at: (v as Obj).created_at as string });
const requests = (v: unknown): v is { incoming: unknown[]; outgoing: unknown[] } => object(v) && Array.isArray(v.incoming) && v.incoming.every(entry('from')) && Array.isArray(v.outgoing) && v.outgoing.every(entry('to'));
const sent = (v: unknown): v is SentRequest => object(v) && text(v.id) && text(v.status) && entry('to')(v) && instant(v.created_at);
const accepted = (v: unknown): v is { handle: string; since: string } => object(v) && text(v.handle) && instant(v.since);
const friends = (v: unknown): v is { items: Friend[] } => object(v) && Array.isArray(v.items) && v.items.every(i => object(i) && text(i.handle) && instant(i.since) && shared(i.profile));
const blocks = (v: unknown): v is { items: Blocked[] } => object(v) && Array.isArray(v.items) && v.items.every(i => object(i) && text(i.handle) && instant(i.created_at));
const PUBLIC_KEYS = ['handle', 'relation', 'display_name', 'initials', 'bio', 'streak_weeks', 'sessions_this_week'];
const lookup = (v: unknown): v is PublicProfile => object(v) && Object.keys(v).every(k => PUBLIC_KEYS.includes(k)) && text(v.handle) && (v.relation === 'self' || v.relation === 'friend' || v.relation === 'none') && shared(v);
const filed = (v: unknown): v is { id: string } => object(v) && Object.keys(v).length === 1 && text(v.id);
const none = (v: unknown): v is undefined => v === undefined;

function csrf() {
  if (typeof document === 'undefined') return '';
  const pair = document.cookie.split(';').map(x => x.trim()).find(x => x.startsWith('fitos_csrf='));
  if (!pair) return '';
  try { return decodeURIComponent(pair.slice('fitos_csrf='.length)); } catch { return ''; }
}
async function call<T>(path: string, method: string, valid: (v: unknown) => v is T, data?: object): Promise<T> {
  let response: Response;
  const write = method !== 'GET';
  try {
    response = await fetch('/api/community' + path, { method, credentials: 'same-origin', cache: 'no-store', ...(write ? { headers: { ...(data ? { 'Content-Type': 'application/json' } : {}), 'X-CSRF-Token': csrf() } } : {}), ...(data ? { body: JSON.stringify(data) } : {}) });
  } catch { throw new CommunityError('network_error'); }
  if (response.status === 204) {
    if (!valid(undefined)) throw new CommunityError('unexpected_error', 204);
    return undefined as T;
  }
  let body: unknown;
  try { body = await response.json(); } catch { throw new CommunityError('unexpected_error', response.status); }
  if (!response.ok) {
    const e = object(body) && object(body.error) ? body.error : {};
    throw new CommunityError(text(e.code) ? e.code : 'unexpected_error', response.status, {
      reason: text(e.reason) ? e.reason : undefined, availableFrom: text(e.available_from) ? e.available_from : undefined,
      retryAfterS: typeof e.retry_after_s === 'number' ? e.retry_after_s : undefined, scope: text(e.scope) ? e.scope : undefined,
    });
  }
  if (!valid(body)) throw new CommunityError('unexpected_error', response.status);
  return body;
}
const seg = encodeURIComponent;
export const community = {
  profile: () => call('/profile', 'GET', own),
  saveProfile: (data: { bio?: string | null; visibility?: Partial<Record<Field, Visibility>> }) => call('/profile', 'PUT', own, data),
  setHandle: (handle: string) => call('/handle', 'PUT', own, { handle }),
  preview: (as: 'friend' | 'public') => call('/profile/preview?as=' + as, 'GET', preview),
  friends: async () => (await call('/friends', 'GET', friends)).items,
  requests: async (): Promise<Requests> => { const r = await call('/friend-requests', 'GET', requests); return { incoming: r.incoming.map(flat('from')), outgoing: r.outgoing.map(flat('to')) }; },
  sendRequest: (handle: string) => call('/friend-requests', 'POST', sent, { handle }),
  accept: (id: string) => call(`/friend-requests/${seg(id)}/accept`, 'POST', accepted),
  decline: (id: string) => call(`/friend-requests/${seg(id)}/decline`, 'POST', none),
  cancel: (id: string) => call(`/friend-requests/${seg(id)}`, 'DELETE', none),
  blocks: async () => (await call('/blocks', 'GET', blocks)).items,
  block: (handle: string) => call(`/blocks/${seg(handle)}`, 'PUT', none),
  unblock: (handle: string) => call(`/blocks/${seg(handle)}`, 'DELETE', none),
  report: (data: { handle: string; reason: Reason; note?: string }) => call('/reports', 'POST', filed, data),
  profileOf: (handle: string) => call(`/profiles/${seg(handle)}`, 'GET', lookup),
  removeFriend: (handle: string) => call(`/friends/${seg(handle)}`, 'DELETE', none),
};
