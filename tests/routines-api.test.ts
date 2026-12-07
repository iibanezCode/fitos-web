import {afterEach,expect,test,vi} from 'vitest';
import {routines,RoutineError,resolveNames} from '../app/routines/api';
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
