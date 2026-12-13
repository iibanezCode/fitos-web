import {afterEach,expect,test,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {WeekSummary} from '../app/progress/WeekSummary';
import {progress,ProgressError} from '../app/progress/api';
import {history} from '../app/history/api';
import {BarChart,LineChart} from '../app/ui';
import {ChartAxis} from '../app/ui/Charts';
import {roundTicks} from '../app/ui/chart';
import {formatSpan,progressionChange,volumeChange} from '../app/progress/training-format';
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
import {leadingLength,readCss,readSource} from './style-helper';
import Page from '../app/app/progreso/page';
import {sessions} from '../app/sessions/api';
import {SessionLogger} from '../app/sessions/SessionLogger';
import {createHash} from 'node:crypto';
import {WeekProgress} from '../app/progress/WeekProgress';
import type {CardioProgress as CardioData} from '../app/progress/types';
const mondays=Array.from({length:12},(_,i)=>new Date(Date.UTC(2026,8,21+7*i)).toISOString().slice(0,10));
const emptyCardio:CardioData={weeks:mondays.map(week_start=>({week_start,sessions:0,duration_s:null,distance_km:null})),sessions:0,duration_s:null,distance_km:null};
const cardioWeeks=(over:Record<number,Partial<CardioData['weeks'][number]>>):CardioData['weeks']=>emptyCardio.weeks.map((w,i)=>({...w,...(over[i]??{})}));
const entrenoWeek={week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:5200};
const recordsData={exercises:[{exercise_id:'sq',name:'Sentadilla',weight_kg:100,reps:8,date:'2026-12-01'},{exercise_id:'pr',name:'Press banca',weight_kg:80,reps:5,date:'2026-11-24'}],best_session:{session_id:'s1',routine_name:'Pierna',volume_kg:10500,date:'2026-12-02'},longest_streak_weeks:4};
const pointsOf=(name:string,list:[string,number,number,number][])=>({exercise_id:name==='Sentadilla'?'sq':'pr',name,points:list.map(([date,top_weight_kg,top_reps,volume_kg],i)=>({session_id:'p'+i,date,top_weight_kg,top_reps,volume_kg}))});
const weeksOf=(volumes:number[])=>volumes.map((volume_kg,i)=>({week_start:`2026-${i<4?'09':i<8?'10':'11'}-${String(7+(i%4)*7).padStart(2,'0')}`,sessions:volume_kg>0?2:0,volume_kg}));
function stubEntreno(opts:{exercises?:{exercise_id:string;name:string}[];detail?:(id:string)=>unknown;volume?:{week_start:string;sessions:number;volume_kg:number}[];cardio?:CardioData}={}){
 vi.spyOn(progress,'week').mockResolvedValue(entrenoWeek);vi.spyOn(progress,'target').mockResolvedValue({sessions_per_week:3,next:null});vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});
 vi.spyOn(progress,'records').mockResolvedValue(recordsData);
 vi.spyOn(progress,'exercises').mockResolvedValue(opts.exercises??[{exercise_id:'pr',name:'Press banca'},{exercise_id:'sq',name:'Sentadilla'}]);
 const detail=vi.spyOn(progress,'exercise').mockImplementation(async id=>(opts.detail??((x:string)=>x==='sq'?pointsOf('Sentadilla',[['2026-11-10',90,10,2700],['2026-11-24',95,8,3000],['2026-12-01',100,8,3200]]):pointsOf('Press banca',[['2026-11-12',70,8,1680],['2026-12-03',75,6,1800]])))(id) as never);
 vi.spyOn(progress,'volume').mockResolvedValue(opts.volume??weeksOf([0,3000,4000,0,5200,6000,0,7000,8000,9000,10500,9500]));
 vi.spyOn(progress,'cardio').mockResolvedValue(opts.cardio??emptyCardio);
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
 expect(await within(single).findByText(/Aún no hay datos suficientes para dibujar la gráfica/)).toBeTruthy();expect(single.querySelector('svg[role="img"]')).toBeNull();
});
test('a_chart_without_enough_data_explains_itself',async()=>{
 stubEntreno({detail:()=>pointsOf('Press banca',[['2026-12-03',75,6,1800]]),volume:weeksOf([0,0,0,0,0,0,0,0,0,0,0,4000])});
 render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 const progression=await screen.findByRole('region',{name:'Progresión por ejercicio'});
 expect(await within(progression).findByText(/Aún no hay datos suficientes para dibujar la gráfica/)).toBeTruthy();expect(progression.querySelector('svg[role="img"]')).toBeNull();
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
test('entreno_in_progreso_works_at_three_widths',async()=>{
 for(const [name,chart,labels] of [['line',<LineChart points={[{date:'2026-11-01',value:15294.5},{date:'2026-12-01',value:15300}]} label="Progresión" describedBy="x" format={v=>v.toLocaleString('es-ES',{maximumFractionDigits:1})} connect/>,/\d{2}\.\d{3}/],['bar',<BarChart points={[{date:'2026-11-02',value:30589},{date:'2026-11-09',value:100}]} label="Volumen" describedBy="x" format={v=>v.toLocaleString('es-ES',{maximumFractionDigits:0})}/>,/\d{2}\.\d{3}/]] as const){
  const {container}=render(chart);const axis=container.querySelector('.ui-chart-axis')!;
  const shown=[...axis.querySelectorAll('span')].map(s=>s.textContent);expect(shown).toHaveLength(3);expect(shown.some(s=>labels.test(s!)),name).toBe(true);
  expect([...axis.querySelectorAll('i.ui-chart-axis-size b')].map(b=>b.textContent),name).toEqual(shown);expect(container.querySelector('svg text'),name).toBeNull();cleanup();
 }
 // DSN-017: the three ticks are round numbers that cover the values (30.589 under 40.000).
 const [t0,t1,t2]=roundTicks(0,30589,{fromZero:true});expect([t0,t1,t2]).toEqual([0,20000,40000]);
 const {container:bars}=render(<BarChart points={[{date:'2026-11-02',value:30589},{date:'2026-11-09',value:100}]} label="Volumen" describedBy="x" format={v=>v.toLocaleString('es-ES',{maximumFractionDigits:0})}/>);
 expect([...bars.querySelectorAll('.ui-chart-axis > span')].map(s=>s.textContent)).toEqual(['40.000','20.000','0']);cleanup();
 const frame=readCss('app/ui/ui.css');expect(frame.rules('.ui-chart')).toContainEqual(expect.objectContaining({'grid-template-columns':'max-content minmax(0, 1fr)'}));expect(frame.rules('.ui-chart-axis-size')).toContainEqual(expect.objectContaining({height:'0',visibility:'hidden'}));
 const css=readCss('app/progress/training.css','app/progress/body.css','app/progress/progress.css');
 expect(css.lengths(['width','min-width']).filter(length=>length.unit==='px'&&length.number>=400)).toEqual([]);
 expect(frame.rules('.ui-chart-svg')).toContainEqual(expect.objectContaining({width:'100%',height:'auto'}));
 expect(css.atRules).toContain('@media (max-width: 767px)');expect(frame.rules('.ui-data-table thead',{match:'exact'})).toContainEqual({display:'none'});
 // The records are the rows of one carved list (one per line at every width); long names wrap.
 stubEntreno();render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 const records=await screen.findByRole('region',{name:'Récords'});await within(records).findByText('Sentadilla');
 expect(records.classList.contains('ui-card--carved')).toBe(true);
 expect([...records.querySelectorAll('ul.training-records > li')].map(li=>li.className)).toEqual(Array(4).fill('ui-list-row ui-list-row--plain'));
 expect(css.rules('.training-records',{match:'exact'})).toContainEqual(expect.objectContaining({display:'grid','list-style':'none'}));expect(css.rules('.training-records',{match:'exact'}).every(rule=>!rule['grid-template-columns'])).toBe(true);
 expect(frame.rules('.ui-list-row-title, .ui-list-row-detail',{match:'exact'})).toContainEqual({'overflow-wrap':'anywhere'});
 // The exercise select and every action are shared controls of at least 44 px.
 const select=within(screen.getByRole('region',{name:'Progresión por ejercicio'})).getByLabelText('Ejercicio');expect(select.tagName).toBe('SELECT');expect(select.classList.contains('ui-control')).toBe(true);
 expect(frame.rules('.ui-control',{media:null,match:'exact'})).toContainEqual(expect.objectContaining({'min-height':'var(--control-height)',width:'100%'}));
 expect(frame.rules('.ui-button',{media:null,match:'exact'})).toContainEqual(expect.objectContaining({'min-height':'var(--control-height)'}));
 expect(readCss('app/design/scale.css').rules(':root')).toContainEqual(expect.objectContaining({'--control-height':'44px'}));cleanup();
 expect(css.colors('hex')).toEqual([]);
 const line=readSource('app/ui/Charts.tsx');expect(line.identifiers).toContain('ChartAxis');expect(line.elements.filter(element=>element.tag.startsWith('text'))).toEqual([]);expect(line.imports).toContain('./ui.css');
 const chart=readSource('app/ui/Charts.tsx');expect(chart.identifiers).toContain('ChartAxis');expect(chart.attributes('viewBox').length).toBeGreaterThan(0);
 expect(chart.attributes('width').map(attribute=>attribute.value===null?null:leadingLength(attribute.value)).filter(length=>length!==null&&length.unit==='px'&&length.number>=100)).toEqual([]);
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

test('progreso_does_not_switch_the_volume_for_a_mostly_cardio_range',async()=>{
 const cardio:CardioData={weeks:cardioWeeks({4:{sessions:2,duration_s:3600,distance_km:8},5:{sessions:3,duration_s:5400,distance_km:null},6:{sessions:2,duration_s:3000,distance_km:10},7:{sessions:3,duration_s:4000,distance_km:12}}),sessions:10,duration_s:16000,distance_km:30};
 const volume=weeksOf([0,0,0,0,0,0,0,0,0,2000,3000,0]).map(w=>({...w,sessions:w.volume_kg>0?1:0}));
 stubEntreno({volume,cardio});
 render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 const vol=await screen.findByRole('region',{name:'Volumen semanal'});
 const bars=await within(vol).findByRole('img',{name:/volumen semanal/i});expect(bars.getAttribute('aria-label')).toBe('Gráfica del volumen semanal en kg');
 const text=vol.textContent!;expect(text).not.toMatch(/cardio|duración|distancia|km\b/i);expect(text).toMatch(/Volumen/);
 const progression=await screen.findByRole('region',{name:'Progresión por ejercicio'});const select=await within(progression).findByLabelText('Ejercicio') as HTMLSelectElement;
 expect([...select.options].map(o=>o.textContent)).toEqual(['Press banca','Sentadilla']);expect(progression.textContent).not.toMatch(/cardio|Correr/i);
 const block=await screen.findByRole('region',{name:'Cardio'});expect(await within(block).findByText(/Últimas 12 semanas: 10 sesiones/)).toBeTruthy();
 expect(screen.getByRole('region',{name:'Récords'}).textContent).not.toMatch(/cardio/i);
});
test('the_week_summary_counts_cardio_sessions',async()=>{
 vi.spyOn(progress,'training').mockResolvedValue(training({sessions:2,volume_kg:1000,active_days:2}));
 const summary=render(<WeekSummary/>);const region=await screen.findByRole('region',{name:'Resumen semanal'});
 expect(within(region).getByText('Sesiones').nextElementSibling?.textContent).toBe('2');expect(within(region).getByText('Días activos').nextElementSibling?.textContent).toBe('2');expect(within(region).getByText('Volumen').nextElementSibling?.textContent).toBe('1000 kg');expect(within(region).getByText(/Objetivo: 3 sesiones por semana/)).toBeTruthy();
 summary.unmount();vi.spyOn(progress,'week').mockResolvedValue({week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:1000});vi.spyOn(progress,'target').mockResolvedValue({sessions_per_week:3,next:null});
 render(<WeekProgress/>);const week=await screen.findByRole('region',{name:'Entreno'});
 expect(await within(week).findByText('1000 kg')).toBeTruthy();expect(within(week).getByText('Sesiones').nextElementSibling?.textContent).toBe('2');expect(within(week).getByText(/Objetivo: 3 sesiones por semana/)).toBeTruthy();
});
test('the_cardio_figures_cover_twelve_weeks',async()=>{
 const body:CardioData={weeks:cardioWeeks({10:{sessions:2,duration_s:3600,distance_km:8},11:{sessions:1,duration_s:2700,distance_km:null}}),sessions:3,duration_s:6300,distance_km:8};
 const fetcher=vi.fn().mockResolvedValue(json(body));vi.stubGlobal('fetch',fetcher);
 const data=await progress.cardio();
 expect(fetcher.mock.calls[0][0]).toBe('/api/progress/cardio');expect(fetcher.mock.calls[0][1]).toMatchObject({credentials:'same-origin',cache:'no-store'});
 expect(data.weeks).toHaveLength(12);expect(data.weeks.map(w=>w.week_start)).toEqual([...data.weeks.map(w=>w.week_start)].sort());
 expect(data.weeks[10]).toEqual({week_start:body.weeks[10].week_start,sessions:2,duration_s:3600,distance_km:8});expect(data.weeks[11]).toMatchObject({sessions:1,duration_s:2700,distance_km:null});expect(data.weeks[0]).toMatchObject({sessions:0,duration_s:null,distance_km:null});
 expect([data.sessions,data.duration_s,data.distance_km]).toEqual([3,6300,8]);
 fetcher.mockResolvedValueOnce(json({...body,weeks:[{week_start:'2026-12-07',sessions:'1',duration_s:null,distance_km:null}]}));await expect(progress.cardio()).rejects.toMatchObject({code:'unexpected_error'});
 const lock=readFileSync('contracts.lock','utf8'),sha='496c91eb5472e474aa1903c5a6cd68c1440b7e30a8e4f2dc8d28df2a89e7b394';
 expect(createHash('sha256').update(readFileSync('contracts/progress-api.md')).digest('hex')).toBe(sha);
 expect(lock).toContain('progress-api.md:\n    revision: d6e23f338abd58537958ccd7894082d8f334e851\n    sha256: '+sha);
});
test('the_cardio_block_draws_bars_with_a_summary_and_a_table',async()=>{
 stubEntreno({cardio:{weeks:cardioWeeks({7:{sessions:1,duration_s:2700,distance_km:null},9:{sessions:2,duration_s:3600,distance_km:8}}),sessions:3,duration_s:6300,distance_km:8}});
 render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 const block=await screen.findByRole('region',{name:'Cardio'});
 const bars=await within(block).findByRole('img',{name:'Duración de cardio por semana, últimas 12 semanas'});expect(bars.querySelectorAll('rect')).toHaveLength(12);
 expect(document.getElementById(bars.getAttribute('aria-describedby')!)!.textContent).toBe('Últimas 12 semanas: 3 sesiones, 1 h 45 min y 8,00 km');
 const table=block.querySelector('table')!;expect([...table.querySelectorAll('th')].map(th=>th.textContent)).toEqual(['Semana','Sesiones','Duración','Distancia']);
 const rows=[...table.querySelectorAll('tbody tr')].map(tr=>[...tr.querySelectorAll('td')].map(td=>td.textContent));expect(rows).toHaveLength(2);
 expect(rows[0].slice(1)).toEqual(['2','1 h','8,00 km']);expect(rows[1].slice(1)).toEqual(['1','45 min','Sin registro']);
 expect(within(block).getByText('Cardio por semana')).toBeTruthy();expect(block.textContent).not.toMatch(/récord(?!s)|progresión/i);
});
test('the_cardio_block_explains_itself_without_cardio',async()=>{
 stubEntreno();render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 const block=await screen.findByRole('region',{name:'Cardio'});expect(await within(block).findByText('Aún no has registrado cardio')).toBeTruthy();
 expect(within(block).getByRole('link',{name:'Registrar cardio'}).getAttribute('href')).toBe('/app/entreno/cardio');
 expect(block.querySelector('svg')).toBeNull();expect(block.querySelector('table')).toBeNull();expect(block.textContent).not.toMatch(/\b0\b/);
});
test('the_cardio_block_works_at_three_widths',async()=>{
 stubEntreno({cardio:{weeks:cardioWeeks({11:{sessions:2,duration_s:6000,distance_km:null}}),sessions:2,duration_s:6000,distance_km:null}});
 render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));const block=await screen.findByRole('region',{name:'Cardio'});
 expect(await within(block).findByRole('img')).toBeTruthy();
 const axis=block.querySelector('.ui-chart-axis')!;expect([...axis.querySelectorAll('span')].map(s=>s.textContent)).toEqual(['1 h 40 min','50 min','0']);expect(axis.querySelector('svg')).toBeNull();const sizer=axis.querySelector('i.ui-chart-axis-size')!;expect([...sizer.querySelectorAll('b')].map(b=>b.textContent)).toEqual(['1 h 40 min','50 min','0']);expect(block.querySelector('svg text')).toBeNull();expect(block.querySelectorAll('.ui-chart-dates span')).toHaveLength(2);expect(block.querySelector('svg')!.getAttribute('viewBox')).toBeTruthy();expect(block.querySelector('details.ui-data-table')).not.toBeNull();
 const css=readCss('app/progress/training.css','app/progress/body.css'),training=readCss('app/ui/ui.css');
 expect(training.rules('.ui-chart-axis-size')).toContainEqual(expect.objectContaining({display:'block',height:'0',overflow:'hidden',visibility:'hidden'}));expect(training.rules('.ui-chart-axis')).toContainEqual(expect.objectContaining({'font-size':'var(--text-caption)','white-space':'nowrap'}));expect(readCss('app/design/scale.css').rules(':root')).toContainEqual(expect.objectContaining({'--text-caption':'0.75rem'}));expect(training.rules('.ui-chart')).toContainEqual(expect.objectContaining({'grid-template-columns':'max-content minmax(0, 1fr)','grid-template-areas':'"axis plot" ". dates"'}));expect(axis.nextElementSibling!.tagName.toLowerCase()).toBe('svg');
 expect(training.rules('.ui-chart-svg')).toContainEqual(expect.objectContaining({width:'100%',height:'auto'}));expect(training.atRules).toContain('@media (max-width: 767px)');expect(training.rules('.ui-data-table thead',{match:'exact'})).toContainEqual({display:'none'});
 expect(training.rules('.ui-button',{media:null,match:'exact'})).toContainEqual(expect.objectContaining({'min-height':'var(--control-height)'}));expect(css.colors('hex')).toEqual([]);expect(training.colors('hex')).toEqual([]);
 const cardio=readSource('app/progress/CardioProgress.tsx');expect(cardio.attributes('style')).toEqual([]);expect(cardio.colors('hex')).toEqual([]);
});
test('chart_axis_gutter_contract_is_pinned',()=>{
 const css=readCss('app/ui/ui.css');
 const rule=(selector:string)=>css.rules(selector,{match:'exact'})[0]??{};
 expect(rule('.ui-chart')).toMatchObject({'grid-template-columns':'max-content minmax(0, 1fr)'});
 expect(rule('.ui-chart-axis')).toMatchObject({position:'relative','white-space':'nowrap','text-align':'right'});
 expect(rule('.ui-chart-axis span')).toMatchObject({position:'absolute',right:'0'});
 expect(rule('.ui-chart-axis-size')).toMatchObject({display:'block',height:'0',overflow:'hidden',visibility:'hidden'});
 const {container}=render(<ChartAxis marks={[{text:'1 h 40 min',top:'0%'},{text:'0',top:'100%'}]}/>);
 const root=container.querySelector('.ui-chart-axis')!;expect(root.getAttribute('aria-hidden')).toBe('true');
 const shown=[...root.querySelectorAll(':scope > span')].map(s=>s.textContent);expect(shown).toEqual(['1 h 40 min','0']);
 expect([...root.querySelectorAll('i.ui-chart-axis-size b')].map(b=>b.textContent)).toEqual(shown);
});

test('the_progression_change_names_its_span',async()=>{
 // Points are per session: under a week the span is in days (at least one), then in whole weeks rounded to the nearest.
 const span=(days:number)=>formatSpan('2026-11-01',new Date(Date.UTC(2026,10,1+days)).toISOString().slice(0,10));
 expect([0,1,3,7,10,11,21].map(span)).toEqual(['1 día','1 día','3 días','1 semana','1 semana','2 semanas','3 semanas']);
 const point=(date:string,top_weight_kg:number)=>({session_id:date,date,top_weight_kg,top_reps:5,volume_kg:1});
 expect(progressionChange([point('2026-11-10',90)],'kg')).toBeNull();
 expect(progressionChange([point('2026-12-01',100),point('2026-11-10',90)],'kg')).toBe('+10 kg en 3 semanas');
 expect(progressionChange([point('2026-11-10',100),point('2026-11-13',97.5)],'kg')).toBe('−2,5 kg en 3 días');
 expect(progressionChange([point('2026-11-10',90),point('2026-12-01',100)],'lb')).toBe('+22 lb en 3 semanas');
 // The volume change: an integer percent, none after a week without volume.
 const weeks=(...volumes:number[])=>volumes.map((volume_kg,i)=>({week_start:`2026-11-${String(2+7*i).padStart(2,'0')}`,sessions:volume_kg?1:0,volume_kg}));
 expect(volumeChange(weeks(27300,30589))).toBe('+12 %');expect(volumeChange(weeks(1000,950))).toBe('−5 %');expect(volumeChange(weeks(1000,1000))).toBe('0 %');expect(volumeChange(weeks(0,1000))).toBeNull();
 // The progression card shows the pill from two points.
 stubEntreno();render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
 const progression=await screen.findByRole('region',{name:'Progresión por ejercicio'});
 expect(await within(progression).findByText('+5 kg en 3 semanas')).toBeTruthy();
 expect(within(screen.getByRole('region',{name:'Volumen semanal'})).getByText('−10 %')).toBeTruthy();
});
