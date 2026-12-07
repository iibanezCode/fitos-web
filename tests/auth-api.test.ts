import {expect,test,vi,afterEach} from 'vitest';
import {auth,AuthError} from '../app/auth/api';
afterEach(()=>{vi.unstubAllGlobals();document.cookie='fitos_csrf=; Max-Age=0';});
test('logout_sends_csrf_header',async()=>{document.cookie='fitos_csrf=secret';const fetcher=vi.fn().mockResolvedValue(new Response(null,{status:204}));vi.stubGlobal('fetch',fetcher);await auth.logout();expect(fetcher).toHaveBeenCalledWith('/api/auth/logout',expect.objectContaining({method:'POST',headers:{'X-CSRF-Token':'secret'},credentials:'same-origin'}));});
test('errors_include_server_cooldown',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({error:{code:'resend_cooldown',retry_after_s:23}}),{status:429})));await expect(auth.resend('a@b.es')).rejects.toMatchObject({code:'resend_cooldown',retryAfter:23} satisfies Partial<AuthError>);});
