// The professional collaboration client (contracts/professional-api.md): member routes under
// /api/collaboration and the invitation link routes under /api/pro. Every response is validated.
export const SCOPES = ['training', 'nutrition', 'progress'] as const;
export type Scope = typeof SCOPES[number];
export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'revoked' | 'expired';
export type Specialty = 'trainer' | 'nutritionist';
export type Invitation = { id: string; email: string; scopes: Scope[]; status: InvitationStatus; expires_at: string; created_at: string };
export type Relation = { id: string; professional: { name: string; specialty: Specialty }; scopes: Scope[]; status: 'active' | 'ended'; started_at: string; ended_at: string | null; ended_by: 'member' | 'professional' | null };
export const EVENT_KINDS = ['invitation_created', 'invitation_accepted', 'invitation_declined', 'invitation_revoked', 'invitation_expired', 'grants_changed', 'relation_ended', 'account_linked', 'read'] as const;
export type EventKind = typeof EVENT_KINDS[number];
export type AuditEvent = { id: string; at: string; kind: EventKind; professional: { name: string }; scope: Scope | null };
export type Lookup = { id?: string; status: InvitationStatus; member_name: string; scopes: Scope[]; expires_at: string; invited_email: string; account_exists: boolean };
export type ProClient = { id: string; name: string; scopes: Scope[]; status: 'active' | 'ended'; started_at: string; ended_at: string | null };
export type ProClients = { items: ProClient[]; active_count: number; limit: number };
export type Row = Record<string, unknown>;
export type ClientSummary = { client: Row & { name: string }; scopes: Scope[]; training?: Row; nutrition?: Row; progress?: Row };
export type TrainingData = { sessions: Row[]; routines: Row[]; weekly_volume: Row[] };
export type NutritionData = { days: Row[]; target: unknown };
export type ProgressData = { weight_trend: Row[]; waist_trend: Row[]; records: unknown; streak_weeks: unknown };
export type ReceivedInvitation = { id: string; member_name: string; scopes: Scope[]; status: InvitationStatus; expires_at: string };

export class CollaborationError extends Error {
  constructor(public code: string, public status = 0, public field?: string) { super(code); }
}

type Obj = Record<string, unknown>;
const object = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const instant = (v: unknown): v is string => text(v) && !Number.isNaN(Date.parse(v));
const maybeInstant = (v: unknown) => v === null || instant(v);
const scopes = (v: unknown): v is Scope[] => Array.isArray(v) && v.length > 0 && v.every((s) => (SCOPES as readonly unknown[]).includes(s));
const status = (v: unknown): v is InvitationStatus => ['pending', 'accepted', 'declined', 'revoked', 'expired'].includes(v as string);
const list = <T>(item: (v: unknown) => v is T) => (v: unknown): v is { items: T[] } => object(v) && Array.isArray(v.items) && v.items.every(item);
const invitation = (v: unknown): v is Invitation => object(v) && text(v.id) && text(v.email) && scopes(v.scopes) && status(v.status) && instant(v.expires_at) && instant(v.created_at);
const relation = (v: unknown): v is Relation => object(v) && text(v.id) && object(v.professional) && text(v.professional.name) && ['trainer', 'nutritionist'].includes(v.professional.specialty as string) && scopes(v.scopes) && (v.status === 'active' || v.status === 'ended') && instant(v.started_at) && maybeInstant(v.ended_at) && (v.ended_by === null || v.ended_by === 'member' || v.ended_by === 'professional');
// An event never holds a health value: any key outside the contract makes the response invalid.
const EVENT_KEYS = ['id', 'at', 'kind', 'professional', 'scope'];
const event = (v: unknown): v is AuditEvent => object(v) && Object.keys(v).every((k) => EVENT_KEYS.includes(k)) && text(v.id) && instant(v.at) && (EVENT_KINDS as readonly unknown[]).includes(v.kind) && object(v.professional) && text(v.professional.name) && (v.scope === null || (SCOPES as readonly unknown[]).includes(v.scope));
const audit = (v: unknown): v is { items: AuditEvent[]; next: string | null } => list(event)(v) && ((v as Obj).next === null || text((v as Obj).next));
const lookup = (v: unknown): v is Lookup => object(v) && (v.id === undefined || text(v.id)) && status(v.status) && text(v.member_name) && scopes(v.scopes) && instant(v.expires_at) && text(v.invited_email) && typeof v.account_exists === 'boolean';
const received = (v: unknown): v is ReceivedInvitation => object(v) && text(v.id) && text(v.member_name) && scopes(v.scopes) && status(v.status) && instant(v.expires_at);
// A client row holds only what the contract lists: an email, handle or health value makes it invalid.
const CLIENT_KEYS = ['id', 'name', 'scopes', 'status', 'started_at', 'ended_at'];
const client = (v: unknown): v is ProClient => object(v) && Object.keys(v).every((k) => CLIENT_KEYS.includes(k)) && text(v.id) && text(v.name) && scopes(v.scopes) && (v.status === 'active' || v.status === 'ended') && instant(v.started_at) && maybeInstant(v.ended_at);
const clients = (v: unknown): v is ProClients => list(client)(v) && Number.isInteger((v as Obj).active_count) && Number.isInteger((v as Obj).limit);
// The client file never holds an identity or a private field: any such key, at any depth, makes
// the response invalid (PRO-R06). The inner shape of each scope is read defensively by the screens.
const FORBIDDEN_KEYS = ['email', 'handle', 'community', 'recipe', 'recipes', 'note', 'notes'];
const clean = (v: unknown): boolean => Array.isArray(v) ? v.every(clean) : object(v) ? Object.entries(v).every(([k, x]) => !FORBIDDEN_KEYS.includes(k.toLowerCase()) && clean(x)) : true;
const rows = (v: unknown): v is Row[] => Array.isArray(v) && v.every(object);
const summary = (v: unknown): v is ClientSummary => {
  if (!object(v) || !clean(v) || !object(v.client) || !text(v.client.name) || !scopes(v.scopes)) return false;
  // Each scope key appears only when granted.
  const granted = v.scopes as Scope[];
  return SCOPES.every((s) => v[s] === undefined ? true : granted.includes(s) && object(v[s]));
};
const trainingData = (v: unknown): v is TrainingData => object(v) && clean(v) && rows(v.sessions) && rows(v.routines) && rows(v.weekly_volume);
const nutritionData = (v: unknown): v is NutritionData => object(v) && clean(v) && rows(v.days);
const progressData = (v: unknown): v is ProgressData => object(v) && clean(v) && rows(v.weight_trend) && rows(v.waist_trend);
const anyObject = (v: unknown): v is Obj => object(v);

function csrf() {
  if (typeof document === 'undefined') return '';
  const pair = document.cookie.split(';').map((x) => x.trim()).find((x) => x.startsWith('fitos_csrf='));
  if (!pair) return '';
  try { return decodeURIComponent(pair.slice('fitos_csrf='.length)); } catch { return ''; }
}
async function call<T>(path: string, method: string, valid: (v: unknown) => v is T, data?: object): Promise<T> {
  const write = method !== 'GET';
  let response: Response;
  try {
    response = await fetch('/api' + path, { method, credentials: 'same-origin', cache: 'no-store', headers: { ...(data ? { 'Content-Type': 'application/json' } : {}), ...(write ? { 'X-CSRF-Token': csrf() } : {}) }, ...(data ? { body: JSON.stringify(data) } : {}) });
  } catch { throw new CollaborationError('network_error'); }
  let body: unknown;
  try { body = await response.json(); } catch { throw new CollaborationError('unexpected_error', response.status); }
  if (!response.ok) {
    const e = object(body) && object(body.error) ? body.error : {};
    throw new CollaborationError(text(e.code) ? e.code : 'unexpected_error', response.status, text(e.field) ? e.field : undefined);
  }
  if (!valid(body)) throw new CollaborationError('unexpected_error', response.status);
  return body;
}
const seg = encodeURIComponent;
export const collaboration = {
  invitations: async () => (await call('/collaboration/invitations', 'GET', list(invitation))).items,
  invite: (email: string, chosen: Scope[]) => call('/collaboration/invitations', 'POST', invitation, { email, scopes: chosen }),
  revokeInvitation: (id: string) => call(`/collaboration/invitations/${seg(id)}/revoke`, 'POST', invitation),
  relations: async () => (await call('/collaboration/relations', 'GET', list(relation))).items,
  changeScopes: (id: string, chosen: Scope[]) => call(`/collaboration/relations/${seg(id)}/scopes`, 'PUT', relation, { scopes: chosen }),
  revokeRelation: (id: string) => call(`/collaboration/relations/${seg(id)}/revoke`, 'POST', relation),
  audit: (cursor?: string | null) => call('/collaboration/audit' + (cursor ? '?cursor=' + seg(cursor) : ''), 'GET', audit),
  lookup: (token: string) => call(`/pro/invitations/by-token/${seg(token)}`, 'GET', lookup),
  signup: (data: { token: string; name: string; password: string; specialty: Specialty }) => call('/pro/signup', 'POST', anyObject, data),
  me: () => call('/pro/me', 'GET', (v): v is { name: string; email: string; specialty: Specialty } => object(v) && text(v.name) && text(v.email)),
  received: async () => (await call('/pro/invitations', 'GET', list(received))).items,
  clients: (status: 'active' | 'ended', q = '') => call('/pro/clients?status=' + status + (q ? '&q=' + seg(q) : ''), 'GET', clients),
  summary: (id: string) => call(`/pro/clients/${seg(id)}/summary`, 'GET', summary),
  training: (id: string) => call(`/pro/clients/${seg(id)}/training`, 'GET', trainingData),
  nutrition: (id: string) => call(`/pro/clients/${seg(id)}/nutrition`, 'GET', nutritionData),
  progress: (id: string) => call(`/pro/clients/${seg(id)}/progress`, 'GET', progressData),
  decline: (id: string) => call(`/pro/invitations/${seg(id)}/decline`, 'POST', anyObject),
  accept: (id: string, linkAccount = false) => call(`/pro/invitations/${seg(id)}/accept`, 'POST', anyObject, linkAccount ? { link_account: true } : {}),
};
