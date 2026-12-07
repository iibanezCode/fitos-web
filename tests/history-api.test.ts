import {afterEach,expect,test,vi} from 'vitest';
import {history,HistoryError} from '../app/history/api';
import {groupByWeek} from '../app/history/group';
const response=(body:unknown,status=200)=>new Response(body===null?null:JSON.stringify(body),{status});
afterEach(()=>{vi.unstubAllGlobals();document.cookie='fitos_csrf=; Max-Age=0';});
test('the_client_calls_the_history_routes',async()=>{
 document.cookie='fitos_csrf=token%20csrf';const fetcher=vi.fn().mockResolvedValueOnce(response({items:[],next_cursor:'a/b'})).mockResolvedValueOnce(response({items:[],next_cursor:null})).mockResolvedValueOnce(response({session:{id:'a/b',started_at:'2026-12-01T10:00:00Z',duration_s:60,exercises:[]}})).mockResolvedValueOnce(response(null,204));vi.stubGlobal('fetch',fetcher);
 expect((await history.list()).next_cursor).toBe('a/b');await history.list('a/b');expect((await history.get('a/b')).id).toBe('a/b');await history.remove('a/b');
 expect(fetcher.mock.calls.map(([url,options])=>[url,options.method,options.credentials,options.cache])).toEqual([['/api/sessions','GET','same-origin','no-store'],['/api/sessions?cursor=a%2Fb','GET','same-origin','no-store'],['/api/sessions/a%2Fb','GET','same-origin','no-store'],['/api/sessions/a%2Fb','DELETE','same-origin','no-store']]);expect(fetcher.mock.calls[3][1].headers['X-CSRF-Token']).toBe('token csrf');
});
test('history_errors_cover_auth_missing_network_and_malformed_bodies',async()=>{
 const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);fetcher.mockResolvedValueOnce(response({error:{code:'expired'}},401)).mockResolvedValueOnce(response({error:{code:'not_found'}},404)).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(new Response('broken')).mockResolvedValueOnce(response({wrong:true}));
 for(const [run,status,code] of [[()=>history.list(),401,'expired'],[()=>history.get('missing'),404,'not_found'],[()=>history.list(),0,'network_error'],[()=>history.list(),200,'unexpected_error'],[()=>history.list(),0,'unexpected_error']] as const){const error=await run().catch(e=>e);expect(error).toBeInstanceOf(HistoryError);expect(error).toMatchObject({status,code});}
});
test('week_grouping_uses_member_timezone_and_keeps_server_order',()=>{
 const items=[{id:'one',started_at:'2026-12-07T00:30:00Z',duration_s:1,sets:1,volume_kg:1},{id:'two',started_at:'2026-12-06T23:30:00Z',duration_s:1,sets:1,volume_kg:1}];
 expect(groupByWeek(items,'Europe/Madrid',new Date('2026-12-07T12:00:00Z')).map(g=>g.items.map(i=>i.id))).toEqual([['one','two']]);expect(groupByWeek(items,'America/New_York',new Date('2026-12-07T12:00:00Z')).map(g=>g.label)).toEqual(['Semana pasada']);
});
