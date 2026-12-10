import {afterEach,expect,test,vi} from 'vitest';
import {progress,ProgressError} from '../app/progress/api';
import {formatRange,formatTime,formatToday} from '../app/progress/format';
import {hasHistory} from '../app/progress/history';
import {history} from '../app/history/api';
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
test('the_client_calls_the_progress_routes',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:125}))).mockResolvedValueOnce(new Response(JSON.stringify([{id:'a',started_at:'2026-12-08T10:00:00Z',routine_name:'Fuerza',duration_s:90}])));vi.stubGlobal('fetch',fetcher);
 expect((await progress.week()).sessions).toBe(2);expect((await progress.today())[0].id).toBe('a');
 expect(fetcher.mock.calls.map(call=>call[0])).toEqual(['/api/progress/week','/api/sessions/today']);
 expect(fetcher.mock.calls[0][1]).toMatchObject({credentials:'same-origin',cache:'no-store'});
});
test('progress_rejects_failed_and_malformed_responses',async()=>{
 const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
 fetcher.mockRejectedValueOnce(new Error('offline'));await expect(progress.week()).rejects.toMatchObject({code:'network_error'});
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'expired'}}),{status:401}));await expect(progress.week()).rejects.toMatchObject({status:401,code:'expired'});
 fetcher.mockResolvedValueOnce(new Response('bad'));await expect(progress.week()).rejects.toBeInstanceOf(ProgressError);
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({sessions:1})));await expect(progress.week()).rejects.toMatchObject({code:'unexpected_error'});
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({items:[]})));await expect(progress.today()).rejects.toMatchObject({code:'unexpected_error'});
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify([{id:'a'}])));await expect(progress.today()).rejects.toMatchObject({code:'unexpected_error'});
});
test('progress_formats_local_dates_without_browser_shift',()=>{
 expect(formatRange('2026-12-07','2026-12-13')).toContain('7 dic');
 expect(formatTime('2026-12-07T23:30:00Z','Europe/Madrid')).toBe('00:30');
 expect(formatToday(new Date('2026-12-07T23:30:00Z'),'Europe/Madrid')).toContain('8 de diciembre');
});
test('history_presence_uses_the_first_page_and_propagates_failure',async()=>{
 const list=vi.spyOn(history,'list').mockResolvedValueOnce({items:[],next_cursor:null}).mockResolvedValueOnce({items:[{id:'a',started_at:'x',duration_s:1,sets:1,volume_kg:1}],next_cursor:null}).mockRejectedValueOnce(new Error('offline'));
 expect(await hasHistory()).toBe(false);expect(await hasHistory()).toBe(true);await expect(hasHistory()).rejects.toThrow('offline');expect(list).toHaveBeenCalledTimes(3);
});
test('the_client_calls_the_training_and_target_routes',async()=>{
 const target={sessions_per_week:3,next:{sessions_per_week:4,effective_from:'2026-12-14'}};
 const fetcher=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:125,active_days:2,target,streak:{current_weeks:1,best_weeks:2}}))).mockResolvedValueOnce(new Response(JSON.stringify(target))).mockResolvedValueOnce(new Response(JSON.stringify(target)));vi.stubGlobal('fetch',fetcher);
 expect((await progress.training()).streak.best_weeks).toBe(2);expect((await progress.target()).next?.effective_from).toBe('2026-12-14');expect((await progress.setTarget(4)).sessions_per_week).toBe(3);
 expect(fetcher.mock.calls.map(call=>call[0])).toEqual(['/api/progress/training','/api/training/target','/api/training/target']);expect(fetcher.mock.calls[2][1]).toMatchObject({method:'PUT',body:JSON.stringify({sessions_per_week:4})});
});
test('the_client_rejects_malformed_training_and_target_bodies',async()=>{
 const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
 const ok={week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:1,active_days:2,target:{sessions_per_week:3,next:null},streak:{current_weeks:1,best_weeks:2}};
 for(const bad of [{...ok,streak:undefined},{...ok,active_days:1.5},{...ok,target:{sessions_per_week:15,next:null}},{...ok,target:{sessions_per_week:3,next:{sessions_per_week:4,effective_from:'lunes'}}},{...ok,week_start:'x'}]){
  fetcher.mockResolvedValueOnce(new Response(JSON.stringify(bad)));await expect(progress.training()).rejects.toMatchObject({code:'unexpected_error'});
 }
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({sessions_per_week:3})));await expect(progress.target()).rejects.toMatchObject({code:'unexpected_error'});
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'invalid_target'}}),{status:422}));await expect(progress.setTarget(0)).rejects.toMatchObject({code:'invalid_target',status:422});
});
