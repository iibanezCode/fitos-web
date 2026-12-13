import {afterEach,expect,test,vi} from 'vitest';
import {progress,ProgressError} from '../app/progress/api';
import {formatRange,formatTime,formatToday} from '../app/progress/format';
import {hasHistory} from '../app/progress/history';
import {history} from '../app/history/api';
import {bodyApi,BodyError} from '../app/progress/body-api';
import {formatGoalWeight} from '../app/progress/body-format';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
test('the_client_calls_the_progress_routes',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:125}))).mockResolvedValueOnce(new Response(JSON.stringify([{id:'a',started_at:'2026-12-08T10:00:00Z',routine_name:'Fuerza',kind:'strength',duration_s:90,distance_km:null}])));vi.stubGlobal('fetch',fetcher);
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
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify([{id:'a',started_at:'x',routine_name:null,duration_s:1,distance_km:null}])));await expect(progress.today()).rejects.toMatchObject({code:'unexpected_error'});
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify([{id:'a',started_at:'x',routine_name:null,kind:'swim',duration_s:1,distance_km:null}])));await expect(progress.today()).rejects.toMatchObject({code:'unexpected_error'});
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

test('the_client_calls_the_measurement_routes',async()=>{
 const item={id:'a',date:'2026-12-09',weight_kg:78.4,waist_cm:84,note:'en ayunas'};
 const summary={from:'2026-09-12',to:'2026-12-10',count:1,latest:{date:'2026-12-09',weight_kg:78.4,waist_cm:84},change_kg:null,trend:null,trend_window_days:null,waist_chart:false,delta_14d_kg:null};
 const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({items:[item]}))).mockResolvedValueOnce(new Response(JSON.stringify(summary))).mockResolvedValueOnce(new Response(JSON.stringify(item),{status:201})).mockResolvedValueOnce(new Response(JSON.stringify(item))).mockResolvedValueOnce(new Response(null,{status:204}));
 expect(await bodyApi.list()).toEqual([item]);expect((await bodyApi.summary()).count).toBe(1);
 const input={date:'2026-12-09',weight_kg:78.4,waist_cm:84,note:'en ayunas'};
 await bodyApi.create(input);await bodyApi.update('a',input);await bodyApi.remove('a');
 expect(fetcher.mock.calls.map(c=>[c[1].method||'GET',c[0]])).toEqual([['GET','/api/measurements'],['GET','/api/progress/body'],['POST','/api/measurements'],['PUT','/api/measurements/a'],['DELETE','/api/measurements/a']]);
 expect(fetcher.mock.calls[2][1]).toMatchObject({credentials:'same-origin',body:JSON.stringify(input),headers:{'Content-Type':'application/json','X-CSRF-Token':''}});
 expect(fetcher.mock.calls[0][1].headers).toBeUndefined();
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'measurement_exists',id:'b'}}),{status:409}));
 await expect(bodyApi.create(input)).rejects.toMatchObject({code:'measurement_exists',status:409,existingId:'b'});
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'invalid_measurement',fields:[{field:'weight_kg',code:'range'},{field:'date',code:'future_date'}]}}),{status:422}));
 await expect(bodyApi.update('a',input)).rejects.toMatchObject({code:'invalid_measurement',status:422,fields:[{field:'weight_kg',code:'range'},{field:'date',code:'future_date'}]});
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'not_found'}}),{status:404}));await expect(bodyApi.remove('x')).rejects.toMatchObject({status:404});
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({items:[{id:'a'}]})));await expect(bodyApi.list()).rejects.toBeInstanceOf(BodyError);
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({...summary,trend_window_days:10})));await expect(bodyApi.summary()).rejects.toMatchObject({code:'unexpected_error'});
 fetcher.mockRejectedValueOnce(new Error('offline'));await expect(bodyApi.summary()).rejects.toMatchObject({code:'network_error'});
 const lock=readFileSync('contracts.lock','utf8');
 expect(lock).toContain('revision: d6e23f338abd58537958ccd7894082d8f334e851');
 expect(createHash('sha256').update(readFileSync('contracts/progress-api.md')).digest('hex')).toBe('496c91eb5472e474aa1903c5a6cd68c1440b7e30a8e4f2dc8d28df2a89e7b394');
 expect(lock).toContain('sha256: 496c91eb5472e474aa1903c5a6cd68c1440b7e30a8e4f2dc8d28df2a89e7b394');
});
test('the_training_progress_clients_validate_records_exercises_and_volume',async()=>{
 const records={exercises:[{exercise_id:'e1',name:'Sentadilla',weight_kg:100,reps:8,date:'2026-12-01'}],best_session:{session_id:'s1',routine_name:null,volume_kg:10500,date:'2026-12-02'},longest_streak_weeks:4};
 const points={exercise_id:'e/1',name:'Sentadilla',points:[{session_id:'s1',date:'2026-11-20',top_weight_kg:90,top_reps:10,volume_kg:2700},{session_id:'s2',date:'2026-12-01',top_weight_kg:100,top_reps:8,volume_kg:3200}]};
 const weeks={weeks:[{week_start:'2026-12-07',sessions:0,volume_kg:0},{week_start:'2026-12-14',sessions:2,volume_kg:5200.5}]};
 const fetcher=vi.fn()
  .mockResolvedValueOnce(new Response(JSON.stringify(records))).mockResolvedValueOnce(new Response(JSON.stringify([{exercise_id:'e1',name:'Sentadilla'}])))
  .mockResolvedValueOnce(new Response(JSON.stringify(points))).mockResolvedValueOnce(new Response(JSON.stringify(weeks)));
 vi.stubGlobal('fetch',fetcher);
 expect(await progress.records()).toEqual(records);expect(await progress.exercises()).toEqual([{exercise_id:'e1',name:'Sentadilla'}]);
 expect(await progress.exercise('e/1')).toEqual(points);expect(await progress.volume()).toEqual(weeks.weeks);
 expect(fetcher.mock.calls.map(call=>call[0])).toEqual(['/api/progress/records','/api/progress/exercises','/api/progress/exercises/e%2F1','/api/progress/volume']);
 expect(fetcher.mock.calls[0][1]).toMatchObject({credentials:'same-origin',cache:'no-store'});
 const bad=(body:unknown,status=200)=>fetcher.mockResolvedValueOnce(new Response(JSON.stringify(body),{status}));
 bad({...records,exercises:[{...records.exercises[0],weight_kg:'100'}]});await expect(progress.records()).rejects.toMatchObject({code:'unexpected_error'});
 bad({...records,best_session:{session_id:'s1'}});await expect(progress.records()).rejects.toMatchObject({code:'unexpected_error'});
 bad({exercises:[],best_session:null,longest_streak_weeks:-1});await expect(progress.records()).rejects.toMatchObject({code:'unexpected_error'});
 bad({exercises:[],best_session:null,longest_streak_weeks:0});expect((await progress.records()).best_session).toBeNull();
 bad({items:[]});await expect(progress.exercises()).rejects.toMatchObject({code:'unexpected_error'});
 bad({error:{code:'not_found'}},404);await expect(progress.exercise('x')).rejects.toMatchObject({status:404,code:'not_found'});
 bad({...points,points:[{session_id:'s1',date:'20261120',top_weight_kg:90,top_reps:10,volume_kg:1}]});await expect(progress.exercise('e1')).rejects.toMatchObject({code:'unexpected_error'});
 bad({weeks:[{week_start:'2026-12-07',sessions:1.5,volume_kg:1}]});await expect(progress.volume()).rejects.toMatchObject({code:'unexpected_error'});
 bad([]);await expect(progress.volume()).rejects.toMatchObject({code:'unexpected_error'});
 fetcher.mockRejectedValueOnce(new Error('offline'));await expect(progress.volume()).rejects.toMatchObject({code:'network_error'});
});

test('the_body_summary_reads_the_weight_goal',async()=>{
 const base={from:'2026-09-12',to:'2026-12-10',count:3,latest:{date:'2026-12-09',weight_kg:79.3,waist_cm:null},change_kg:null,trend:null,trend_window_days:null,waist_chart:false,delta_14d_kg:null};
 const goal={weight_kg:77,start_kg:81.9,set_on:'2026-09-14',remaining_kg:2.3,progress:0.5,reached:false};
 const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
 const answer=(body:unknown)=>fetcher.mockResolvedValueOnce(new Response(JSON.stringify(body)));
 // A goal, no goal, and a server that does not send the key yet are read as they come.
 answer({...base,goal});expect((await bodyApi.summary()).goal).toEqual(goal);
 answer({...base,goal:null});expect((await bodyApi.summary()).goal).toBeNull();
 answer(base);expect((await bodyApi.summary()).goal).toBeUndefined();
 // Without any measurement the server leaves remaining and progress empty.
 answer({...base,latest:null,count:0,goal:{...goal,remaining_kg:null,progress:null}});expect((await bodyApi.summary()).goal).toMatchObject({remaining_kg:null,progress:null});
 // A malformed goal is an unexpected answer.
 for(const wrong of [{...goal,reached:'no'},{...goal,progress:'0.5'},{...goal,set_on:'14/09/2026'},{weight_kg:77},'77']){
  answer({...base,goal:wrong});await expect(bodyApi.summary()).rejects.toMatchObject({code:'unexpected_error'});
 }
 // Weights of the goal keep one decimal in the member's unit.
 expect(formatGoalWeight(77,'kg')).toBe('77,0 kg');expect(formatGoalWeight(2.3,'kg')).toBe('2,3 kg');
 expect(formatGoalWeight(77,'lb')).toBe('169,8 lb');expect(formatGoalWeight(2.3,'lb')).toBe('5,1 lb');
});

// The weight goal of nature-overhaul (BDY-R04, progress-api «Weight goal»).
const goalSummary=(goal:unknown)=>({from:'2026-09-12',to:'2026-12-10',count:2,latest:{date:'2026-09-14',weight_kg:81.9,waist_cm:null},change_kg:null,trend:null,trend_window_days:null,waist_chart:false,delta_14d_kg:null,goal});
test('the_goal_is_set_and_read_from_the_body_summary',async()=>{
 document.cookie='fitos_csrf=tok';
 const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
 const answer=(body:unknown,status=200)=>fetcher.mockResolvedValueOnce(new Response(JSON.stringify(body),{status}));
 // The member whose latest measurement is 81.9 kg on 14 September sets 77.0 kg.
 answer({weight_kg:77,start_kg:81.9,set_on:'2026-09-14'});
 expect(await bodyApi.setGoal(77)).toEqual({weight_kg:77,start_kg:81.9,set_on:'2026-09-14'});
 expect(fetcher.mock.calls[0][0]).toBe('/api/body/goal');
 expect(fetcher.mock.calls[0][1]).toMatchObject({method:'PUT',credentials:'same-origin',cache:'no-store',body:JSON.stringify({weight_kg:77}),headers:{'Content-Type':'application/json','X-CSRF-Token':'tok'}});
 // Their summary returns that goal with what the server computes; another member's has none.
 const goal={weight_kg:77,start_kg:81.9,set_on:'2026-09-14',remaining_kg:4.9,progress:0,reached:false};
 answer(goalSummary(goal));expect((await bodyApi.summary()).goal).toEqual(goal);
 answer(goalSummary(null));expect((await bodyApi.summary()).goal).toBeNull();
 expect(fetcher.mock.calls.slice(1).map(call=>[call[1].method,call[0]])).toEqual([['GET','/api/progress/body'],['GET','/api/progress/body']]);
 // Failures keep their code, status and fields; an answer that is not a goal is unexpected.
 answer({error:{code:'no_measurements'}},409);await expect(bodyApi.setGoal(77)).rejects.toMatchObject({code:'no_measurements',status:409});
 answer({error:{code:'invalid_goal',fields:[{field:'weight_kg',code:'decimals'}]}},422);
 await expect(bodyApi.setGoal(77.25)).rejects.toMatchObject({code:'invalid_goal',status:422,fields:[{field:'weight_kg',code:'decimals'}]});
 answer({weight_kg:77,start_kg:'81.9',set_on:'2026-09-14'});await expect(bodyApi.setGoal(77)).rejects.toMatchObject({code:'unexpected_error'});
 answer({weight_kg:77,start_kg:81.9});await expect(bodyApi.setGoal(77)).rejects.toBeInstanceOf(BodyError);
 document.cookie='fitos_csrf=;expires=Thu, 01 Jan 1970 00:00:00 GMT';
});
test('the_goal_is_removed',async()=>{
 document.cookie='fitos_csrf=tok';
 const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
 // A member with a goal and a member without one both get 204, and the summary has no goal.
 for(let member=0;member<2;member++){
  fetcher.mockResolvedValueOnce(new Response(null,{status:204}));
  await expect(bodyApi.removeGoal()).resolves.toBeUndefined();
  fetcher.mockResolvedValueOnce(new Response(JSON.stringify(goalSummary(null))));
  expect((await bodyApi.summary()).goal).toBeNull();
 }
 expect(fetcher.mock.calls.map(call=>[call[1].method,call[0]])).toEqual([['DELETE','/api/body/goal'],['GET','/api/progress/body'],['DELETE','/api/body/goal'],['GET','/api/progress/body']]);
 expect(fetcher.mock.calls[0][1]).toMatchObject({credentials:'same-origin',headers:{'X-CSRF-Token':'tok'}});
 expect(fetcher.mock.calls[0][1].body).toBeUndefined();
 // Without a session the delete fails with its status.
 fetcher.mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'not_authenticated'}}),{status:401}));
 await expect(bodyApi.removeGoal()).rejects.toMatchObject({status:401});
 document.cookie='fitos_csrf=;expires=Thu, 01 Jan 1970 00:00:00 GMT';
});
