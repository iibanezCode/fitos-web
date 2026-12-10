import {afterEach,expect,test,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {WeekSummary} from '../app/progress/WeekSummary';
import {progress,ProgressError} from '../app/progress/api';
import {history} from '../app/history/api';
const profile=vi.hoisted(()=>({status:'ready' as 'ready'|'loading'|'error',value:{timezone:'Europe/Madrid',units:'kg' as 'kg'|'lb'}}));
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:profile.status,profile:profile.value}),useUnits:()=>profile.value.units}));
const training=(over:object={})=>({week_start:'2026-12-07',week_end:'2026-12-13',sessions:1,volume_kg:1250,active_days:1,target:{sessions_per_week:3,next:null},streak:{current_weeks:0,best_weeks:0},...over});
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();cleanup();document.cookie='fitos_csrf=;expires=Thu, 01 Jan 1970 00:00:00 GMT';});
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status});
test('a_new_target_applies_from_the_next_monday',async()=>{
 document.cookie='fitos_csrf=tok';
 const fetcher=vi.fn()
  .mockResolvedValueOnce(json({sessions_per_week:3,next:{sessions_per_week:4,effective_from:'2026-12-14'}}))
  .mockResolvedValueOnce(json({sessions_per_week:3,next:{sessions_per_week:5,effective_from:'2026-12-14'}}))
  .mockResolvedValueOnce(json({sessions_per_week:5,next:null}));
 vi.stubGlobal('fetch',fetcher);
 expect(await progress.setTarget(4)).toEqual({sessions_per_week:3,next:{sessions_per_week:4,effective_from:'2026-12-14'}});
 expect(await progress.setTarget(5)).toEqual({sessions_per_week:3,next:{sessions_per_week:5,effective_from:'2026-12-14'}});
 expect(await progress.target()).toEqual({sessions_per_week:5,next:null});
 expect(fetcher.mock.calls.map(call=>[call[0],call[1].method??'GET'])).toEqual([['/api/training/target','PUT'],['/api/training/target','PUT'],['/api/training/target','GET']]);
 expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({sessions_per_week:4});expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({sessions_per_week:5});
 expect(fetcher.mock.calls[0][1].headers['X-CSRF-Token']).toBe('tok');
});
test('the_week_summary_lets_the_member_edit_the_target',async()=>{
 const get=vi.spyOn(progress,'training').mockResolvedValue(training());
 const put=vi.spyOn(progress,'setTarget').mockResolvedValue({sessions_per_week:3,next:{sessions_per_week:4,effective_from:'2026-12-14'}});
 render(<WeekSummary/>);
 const summary=await screen.findByRole('region',{name:'Resumen semanal'});
 expect(within(summary).getByText('Sesiones').nextElementSibling?.textContent).toBe('1');expect(within(summary).getByText('Volumen').nextElementSibling?.textContent).toBe('1250 kg');expect(within(summary).getByText('Días activos').nextElementSibling?.textContent).toBe('1');
 expect(screen.getByText('Objetivo: 3 sesiones por semana')).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Editar objetivo'}));
 const sheet=await screen.findByRole('dialog',{name:'Editar objetivo'});expect(sheet.textContent).toContain('El cambio se aplica desde el próximo lunes');
 fireEvent.change(within(sheet).getByLabelText('Sesiones por semana'),{target:{value:'4'}});fireEvent.click(within(sheet).getByRole('button',{name:'Guardar'}));
 await waitFor(()=>expect(put).toHaveBeenCalledWith(4));await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(screen.getByText(/Objetivo: 3 sesiones por semana/).textContent).toMatch(/Desde el lunes, 14 de diciembre: 4 sesiones por semana/);expect(get).toHaveBeenCalledTimes(1);
});
test('the_week_summary_is_hidden_before_the_first_session',async()=>{
 vi.spyOn(progress,'training').mockResolvedValue(training({sessions:0,volume_kg:0,active_days:0}));vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});
 render(<WeekSummary/>);expect(await screen.findByText('Aún no hay sesiones esta semana')).toBeTruthy();expect(screen.queryByRole('button',{name:'Editar objetivo'})).toBeNull();
});
test('the_target_sheet_validates_and_keeps_the_value_on_failure',async()=>{
 vi.spyOn(progress,'training').mockResolvedValue(training());
 const put=vi.spyOn(progress,'setTarget').mockRejectedValueOnce(new ProgressError('invalid_target',422)).mockResolvedValueOnce({sessions_per_week:3,next:{sessions_per_week:6,effective_from:'2026-12-14'}});
 render(<WeekSummary/>);fireEvent.click(await screen.findByRole('button',{name:'Editar objetivo'}));
 const sheet=await screen.findByRole('dialog');const input=within(sheet).getByLabelText('Sesiones por semana') as HTMLInputElement,save=within(sheet).getByRole('button',{name:'Guardar'}) as HTMLButtonElement;
 for(const bad of ['0','15','2.5','']){fireEvent.change(input,{target:{value:bad}});expect(save.disabled).toBe(true);}
 fireEvent.change(input,{target:{value:'6'}});fireEvent.click(save);
 expect((await within(sheet).findAllByRole('alert')).some(node=>/1 a 14/.test(node.textContent||''))).toBe(true);expect(input.value).toBe('6');expect(screen.queryByRole('dialog')).toBeTruthy();
 fireEvent.click(within(sheet).getByRole('button',{name:'Reintentar'}));await waitFor(()=>expect(put).toHaveBeenCalledTimes(2));await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
});
test('the_week_summary_offers_retry_on_a_load_error',async()=>{
 const get=vi.spyOn(progress,'training').mockRejectedValueOnce(new ProgressError('network_error')).mockResolvedValueOnce(training());
 render(<WeekSummary/>);fireEvent.click(await screen.findByRole('button',{name:'Actualizar resumen'}));expect(await screen.findByText('Editar objetivo')).toBeTruthy();expect(get).toHaveBeenCalledTimes(2);
});

// Entreno segment of Progreso, records at finish and chart states (propose 08ab, T03)
import {readFileSync} from 'node:fs';
import Page from '../app/app/progreso/page';
import {sessions} from '../app/sessions/api';
import {SessionLogger} from '../app/sessions/SessionLogger';
const entrenoWeek={week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:5200};
const recordsData={exercises:[{exercise_id:'sq',name:'Sentadilla',weight_kg:100,reps:8,date:'2026-12-01'},{exercise_id:'pr',name:'Press banca',weight_kg:80,reps:5,date:'2026-11-24'}],best_session:{session_id:'s1',routine_name:'Pierna',volume_kg:10500,date:'2026-12-02'},longest_streak_weeks:4};
const pointsOf=(name:string,list:[string,number,number,number][])=>({exercise_id:name==='Sentadilla'?'sq':'pr',name,points:list.map(([date,top_weight_kg,top_reps,volume_kg],i)=>({session_id:'p'+i,date,top_weight_kg,top_reps,volume_kg}))});
const weeksOf=(volumes:number[])=>volumes.map((volume_kg,i)=>({week_start:`2026-${i<4?'09':i<8?'10':'11'}-${String(7+(i%4)*7).padStart(2,'0')}`,sessions:volume_kg>0?2:0,volume_kg}));
function stubEntreno(opts:{exercises?:{exercise_id:string;name:string}[];detail?:(id:string)=>unknown;volume?:{week_start:string;sessions:number;volume_kg:number}[]}={}){
 vi.spyOn(progress,'week').mockResolvedValue(entrenoWeek);vi.spyOn(progress,'target').mockResolvedValue({sessions_per_week:3,next:null});vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});
 vi.spyOn(progress,'records').mockResolvedValue(recordsData);
 vi.spyOn(progress,'exercises').mockResolvedValue(opts.exercises??[{exercise_id:'pr',name:'Press banca'},{exercise_id:'sq',name:'Sentadilla'}]);
 const detail=vi.spyOn(progress,'exercise').mockImplementation(async id=>(opts.detail??((x:string)=>x==='sq'?pointsOf('Sentadilla',[['2026-11-10',90,10,2700],['2026-11-24',95,8,3000],['2026-12-01',100,8,3200]]):pointsOf('Press banca',[['2026-11-12',70,8,1680],['2026-12-03',75,6,1800]])))(id) as never);
 vi.spyOn(progress,'volume').mockResolvedValue(opts.volume??weeksOf([0,3000,4000,0,5200,6000,0,7000,8000,9000,10500,9500]));
 return detail;
}
test('the_entreno_segment_shows_records_progression_and_volume',async()=>{
 const detail=stubEntreno();
 render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 const week=await screen.findByRole('region',{name:'Entreno'});
 expect(await within(week).findByText('5200 kg')).toBeTruthy();expect(within(week).getByText(/Objetivo: 3 sesiones por semana/)).toBeTruthy();expect(within(week).queryByRole('button')).toBeNull();
 const records=await screen.findByRole('region',{name:'Récords'});
 expect(within(records).getByText('Sentadilla')).toBeTruthy();expect(records.textContent).toContain('100 kg × 8 repeticiones');expect(records.textContent).toContain('80 kg × 5 repeticiones');
 expect(records.textContent).toContain('Mejor sesión');expect(records.textContent).toContain('10.500 kg');expect(records.textContent).toContain('Pierna');expect(records.textContent).toContain('Racha más larga4 semanas');
 const progression=await screen.findByRole('region',{name:'Progresión por ejercicio'});
 const select=await within(progression).findByLabelText('Ejercicio') as HTMLSelectElement;
 expect(select.value).toBe('pr');expect([...select.options].map(o=>o.textContent)).toEqual(['Press banca','Sentadilla']);
 await waitFor(()=>expect(within(progression).getByRole('img',{name:/Press banca/})).toBeTruthy());
 fireEvent.change(select,{target:{value:'sq'}});expect(detail).toHaveBeenLastCalledWith('sq');
 const chart=await within(progression).findByRole('img',{name:/Sentadilla/});
 const summary=document.getElementById(chart.getAttribute('aria-describedby')!)!;expect(summary.textContent).toContain('3 sesiones');expect(summary.textContent).toContain('Mejor serie: 100 kg × 8 repeticiones');
 expect(progression.querySelectorAll('tbody tr')).toHaveLength(3);expect(within(progression).getByText('Datos de la progresión de Sentadilla')).toBeTruthy();
 const volume=await screen.findByRole('region',{name:'Volumen semanal'});
 const bars=await within(volume).findByRole('img',{name:/volumen semanal/i});expect(bars.querySelectorAll('rect')).toHaveLength(12);
 expect(document.getElementById(bars.getAttribute('aria-describedby')!)!.textContent).toMatch(/9 de 12 semanas con sesiones/);
 expect(volume.querySelectorAll('tbody tr')).toHaveLength(12);expect(within(volume).getByText('Datos del volumen semanal')).toBeTruthy();
});
test('the_progression_is_drawn_as_a_line',async()=>{
 stubEntreno({detail:()=>pointsOf('Sentadilla',[['2026-12-01',100,8,3200],['2026-11-10',90,10,2700],['2026-11-24',95,8,3000]])});
 render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 const progression=await screen.findByRole('region',{name:'Progresión por ejercicio'});
 const chart=await within(progression).findByRole('img',{name:/Sentadilla/});
 const lines=chart.querySelectorAll('polyline');expect(lines).toHaveLength(1);
 const coords=lines[0].getAttribute('points')!.split(' ').map(pair=>pair.split(',').map(Number));
 expect(coords).toHaveLength(3);expect(coords[0][0]).toBeLessThan(coords[1][0]);expect(coords[1][0]).toBeLessThan(coords[2][0]);
 expect(coords[0][1]).toBeGreaterThan(coords[1][1]);expect(coords[1][1]).toBeGreaterThan(coords[2][1]);
 expect(chart.querySelectorAll('circle')).toHaveLength(3);
 cleanup();vi.restoreAllMocks();
 stubEntreno({detail:()=>pointsOf('Sentadilla',[['2026-12-03',75,6,1800]])});
 render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 const single=await screen.findByRole('region',{name:'Progresión por ejercicio'});
 expect(await within(single).findByText(/Aún no hay datos suficientes para dibujar la gráfica/)).toBeTruthy();expect(single.querySelector('svg')).toBeNull();
});
test('a_chart_without_enough_data_explains_itself',async()=>{
 stubEntreno({detail:()=>pointsOf('Press banca',[['2026-12-03',75,6,1800]]),volume:weeksOf([0,0,0,0,0,0,0,0,0,0,0,4000])});
 render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 const progression=await screen.findByRole('region',{name:'Progresión por ejercicio'});
 expect(await within(progression).findByText(/Aún no hay datos suficientes para dibujar la gráfica/)).toBeTruthy();expect(progression.querySelector('svg')).toBeNull();
 expect(progression.textContent).toContain('1 sesión del 3 dic 2026');expect(progression.querySelectorAll('tbody tr')).toHaveLength(1);
 const volume=await screen.findByRole('region',{name:'Volumen semanal'});
 expect(await within(volume).findByText(/Se necesitan sesiones en al menos 2 semanas/)).toBeTruthy();expect(volume.querySelector('svg')).toBeNull();expect(volume.querySelectorAll('tbody tr')).toHaveLength(12);
 cleanup();vi.restoreAllMocks();
 stubEntreno({exercises:[],volume:[]});render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 expect(await screen.findByText(/Aún no hay ejercicios con series completadas/)).toBeTruthy();expect(await screen.findByText('Sin sesiones en las últimas 12 semanas.')).toBeTruthy();
});
test('the_entreno_blocks_fail_and_retry_on_their_own',async()=>{
 stubEntreno();vi.spyOn(progress,'records').mockRejectedValueOnce(new ProgressError('network_error')).mockResolvedValueOnce(recordsData);
 render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 const records=await screen.findByRole('region',{name:'Récords'});expect(await within(records).findByRole('alert')).toBeTruthy();
 expect(await screen.findByRole('region',{name:'Volumen semanal'})).toBeTruthy();expect(await screen.findByRole('img',{name:/volumen semanal/i})).toBeTruthy();
 fireEvent.click(within(records).getByRole('button',{name:'Reintentar'}));expect(await within(records).findByText('Sentadilla')).toBeTruthy();
});
test('entreno_in_progreso_works_at_three_widths',()=>{
 const css=['app/progress/training.css','app/progress/body.css','app/progress/progress.css'].map(file=>readFileSync(file,'utf8')).join('\n');
 expect(css).not.toMatch(/(?<![-\w])(?:min-)?width:\s*(?:[4-9]\d{2}|\d{4,})px/);
 expect(css).toMatch(/\.body-chart\{[^}]*width:100%[^}]*height:auto/);
 expect(css).toMatch(/@media\s*\(max-width:\s*767px\)/);expect(css).toMatch(/\.body-data thead\{display:none\}/);
 expect(css).toMatch(/\.training-records\{[^}]*repeat\(auto-fit,minmax\(14rem,1fr\)\)/);expect(css).toMatch(/\.training-records\{grid-template-columns:1fr\}/);
 expect(css).toMatch(/\.training-select select\{[^}]*min-height:44px[^}]*max-width:100%/);expect(css).toMatch(/\.training-card :is\(button,a\)\{[^}]*min-height:44px/);
 expect(css).toMatch(/\.training-records li\{[^}]*overflow-wrap:anywhere/);
 expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
 const chart=readFileSync('app/progress/BarChart.tsx','utf8');expect(chart).toContain('viewBox');expect(chart).not.toMatch(/\swidth=\{?["']?\d{3,}px/);
});
test('finishing_reports_the_records_it_beats',async()=>{
 const draft={version:2,started_at:'2026-12-01T10:00:00Z',routine_name:'Fuerza',exercises:[{exercise_id:'sq',name:'Sentadilla',sets:[{weight_kg:102.5,reps:5,completed:true}]},{exercise_id:'nu',name:'Remo nuevo',sets:[{weight_kg:40,reps:8,completed:true}]}]};
 vi.spyOn(sessions,'draft').mockResolvedValue(draft);vi.spyOn(sessions,'lastTime').mockResolvedValue(null);
 const finish=vi.spyOn(sessions,'finish').mockResolvedValue({session:{id:'s'},summary:{duration_s:60,sets:2,volume_kg:831.5,new_records:[{exercise_id:'sq',name:'Sentadilla',weight_kg:102.5,reps:5}]}});
 render(<SessionLogger/>);fireEvent.click(await screen.findByRole('button',{name:'Terminar sesión'}));
 const records=await screen.findByRole('region',{name:'Récords batidos'});
 expect(records.textContent).toContain('Sentadilla: 102,5 kg × 5 repeticiones');expect(records.textContent).not.toContain('Remo nuevo');expect(within(records).getAllByRole('listitem')).toHaveLength(1);expect(finish).toHaveBeenCalledWith(2);
 cleanup();
 finish.mockResolvedValue({session:{id:'s'},summary:{duration_s:60,sets:2,volume_kg:831.5,new_records:[]}});
 render(<SessionLogger/>);fireEvent.click(await screen.findByRole('button',{name:'Terminar sesión'}));
 await screen.findByText('Sesión guardada');expect(screen.queryByRole('region',{name:'Récords batidos'})).toBeNull();expect(screen.queryByText('Récords batidos')).toBeNull();
});
