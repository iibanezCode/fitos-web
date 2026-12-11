import {afterEach,expect,test,vi} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {routines,RoutineError,resolveNames,routineMessage} from '../app/routines/api';
const input={name:'Fuerza',exercises:[{exercise_id:'a',target_sets:3,target_reps:10}]};
afterEach(()=>{vi.unstubAllGlobals();document.cookie='fitos_csrf=; Max-Age=0';});
test('routine_calls_use_same_origin_api_routes_with_csrf_on_mutations',async()=>{
 document.cookie='fitos_csrf=token%20csrf';const fetcher=vi.fn().mockImplementation(()=>Promise.resolve(new Response(JSON.stringify({routine:{id:'r',...input}}))));vi.stubGlobal('fetch',fetcher);
 await routines.exercises('Bíceps');await routines.list();await routines.get('a/b');await routines.create(input);await routines.update('a/b',input);
 expect(fetcher.mock.calls.map(c=>c[0])).toEqual(['/api/exercises?q=B%C3%ADceps','/api/routines','/api/routines/a%2Fb','/api/routines','/api/routines/a%2Fb']);
 expect(fetcher.mock.calls.map(c=>c[1].method)).toEqual(['GET','GET','GET','POST','PUT']);
 for(const [,options] of fetcher.mock.calls){expect(options.credentials).toBe('same-origin');expect(options.cache).toBe('no-store');if(options.method!=='GET'){expect(options.headers['X-CSRF-Token']).toBe('token csrf');expect(JSON.parse(options.body)).toEqual(input);}}
});
test.each([[401,'unauthorized'],[403,'csrf_failed'],[404,'not_found'],[422,'validation_error']])('preserves %s and its error code',async(status,code)=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({error:{code}}),{status})));await expect(routines.get('r')).rejects.toMatchObject({status,code});
});
test('handles network failures and empty successful bodies',async()=>{const f=vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce(new Response(null,{status:204})).mockResolvedValueOnce(new Response(''));vi.stubGlobal('fetch',f);await expect(routines.list()).rejects.toBeInstanceOf(RoutineError);expect((await routines.create(input)).id).toBeUndefined();expect((await routines.update('r',input)).id).toBeUndefined();});
test('resolves absent exercise names and preserves unknown exercises',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify([{id:'a',name:'Sentadilla'}]))));expect((await resolveNames({...input,exercises:[...input.exercises,{exercise_id:'missing',target_sets:1,target_reps:2}]})).exercises.map(e=>e.name)).toEqual(['Sentadilla','Ejercicio desconocido']);});
test('routine_lifecycle_calls_use_the_contract_routes_with_csrf',async()=>{
 document.cookie='fitos_csrf=token%20csrf';const fetcher=vi.fn().mockImplementation(()=>Promise.resolve(new Response(JSON.stringify({routine:{id:'r',archived:true,...input}}))));vi.stubGlobal('fetch',fetcher);
 await routines.list(true);await routines.list(false);await routines.duplicate('a/b');await routines.archive('a/b');await routines.restore('a/b');
 fetcher.mockResolvedValueOnce(new Response(null,{status:204}));await routines.remove('a/b');
 expect(fetcher.mock.calls.map(c=>c[0])).toEqual(['/api/routines?archived=true','/api/routines','/api/routines/a%2Fb/duplicate','/api/routines/a%2Fb/archive','/api/routines/a%2Fb/restore','/api/routines/a%2Fb']);
 expect(fetcher.mock.calls.map(c=>c[1].method)).toEqual(['GET','GET','POST','POST','POST','DELETE']);
 for(const [,options] of fetcher.mock.calls){expect(options.credentials).toBe('same-origin');expect(options.cache).toBe('no-store');expect(options.body).toBeUndefined();if(options.method!=='GET')expect(options.headers['X-CSRF-Token']).toBe('token csrf');}
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({routine:{id:'r',archived:true,...input}}))));expect((await routines.archive('r')).archived).toBe(true);
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({error:{code:'routine_archived'}}),{status:409})));await expect(routines.update('r',input)).rejects.toMatchObject({status:409,code:'routine_archived'});
 expect(routineMessage(new RoutineError('routine_archived',409))).toBe('Esta rutina está archivada. Restáurala para editarla o empezarla.');
});
test('the_routines_contract_is_vendored_at_the_proposal_revision',()=>{
 const lock=readFileSync('contracts.lock','utf8');
 for(const [file,sha,revision] of [['routines-api.md','a89c839cc1b17d080d7c7241583df803924925deaeb9bc807bedfa6e23f81ab8','877ed140cb5cca1624d38586fec707a289180a89'],['session-api.md','f583c988a94be468706f8e9879af27486e22b64a674e2c8100b62f8588c2723d','877ed140cb5cca1624d38586fec707a289180a89'],['history-api.md','b1264b28832c319fd0ab70a454d4840eb575a4f2591ae66ad318306c6d683688','877ed140cb5cca1624d38586fec707a289180a89']]){
  expect(createHash('sha256').update(readFileSync('contracts/'+file)).digest('hex')).toBe(sha);
  expect(lock).toContain(file+':\n    revision: '+revision+'\n    sha256: '+sha);
 }
});
