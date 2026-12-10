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
 for(const [file,sha,revision] of [['routines-api.md','a85c1340d6694a7626ae08b19b527c3d950cd5f3534b6f3c33e8f0bbcaddc973','9835081ab548561fa87078dcec6f3a7a4dd115ea'],['session-api.md','4e6dd1151cc7f261d032c71a6db2c34d3a1c4967a91aaaded2b8d5c836b89ce0','e9a82058be9ffd982cc8f31cb0157705c31c3c7d']]){
  expect(createHash('sha256').update(readFileSync('contracts/'+file)).digest('hex')).toBe(sha);
  expect(lock).toContain(file+':\n    revision: '+revision+'\n    sha256: '+sha);
 }
});
