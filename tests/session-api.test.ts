import {afterEach, expect, test, vi} from 'vitest';
import {sessions, SessionError, SessionConflictError, sessionMessage, resolveDraftNames} from '../app/sessions/api';
import {routines} from '../app/routines/api';
const draft = {version: 2, started_at: '2026-12-01T10:00:00Z', exercises: [{exercise_id:'a', name:'Press', sets:[{weight_kg:null, reps:8, completed:false}]}]};
const response = (body: unknown, status=200) => new Response(body == null ? null : JSON.stringify(body), {status});
afterEach(() => {vi.restoreAllMocks(); vi.unstubAllGlobals(); document.cookie='fitos_csrf=; Max-Age=0';});
test('session_calls_use_same_origin_api_routes_with_csrf_on_mutations', async () => {
 document.cookie='fitos_csrf=token%20csrf';
 const fetcher=vi.fn().mockImplementation(async()=>response({draft})); vi.stubGlobal('fetch',fetcher);
 expect(await sessions.draft()).toEqual(draft); await sessions.start('r'); await sessions.save(2,draft.exercises,draft.started_at); await sessions.finish(2); fetcher.mockResolvedValue(response(null,204)); await sessions.discard(); expect(await sessions.draft()).toBeNull();
 expect(fetcher.mock.calls.map(([url,options])=>[url, options.method])).toEqual([['/api/sessions/draft','GET'],['/api/sessions/draft','POST'],['/api/sessions/draft','PUT'],['/api/sessions/draft/finish','POST'],['/api/sessions/draft','DELETE'],['/api/sessions/draft','GET']]);
 for (const [,options] of fetcher.mock.calls) {expect(options).toMatchObject({credentials:'same-origin',cache:'no-store'}); if(options.method!=='GET') expect(options.headers['X-CSRF-Token']).toBe('token csrf');}
 expect(JSON.parse(fetcher.mock.calls[2][1].body)).toEqual({base_version:2,started_at:draft.started_at,exercises:[{exercise_id:'a',sets:draft.exercises[0].sets}]});
 expect(JSON.parse(fetcher.mock.calls[3][1].body)).toEqual({base_version:2});
});
test('flat envelopes empty responses and all error shapes remain safe', async () => {
 const fetcher=vi.fn().mockResolvedValue(response(draft)); vi.stubGlobal('fetch',fetcher); expect(await sessions.start('r')).toEqual(draft);
 fetcher.mockImplementation(async()=>new Response('')); expect(await sessions.draft()).toBeNull(); await expect(sessions.start('r')).rejects.toBeInstanceOf(SessionError);
 for (const body of [{error:{code:'version_conflict'},draft}, {code:'version_conflict',draft}, {error:'draft_exists',draft}, {error:{code:'version_conflict',draft}}, {error:{code:'version_conflict'}}]) {
  fetcher.mockImplementation(async()=>response(body,409)); const e=await sessions.save(2,[],draft.started_at).catch(e=>e); expect(e).toBeInstanceOf(SessionConflictError); expect(e.draft).toEqual('draft' in body || typeof body.error==='object' && 'draft' in body.error ? draft : null);
 }
 for (const [status,code,text] of [[401,'expired','caducado'],[403,'csrf_failed','validar'],[404,'not_found','Rutina no encontrada'],[422,'invalid_set','Revisa']] as const) {
  fetcher.mockImplementation(async()=>response({error:{code}},status)); const error=await sessions.start('r').catch(e=>e); expect(error.status).toBe(status); expect(sessionMessage(error)).toContain(text);
 }
 fetcher.mockRejectedValue(new Error()); expect(sessionMessage(await sessions.draft().catch(e=>e))).toContain('conexión');
});
test('missing names resolve once and catalog failures keep the draft usable', async()=>{
 const raw={...draft,exercises:[{...draft.exercises[0],name:undefined}]}; const catalog=vi.spyOn(routines,'exercises').mockResolvedValue([{id:'a',slug:'a',name:'Press banca'}]); expect((await resolveDraftNames(raw)).exercises[0].name).toBe('Press banca'); catalog.mockRejectedValue(new Error()); expect((await resolveDraftNames(raw)).exercises[0].name).toBe('Ejercicio desconocido');
});
test('last_time_uses_the_encoded_same_origin_route_and_handles_empty_and_failure',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce(response({sets:[{weight_kg:0,reps:8}],performed_at:'2026-12-01T10:00:00Z'})).mockResolvedValueOnce(response(null,204)).mockResolvedValueOnce(response({error:{code:'unavailable'}},503)); vi.stubGlobal('fetch',fetcher);
 expect((await sessions.lastTime('a/b'))?.sets[0]).toEqual({weight_kg:0,reps:8}); expect(await sessions.lastTime('a/b')).toBeNull(); await expect(sessions.lastTime('a/b')).rejects.toMatchObject({status:503,code:'unavailable'});
 expect(fetcher.mock.calls.every(([url,options])=>url==='/api/exercises/a%2Fb/last-time'&&options.credentials==='same-origin'&&options.cache==='no-store')).toBe(true);
});
test('a_routine_archived_conflict_is_not_a_draft_conflict_message', async () => {
 vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({error: {code: 'routine_archived'}}, 409)));
 const e = await sessions.start('r').catch(e => e);
 expect(e).toBeInstanceOf(SessionConflictError); expect(e.code).toBe('routine_archived'); expect(e.draft).toBeNull();
 expect(sessionMessage(e)).toBe('Esta rutina está archivada. Restáurala para editarla o empezarla.');
 expect(sessionMessage(new SessionConflictError('draft_exists', null))).not.toContain('archivada');
});
