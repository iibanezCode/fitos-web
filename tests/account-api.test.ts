import {test,expect,vi,afterEach} from 'vitest';
import {account,AccountError} from '../app/account/api';
const profile={display_name:'Ana',timezone:'Europe/Madrid',units:'kg',locale:'es-ES',theme:'light'};
afterEach(()=>{vi.unstubAllGlobals();document.cookie='fitos_csrf=; Max-Age=0; path=/';});
test('profile_calls_use_same_origin_me_routes',async()=>{
 const fetcher=vi.fn().mockImplementation(async()=>new Response(JSON.stringify(profile)));vi.stubGlobal('fetch',fetcher);document.cookie='fitos_csrf=test%20token; path=/';
 await account.profile();await account.saveProfile({display_name:'Ana',timezone:'Europe/Madrid',units:'kg'});await account.preferences('dark');
 fetcher.mockResolvedValue(new Response(null,{status:204}));await account.password('old','new');await account.revoke('a/b');
 fetcher.mockResolvedValue(new Response('[]'));await account.sessions();
 expect(fetcher.mock.calls.map(([url,options])=>[url,options.method])).toEqual([['/api/me/profile','GET'],['/api/me/profile','PUT'],['/api/me/preferences','PUT'],['/api/me/profile','GET'],['/api/me/password','POST'],['/api/me/sessions/a%2Fb','DELETE'],['/api/me/sessions','GET']]);
 for(const [,options] of fetcher.mock.calls){expect(options.credentials).toBe('same-origin');expect(options.cache).toBe('no-store');expect(options.headers.Origin).toBeUndefined();if(options.method!=='GET')expect(options.headers['X-CSRF-Token']).toBe('test token');}
 expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({display_name:'Ana',timezone:'Europe/Madrid',units:'kg'});
 expect(JSON.parse(fetcher.mock.calls[2][1].body)).toEqual({theme:'dark'});
 expect(JSON.parse(fetcher.mock.calls[4][1].body)).toEqual({current_password:'old',new_password:'new'});
});
test('profile_accepts_flat_and_wrapped_put_responses',async()=>{const f=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(profile))).mockResolvedValueOnce(new Response(JSON.stringify({profile})));vi.stubGlobal('fetch',f);for(let n=0;n<2;n++)expect(await account.saveProfile({display_name:'Ana',timezone:'Europe/Madrid',units:'kg'})).toEqual(profile);});
test.each([[401,'unauthenticated'],[403,'csrf_failed'],[403,'wrong_current_password'],[404,'not_found'],[422,'invalid_request']])('preserves_error_%s_%s',async(status,code)=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({error:{code}}),{status})));await expect(account.profile()).rejects.toMatchObject({status,code});});
test('network_and_non_json_errors_are_mapped',async()=>{vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('offline')));await expect(account.profile()).rejects.toEqual(new AccountError('network_error'));vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('no',{status:500})));await expect(account.profile()).rejects.toMatchObject({status:500,code:'unexpected_error'});});

test('preferences_accepts_empty_success_body_then_reloads_profile',async()=>{const f=vi.fn().mockResolvedValueOnce(new Response(null,{status:200})).mockResolvedValueOnce(new Response(JSON.stringify(profile)));vi.stubGlobal('fetch',f);expect(await account.preferences('dark')).toEqual(profile);expect(f).toHaveBeenCalledTimes(2);});
