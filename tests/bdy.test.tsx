import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {readCss} from './style-helper';
import {validate} from '../app/progress/MeasurementSheet';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {Body} from '../app/progress/Body';
import {formatWeight} from '../app/progress/body-format';
import Page from '../app/app/progreso/page';
import {ProgressSegments} from '../app/progress/ProgressSegments';
import {resolveSegment} from '../app/progress/segment';
import type {BodySummary,Measurement} from '../app/progress/body-types';

const profile=vi.hoisted(()=>({status:'ready' as 'ready'|'loading'|'error',value:{timezone:'Europe/Madrid',units:'kg' as 'kg'|'lb'} as {timezone:string;units:'kg'|'lb'}|null}));
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:profile.status,profile:profile.value}),useUnits:()=>profile.value?.units??null}));
vi.mock('../app/progress/WeekProgress',()=>({WeekProgress:()=><h2>Entreno</h2>}));
vi.mock('../app/progress/Records',()=>({Records:()=><h3>Récords</h3>}));
vi.mock('../app/progress/ExerciseProgression',()=>({ExerciseProgression:()=><h3>Progresión por ejercicio</h3>}));
vi.mock('../app/progress/WeeklyVolume',()=>({WeeklyVolume:()=><h3>Volumen semanal</h3>}));

type Call={method:string;path:string;body:unknown};
let db:Measurement[]=[],summary:(items:Measurement[])=>BodySummary,calls:Call[],post:(body:Record<string,unknown>)=>Response|null,put:(id:string,body:Record<string,unknown>)=>Response|null,missing:Set<string>;
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status});
const basic=(items:Measurement[]):BodySummary=>{const sorted=[...items].sort((a,b)=>a.date<b.date?1:-1);return {from:'2026-09-12',to:'2026-12-10',count:items.length,latest:sorted[0]?{date:sorted[0].date,weight_kg:sorted[0].weight_kg,waist_cm:sorted[0].waist_cm}:null,change_kg:null,trend:null,trend_window_days:null,waist_chart:items.filter(i=>i.waist_cm!==null).length>=3,delta_14d_kg:null};};
const m=(id:string,date:string,weight_kg:number,waist_cm:number|null=null,note:string|null=null):Measurement=>({id,date,weight_kg,waist_cm,note});
beforeEach(()=>{
 db=[];summary=basic;calls=[];post=()=>null;put=()=>null;missing=new Set();
 vi.stubGlobal('fetch',vi.fn(async(url:string,init?:RequestInit)=>{
  const method=init?.method||'GET',body=init?.body?JSON.parse(String(init.body)):undefined;calls.push({method,path:url,body});
  if(url==='/api/measurements'&&method==='GET')return json({items:[...db].sort((a,b)=>a.date<b.date?1:-1)});
  if(url==='/api/progress/body')return json(summary(db));
  if(url==='/api/measurements'&&method==='POST'){const forced=post(body);if(forced)return forced;const item={id:'n'+db.length,date:body.date,weight_kg:body.weight_kg,waist_cm:body.waist_cm??null,note:body.note??null} as Measurement;db.push(item);return json(item,201);}
  const id=url.split('/').pop()!;
  if(method==='PUT'){const forced=put(id,body);if(forced)return forced;const at=db.findIndex(i=>i.id===id);if(at<0)return json({error:{code:'not_found'}},404);db[at]={...db[at],...body} as Measurement;return json(db[at]);}
  if(method==='DELETE'){const at=db.findIndex(i=>i.id===id);if(at<0||missing.has(id))return json({error:{code:'not_found'}},404);db.splice(at,1);return new Response(null,{status:204});}
  return json({},500);
 }));
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.useRealTimers();profile.status='ready';profile.value={timezone:'Europe/Madrid',units:'kg'};});
const type=(label:RegExp|string,value:string)=>fireEvent.change(within(screen.getByRole('dialog')).getByLabelText(label),{target:{value}});
const writes=()=>calls.filter(c=>c.method!=='GET');

test('a_measurement_is_saved',async()=>{
 render(<Body/>);
 fireEvent.click(await screen.findByRole('button',{name:'Añadir peso'}));
 type(/^Peso/,'78,4');type(/^Cintura/,'84,0');type('Fecha','2026-12-09');type(/^Nota/,'en ayunas');
 post=()=>json({error:{code:'measurement_exists',id:'x'}},409);
 fireEvent.click(screen.getByRole('button',{name:'Guardar'}));
 expect(await screen.findByText('Ya hay un registro en esa fecha')).toBeTruthy();
 expect(db).toHaveLength(0);
 post=()=>null;
 fireEvent.click(screen.getByRole('button',{name:'Guardar'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 const sent=writes().filter(c=>c.method==='POST').map(c=>c.body);
 expect(sent.at(-1)).toEqual({date:'2026-12-09',weight_kg:78.4,waist_cm:84,note:'en ayunas'});
 const history=within(screen.getByRole('region',{name:'Historial'}));
 expect(await history.findByText('78,4 kg')).toBeTruthy();expect(history.getByText('Cintura 84,0 cm')).toBeTruthy();expect(history.getByText('en ayunas')).toBeTruthy();
});
test('a_measurement_can_be_edited',async()=>{
 db=[m('a','2026-12-08',78.4),m('b','2026-12-09',78.0)];
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-12-10T12:00:00Z'));
 put=(id,body)=>id==='a'&&body.date==='2026-12-09'?json({error:{code:'measurement_exists',id:'b'}},409):null;
 render(<Body/>);
 fireEvent.click(await screen.findByRole('button',{name:/Editar el registro del 8 dic/}));
 type(/^Peso/,'78,6');type('Fecha','2026-12-07');
 fireEvent.click(screen.getByRole('button',{name:'Guardar'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(writes()[0]).toMatchObject({method:'PUT',path:'/api/measurements/a',body:{date:'2026-12-07',weight_kg:78.6,waist_cm:null,note:null}});
 const history=within(screen.getByRole('region',{name:'Historial'}));expect(await history.findByText('78,6 kg')).toBeTruthy();expect(history.queryByText('78,4 kg')).toBeNull();
 fireEvent.click(await screen.findByRole('button',{name:/Editar el registro del 7 dic/}));
 type('Fecha','2026-12-09');
 fireEvent.click(screen.getByRole('button',{name:'Guardar'}));
 expect(await screen.findByText('Ya hay un registro en esa fecha')).toBeTruthy();
 expect(screen.getByRole('dialog')).toBeTruthy();expect(db.find(i=>i.id==='a')).toMatchObject({date:'2026-12-07',weight_kg:78.6});
});
test('a_measurement_can_be_deleted_after_confirming',async()=>{
 db=[m('a','2026-12-08',78.4),m('b','2026-12-09',78.0),m('c','2026-12-07',79)];
 render(<Body/>);
 fireEvent.click(await screen.findByRole('button',{name:/Eliminar el registro del 9 dic/}));
 expect(screen.getByRole('dialog').textContent).toContain('¿Eliminar el registro del 9 dic');
 fireEvent.click(screen.getByRole('button',{name:'Cancelar'}));
 expect(writes()).toHaveLength(0);expect(db).toHaveLength(3);
 fireEvent.click(screen.getByRole('button',{name:/Eliminar el registro del 9 dic/}));
 fireEvent.click(screen.getByRole('button',{name:'Eliminar registro'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(writes()).toEqual([expect.objectContaining({method:'DELETE',path:'/api/measurements/b'})]);
 expect(screen.queryByRole('button',{name:/Eliminar el registro del 9 dic/})).toBeNull();
 expect(screen.getAllByText('78,4 kg').length).toBeGreaterThan(0);
 expect(within(screen.getByRole('region',{name:'Último peso'})).getByText('78,4 kg')).toBeTruthy();
 missing.add('a');
 fireEvent.click(screen.getByRole('button',{name:/Eliminar el registro del 8 dic/}));
 fireEvent.click(screen.getByRole('button',{name:'Eliminar registro'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(screen.queryByRole('alert')).toBeNull();
});
test('weights_follow_the_member_s_unit',async()=>{
 profile.value={timezone:'Europe/Madrid',units:'lb'};
 db=[m('a','2026-12-08',78.4,82.0)];
 render(<Body/>);
 const history=await screen.findByRole('region',{name:'Historial'});
 expect(within(history).getByText('172,8 lb')).toBeTruthy();expect(within(history).getByText('Cintura 82,0 cm')).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Añadir peso'}));
 const sheet=within(screen.getByRole('dialog'));expect(sheet.getByLabelText(/^Peso \(lb\)/)).toBeTruthy();expect(sheet.getByLabelText(/^Cintura \(cm\)/)).toBeTruthy();
 type(/^Peso/,'172,8');type(/^Cintura/,'84');type('Fecha','2026-12-09');
 fireEvent.click(screen.getByRole('button',{name:'Guardar'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(writes()[0].body).toEqual({date:'2026-12-09',weight_kg:78.4,waist_cm:84,note:null});
 expect((await within(history).findAllByText('172,8 lb')).length).toBe(2);expect(within(history).getByText('Cintura 84,0 cm')).toBeTruthy();
 expect(within(screen.getByRole('region',{name:'Último peso'})).getByText('172,8 lb')).toBeTruthy();
 profile.value={timezone:'Europe/Madrid',units:'kg'};
});
test('progreso_offers_cuerpo_and_entreno',async()=>{
 expect(resolveSegment(undefined)).toBe('cuerpo');expect(resolveSegment('otro')).toBe('cuerpo');expect(resolveSegment('entreno')).toBe('entreno');
 const first=await Page({searchParams:Promise.resolve({})});
 const view=render(first);
 const nav=screen.getByRole('navigation',{name:'Secciones de Progreso'});
 expect(within(nav).getByRole('link',{name:'Cuerpo'}).getAttribute('aria-current')).toBe('page');
 expect(within(nav).getByRole('link',{name:'Entreno'}).getAttribute('href')).toBe('/app/progreso?segmento=entreno');
 expect(within(nav).getByRole('link',{name:'Cuerpo'}).getAttribute('href')).toBe('/app/progreso?segmento=cuerpo');
 expect(screen.queryByRole('heading',{name:'Entreno'})).toBeNull();expect(await screen.findByRole('heading',{name:'Cuerpo'})).toBeTruthy();
 view.unmount();
 for(let reload=0;reload<2;reload++){
  const entreno=render(await Page({searchParams:Promise.resolve({segmento:'entreno'})}));
  expect(within(screen.getByRole('navigation',{name:'Secciones de Progreso'})).getByRole('link',{name:'Entreno'}).getAttribute('aria-current')).toBe('page');
  expect(screen.getByRole('heading',{name:'Entreno'})).toBeTruthy();expect(screen.queryByRole('heading',{name:'Cuerpo'})).toBeNull();
  entreno.unmount();
 }
 render(<ProgressSegments segment="entreno"/>);
});
test('cuerpo_without_measurements_invites_the_first_weight',async()=>{
 render(<Body/>);
 expect(await screen.findByRole('heading',{name:'Registra tu primer peso'})).toBeTruthy();
 expect(screen.getByRole('button',{name:'Añadir peso'})).toBeTruthy();
 expect(screen.queryByRole('region',{name:'Último peso'})).toBeNull();expect(document.querySelector('svg')).toBeNull();expect(screen.queryByRole('table')).toBeNull();
});
const week=(n:number)=>new Date(Date.UTC(2026,8,14+n*7)).toISOString().slice(0,10);
test('cuerpo_shows_the_figures_the_charts_and_the_history',async()=>{
 db=[m('1',week(0),80.0,90.0,'inicio'),m('2',week(1),79.6),m('3',week(2),79.2,89.0),m('4',week(3),79.0),m('5',week(4),78.6,88.0),m('6','2026-12-09',78.4,null,'en ayunas')];
 summary=items=>({...basic(items),change_kg:-1.4,trend:[{date:week(2),weight_kg:79.6},{date:week(4),weight_kg:79.0},{date:'2026-12-09',weight_kg:78.4}],trend_window_days:14,waist_chart:true});
 render(<Body/>);
 const hero=await screen.findByRole('region',{name:'Último peso'});
 expect(within(hero).getByText('78,4 kg')).toBeTruthy();expect(within(hero).getByText('−1,4 kg')).toBeTruthy();
 const chart=screen.getByRole('img',{name:'Gráfica de peso en kg'});
 expect(chart.querySelectorAll('circle')).toHaveLength(6);expect(chart.querySelector('path.ui-chart-trend')?.getAttribute('d')).toMatch(/^M[\d.]+ [\d.]+ C/);
 expect(document.getElementById(chart.getAttribute('aria-describedby')!)!.textContent).toMatch(/6 registros.*media de 14 días/);
 const weight=screen.getByRole('region',{name:'Peso'});expect(within(weight).getByRole('table',{name:'Datos de la gráfica de peso'})).toBeTruthy();
 expect(within(weight).getByText('80 kg')).toBeTruthy();expect(screen.queryByText('80,0 kg')).toBeNull();expect(formatWeight(80,'kg')).toBe('80 kg');
 const waist=screen.getByRole('region',{name:'Cintura'});expect(within(waist).getByRole('img',{name:'Gráfica de cintura en cm'}).querySelectorAll('circle')).toHaveLength(3);
 expect(within(waist).getByRole('table',{name:'Datos de la gráfica de cintura'})).toBeTruthy();
 const history=within(screen.getByRole('region',{name:'Historial'}));
 expect(history.getAllByRole('listitem')).toHaveLength(6);expect(history.getByText('en ayunas')).toBeTruthy();expect(history.getAllByRole('button',{name:/^Editar/})).toHaveLength(6);expect(history.getAllByRole('button',{name:/^Eliminar/})).toHaveLength(6);
 cleanup();db=[m('9','2026-12-10',80)];summary=items=>({...basic(items),change_kg:null,trend:null});render(<Body/>);
 expect(within(await screen.findByRole('region',{name:'Último peso'})).getByText('80 kg')).toBeTruthy();expect(screen.queryByText('80,0 kg')).toBeNull();
});
test('cuerpo_works_at_three_widths',async()=>{
 db=[m('1','2026-12-01',80),m('2','2026-12-05',79.5),m('3','2026-12-09',79)];
 summary=items=>({...basic(items),trend:null});
 render(<Body/>);
 expect(await screen.findByText(/Sin tendencia todavía/)).toBeTruthy();expect(screen.queryByRole('region',{name:'Cintura'})).toBeNull();
 for(const cell of document.querySelectorAll('td'))expect(cell.getAttribute('data-label')).toBeTruthy();
 for(const th of document.querySelectorAll('th'))expect(th.getAttribute('scope')).toBe('col');
 const css=readCss('app/progress/body.css'),ui=readCss('app/ui/ui.css');
 expect(ui.rules('.ui-data-table thead',{media:'(max-width: 767px)',match:'exact'})).toContainEqual({display:'none'});
 expect(ui.rules('.ui-data-table :is(table,tbody,tr,td)',{media:'(max-width: 767px)',match:'exact'})).toContainEqual({display:'block'});
 // BDY-017: from 1024 px the weight card is in the first column and the waist and the history in the second; below, one column.
 expect(css.find('.body-columns',{match:'exact'}).filter(rule=>rule.props['grid-template-columns']).map(rule=>[rule.media,rule.props['grid-template-columns']])).toEqual([[[],'minmax(0, 1.25fr) minmax(0, 1fr)'],[['@media (max-width: 1023px)'],'minmax(0, 1fr)']]);
 const columns=[...document.querySelectorAll('.body-columns > .body-column')];expect(columns).toHaveLength(2);
 expect(within(columns[0] as HTMLElement).getByRole('region',{name:'Peso'})).toBeTruthy();expect(within(columns[1] as HTMLElement).getByRole('region',{name:'Historial'})).toBeTruthy();
 expect(columns[0].querySelector('[aria-label="Historial"],#body-history-title')).toBeNull();
 cleanup();db=[m('1','2026-12-01',80,90),m('2','2026-12-05',79.5,89),m('3','2026-12-09',79,88)];summary=items=>({...basic(items),goal:{weight_kg:77,start_kg:80,set_on:'2026-12-01',remaining_kg:2,progress:0.33,reached:false}});
 render(<Body/>);const waistColumn=(await screen.findByRole('region',{name:'Cintura'})).closest('.body-column')!;
 expect(waistColumn).toBe(screen.getByRole('region',{name:'Historial'}).closest('.body-column'));expect(waistColumn).not.toBe(screen.getByRole('region',{name:'Peso'}).closest('.body-column'));
 // The goal sheet is the shared sheet: a bottom sheet below 768 px.
 fireEvent.click(screen.getByRole('button',{name:'Editar meta'}));expect(screen.getByRole('dialog',{name:'Meta de peso'}).className).toContain('ui-sheet');
 expect(ui.rules('.ui-dialog',{media:'(max-width: 767px)',match:'exact'})).toContainEqual(expect.objectContaining({position:'fixed',inset:'auto 0 0 0',width:'100%'}));
 cleanup();db=[];summary=basic;render(<Body/>);expect(await screen.findByRole('heading',{name:'Registra tu primer peso'})).toBeTruthy();expect(document.querySelector('.body-columns')).toBeNull();
 expect(css.declarations.filter(d=>d.prop==='overflow-x'||(d.prop==='white-space'&&d.value.startsWith('nowrap')))).toEqual([]);expect(css.colors('hex')).toEqual([]);
 expect(css.lengths(prop=>prop==='width'||(prop.endsWith('-width')&&prop!=='min-width'&&prop!=='max-width')).filter(length=>length.unit==='px').every(length=>length.number<=390)).toBe(true);
});
test('the_add_sheet_is_quick_to_fill',async()=>{
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-12-10T23:30:00Z'));
 db=[m('a','2026-12-08',78.4)];
 render(<Body/>);
 fireEvent.click(await screen.findByRole('button',{name:'Añadir peso'}));
 const dialog=screen.getByRole('dialog');
 expect(dialog.className).toContain('ui-sheet');
 const weight=within(dialog).getByLabelText(/^Peso/) as HTMLInputElement,waist=within(dialog).getByLabelText(/^Cintura/) as HTMLInputElement,date=within(dialog).getByLabelText('Fecha') as HTMLInputElement;
 expect(weight.getAttribute('inputmode')).toBe('decimal');expect(waist.getAttribute('inputmode')).toBe('decimal');
 expect(date.value).toBe('2026-12-11');expect(date.max).toBe('2026-12-11');
 expect(document.activeElement).toBe(weight);
 type(/^Peso/,'78,4');type('Fecha','2026-12-12');
 fireEvent.click(within(dialog).getByRole('button',{name:'Guardar'}));
 expect(await within(dialog).findByText('La fecha no puede ser futura')).toBeTruthy();expect(writes()).toHaveLength(0);
 type('Fecha','2026-12-11');type(/^Peso/,'19,9');
 fireEvent.click(within(dialog).getByRole('button',{name:'Guardar'}));
 expect(await within(dialog).findByText('Entre 20,0 y 500,0 kg')).toBeTruthy();
 type(/^Peso/,'78,45');fireEvent.click(within(dialog).getByRole('button',{name:'Guardar'}));
 expect(await within(dialog).findByText('Usa como máximo un decimal')).toBeTruthy();expect(writes()).toHaveLength(0);
});

test('body_forms_read_the_shared_decimal_formats',()=>{
 const ok=(weight:string)=>validate({date:'2026-12-11',weight,waist:'',note:''},'kg','2026-12-11');
 expect(ok('52.').input?.weight_kg).toBe(52);
 expect(ok('52,5').input?.weight_kg).toBe(52.5);
 expect(ok('1.234,5').errors.weight).toBe('Entre 20,0 y 500,0 kg');
 expect(ok('5,2,1').errors.weight).toBe('Escribe un número');
});

// The weight goal (BDY-R04): a small goal server over the measurement stub above. The start is the
// latest weight when there is no goal and is kept on a change; remaining, progress and reached are
// computed from the latest weight (no trend here), as the contract says.
type Goal={weight_kg:number;start_kg:number;set_on:string};
function goalServer(){
 const server={goal:null as Goal|null,calls:[] as {method:string;body:unknown}[],fail:null as null|(()=>Response)};
 const measurements=fetch as unknown as (url:string,init?:RequestInit)=>Promise<Response>;
 const withGoal=(items:Measurement[]):BodySummary=>{
  const base=summary(items);if(!server.goal)return {...base,goal:null};
  const {weight_kg:target,start_kg:start}=server.goal,current=base.latest?.weight_kg;
  if(current===undefined)return {...base,goal:{...server.goal,remaining_kg:null,progress:null,reached:false}};
  const reached=target===start||(target<start?current<=target:current>=target);
  const progress=reached?1:Math.round(Math.min(Math.max((start-current)/(start-target),0),1)*100)/100;
  return {...base,goal:{...server.goal,remaining_kg:reached?0:Math.round(Math.abs(current-target)*10)/10,progress,reached}};
 };
 vi.stubGlobal('fetch',vi.fn(async(url:string,init?:RequestInit)=>{
  const method=init?.method||'GET';
  if(url==='/api/progress/body')return json(withGoal(db));
  if(url!=='/api/body/goal')return measurements(url,init);
  const body=init?.body?JSON.parse(String(init.body)):undefined;server.calls.push({method,body});
  if(server.fail)return server.fail();
  if(method==='DELETE'){server.goal=null;return new Response(null,{status:204});}
  const latest=[...db].sort((a,b)=>a.date<b.date?1:-1)[0];
  server.goal=server.goal?{...server.goal,weight_kg:body.weight_kg}:{weight_kg:body.weight_kg,start_kg:latest.weight_kg,set_on:latest.date};
  return json(server.goal);
 }));
 return server;
}

test('the_goal_sheet_sets_changes_and_removes_the_goal',async()=>{
 db=[m('a','2026-09-07',82.4),m('b','2026-09-14',81.9)];
 const server=goalServer();
 render(<Body/>);
 const card=await screen.findByRole('region',{name:'Peso'});
 expect(within(card).getByText('Sin meta de peso')).toBeTruthy();
 // Fijar meta: a sheet with a decimal field and the latest weight as the future start.
 fireEvent.click(within(card).getByRole('button',{name:'Fijar meta'}));
 let sheet=screen.getByRole('dialog',{name:'Meta de peso'});
 const field=within(sheet).getByLabelText(/^Meta/) as HTMLInputElement;
 expect(field.getAttribute('inputmode')).toBe('decimal');expect(field.value).toBe('');
 expect(sheet.textContent).toContain('Último peso: 81,9 kg. Se guarda como partida para medir lo que falta.');
 expect(within(sheet).queryByRole('button',{name:'Quitar meta'})).toBeNull();
 fireEvent.change(field,{target:{value:'77,0'}});
 // While the PUT runs the sheet is busy and cannot be sent again.
 let release=()=>{};
 const pending=new Promise<void>(resolve=>{release=resolve;});
 const original=fetch as unknown as (url:string,init?:RequestInit)=>Promise<Response>;
 vi.stubGlobal('fetch',vi.fn(async(url:string,init?:RequestInit)=>{if(url==='/api/body/goal')await pending;return original(url,init);}));
 fireEvent.click(within(sheet).getByRole('button',{name:'Guardar meta'}));
 await waitFor(()=>expect(sheet.getAttribute('aria-busy')).toBe('true'));
 expect((within(sheet).getByRole('button',{name:'Guardando…'}) as HTMLButtonElement).disabled).toBe(true);
 fireEvent.click(within(sheet).getByRole('button',{name:'Guardando…'}));
 release();
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(server.calls).toEqual([{method:'PUT',body:{weight_kg:77}}]);
 // The card shows the goal; the focus lands on Editar meta (Fijar meta is gone).
 expect(await within(card).findByRole('meter',{name:'Meta 77,0 kg'})).toBeTruthy();
 expect(card.textContent).toContain('Faltan 4,9 kg');expect(within(card).getByText(/Partida 81,9 kg · 14 sept/)).toBeTruthy();
 await waitFor(()=>expect(document.activeElement).toBe(within(card).getByRole('button',{name:'Editar meta'})));
 // Changing it says the start is kept, and keeps it.
 fireEvent.click(within(card).getByRole('button',{name:'Editar meta'}));
 sheet=screen.getByRole('dialog',{name:'Meta de peso'});
 expect(sheet.textContent).toContain('Partida: 81,9 kg (14 sept). Se mantiene al cambiar la meta; al quitarla y fijar otra, la partida es tu último peso.');
 expect((within(sheet).getByLabelText(/^Meta/) as HTMLInputElement).value).toBe('77,0');
 fireEvent.change(within(sheet).getByLabelText(/^Meta/),{target:{value:'75,5'}});fireEvent.click(within(sheet).getByRole('button',{name:'Guardar meta'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(server.calls.at(-1)).toEqual({method:'PUT',body:{weight_kg:75.5}});
 expect(await within(card).findByRole('meter',{name:'Meta 75,5 kg'})).toBeTruthy();expect(within(card).getByText(/Partida 81,9 kg · 14 sept/)).toBeTruthy();
 await waitFor(()=>expect(document.activeElement).toBe(within(card).getByRole('button',{name:'Editar meta'})));
 // Quitar meta removes it; Fijar meta is offered again and takes the focus.
 fireEvent.click(within(card).getByRole('button',{name:'Editar meta'}));
 fireEvent.click(within(screen.getByRole('dialog',{name:'Meta de peso'})).getByRole('button',{name:'Quitar meta'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(server.calls.at(-1)).toEqual({method:'DELETE',body:undefined});
 const fijar=await within(card).findByRole('button',{name:'Fijar meta'});
 expect(within(card).queryByRole('meter')).toBeNull();
 await waitFor(()=>expect(document.activeElement).toBe(fijar));
 cleanup();
 // A member who shows lb types and reads lb; kg is sent.
 profile.value={timezone:'Europe/Madrid',units:'lb'};
 const lb=goalServer();render(<Body/>);
 const lbCard=await screen.findByRole('region',{name:'Peso'});
 fireEvent.click(within(lbCard).getByRole('button',{name:'Fijar meta'}));
 sheet=screen.getByRole('dialog',{name:'Meta de peso'});
 expect(sheet.textContent).toContain('Último peso: 180,6 lb.');expect(sheet.querySelector('.ui-number-unit')!.textContent).toBe('lb');
 fireEvent.change(within(sheet).getByLabelText(/^Meta/),{target:{value:'169,8'}});fireEvent.click(within(sheet).getByRole('button',{name:'Guardar meta'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(lb.calls).toEqual([{method:'PUT',body:{weight_kg:77}}]);
 expect(await within(lbCard).findByRole('meter',{name:'Meta 169,8 lb'})).toBeTruthy();expect(within(lbCard).getByText(/Partida 180,6 lb/)).toBeTruthy();
 cleanup();profile.value={timezone:'Europe/Madrid',units:'kg'};
 // Without measurements no goal is offered.
 db=[];goalServer();render(<Body/>);
 expect(await screen.findByRole('heading',{name:'Registra tu primer peso'})).toBeTruthy();
 expect(screen.queryByRole('button',{name:/meta/i})).toBeNull();expect(screen.queryByText(/meta/i)).toBeNull();
});

test('cuerpo_draws_the_goal_and_what_remains',async()=>{
 db=[m('1',week(0),81.9),m('2',week(1),81.2),m('3',week(2),80.6),m('4',week(3),80.1),m('5',week(4),79.6),m('6','2026-12-09',79.3)];
 const goal={weight_kg:77,start_kg:81.9,set_on:'2026-09-14',remaining_kg:2.3,progress:0.53,reached:false};
 summary=items=>({...basic(items),trend:[{date:week(2),weight_kg:81.2},{date:week(4),weight_kg:80.1},{date:'2026-12-09',weight_kg:79.3}],trend_window_days:14,change_kg:-1.9,goal});
 render(<Body/>);
 const card=await screen.findByRole('region',{name:'Peso'});
 const chart=within(card).getByRole('img',{name:'Gráfica de peso en kg'});
 // A dashed goal line inside the plot, labelled «Meta 77,0 kg».
 const line=chart.querySelector('line.ui-chart-goal')!;const height=Number(chart.getAttribute('viewBox')!.split(' ')[3]);
 const y=Number(line.getAttribute('y1'));expect(y).toBeGreaterThan(0);expect(y).toBeLessThan(height);expect(line.getAttribute('y2')).toBe(line.getAttribute('y1'));
 expect(readCss('app/ui/ui.css').rules('.ui-chart-goal',{media:null,match:'exact'})[0]).toMatchObject({stroke:'var(--attention)','stroke-dasharray':'4 4'});
 expect(card.querySelector('.ui-chart-goal-label')!.textContent).toBe('Meta 77,0 kg');
 // The summary names the goal; the card shows what remains, the meter and the start with its date.
 expect(document.getElementById(chart.getAttribute('aria-describedby')!)!.textContent).toContain('Meta 77,0 kg: faltan 2,3 kg.');
 expect(card.textContent).toContain('Faltan 2,3 kg');
 const meter=within(card).getByRole('meter',{name:'Meta 77,0 kg'});expect(meter.getAttribute('aria-valuenow')).toBe('0.53');expect(meter.getAttribute('aria-valuetext')).toBe('Faltan 2,3 kg');
 expect((meter.querySelector('.ui-meter-fill') as HTMLElement).style.inlineSize).toBe('53%');
 expect(within(card).getByText(/^Partida 81,9 kg · 14 sept$/)).toBeTruthy();
 cleanup();
 // A reached goal: «Meta alcanzada» with a full meter.
 summary=items=>({...basic(items),goal:{...goal,remaining_kg:0,progress:1,reached:true}});
 render(<Body/>);
 const reached=await screen.findByRole('region',{name:'Peso'});
 const full=within(reached).getByRole('meter',{name:'Meta 77,0 kg'});
 expect(full.getAttribute('aria-valuetext')).toBe('Meta alcanzada');expect(reached.textContent).toContain('Meta alcanzada');expect(reached.textContent).not.toContain('Faltan');
 expect((full.querySelector('.ui-meter-fill') as HTMLElement).style.inlineSize).toBe('100%');expect(full.closest('.ui-meter')!.classList.contains('ui-meter--reached')).toBe(true);
 expect(document.getElementById(within(reached).getByRole('img').getAttribute('aria-describedby')!)!.textContent).toContain('Meta 77,0 kg alcanzada.');
});

test('the_goal_sheet_keeps_its_errors',async()=>{
 db=[m('b','2026-09-14',81.9)];
 const server=goalServer();render(<Body/>);
 const card=await screen.findByRole('region',{name:'Peso'});
 fireEvent.click(within(card).getByRole('button',{name:'Fijar meta'}));
 let sheet=screen.getByRole('dialog',{name:'Meta de peso'});
 // The typed value is checked first: one decimal, the allowed range.
 fireEvent.change(within(sheet).getByLabelText(/^Meta/),{target:{value:'77,25'}});fireEvent.click(within(sheet).getByRole('button',{name:'Guardar meta'}));
 expect(await within(sheet).findByText('Usa como máximo un decimal')).toBeTruthy();
 fireEvent.change(within(sheet).getByLabelText(/^Meta/),{target:{value:'19,9'}});fireEvent.click(within(sheet).getByRole('button',{name:'Guardar meta'}));
 expect(await within(sheet).findByText('Entre 20,0 y 500,0 kg')).toBeTruthy();expect(server.calls).toEqual([]);
 // A 422 from the server stays in the sheet with the field's message.
 server.fail=()=>json({error:{code:'invalid_goal',fields:[{field:'weight_kg',code:'range'}]}},422);
 fireEvent.change(within(sheet).getByLabelText(/^Meta/),{target:{value:'77'}});fireEvent.click(within(sheet).getByRole('button',{name:'Guardar meta'}));
 expect(await within(sheet).findByText('Fuera del rango permitido')).toBeTruthy();expect(screen.getByRole('dialog')).toBe(sheet);
 // Any other failure shows a Callout in the sheet.
 server.fail=()=>json({error:{code:'server_error'}},500);
 fireEvent.click(within(sheet).getByRole('button',{name:'Guardar meta'}));
 expect((await within(sheet).findAllByRole('alert')).some(node=>node.textContent!.includes('No se ha podido completar la solicitud'))).toBe(true);
 // A failing Quitar meta shows a Callout in the sheet; the sheet stays open and the goal is kept.
 server.fail=null;
 fireEvent.click(within(sheet).getByRole('button',{name:'Guardar meta'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(await within(card).findByRole('meter',{name:'Meta 77,0 kg'})).toBeTruthy();
 fireEvent.click(within(card).getByRole('button',{name:'Editar meta'}));
 sheet=screen.getByRole('dialog',{name:'Meta de peso'});
 expect(within(sheet).queryByRole('alert')).toBeNull();
 server.fail=()=>json({error:{code:'server_error'}},500);
 fireEvent.click(within(sheet).getByRole('button',{name:'Quitar meta'}));
 expect((await within(sheet).findAllByRole('alert')).some(node=>node.textContent!.includes('No se ha podido completar la solicitud'))).toBe(true);
 expect(server.calls.at(-1)).toEqual({method:'DELETE',body:undefined});
 expect(screen.getByRole('dialog',{name:'Meta de peso'})).toBe(sheet);expect(sheet.getAttribute('aria-busy')).not.toBe('true');
 expect((within(sheet).getByRole('button',{name:'Quitar meta'}) as HTMLButtonElement).disabled).toBe(false);
 expect(within(card).getByRole('meter',{name:'Meta 77,0 kg'})).toBeTruthy();expect(within(card).queryByRole('button',{name:'Fijar meta'})).toBeNull();
 // 409: the measurements are gone; the sheet closes, Cuerpo reloads and Añadir peso takes the focus.
 server.fail=()=>{db=[];return json({error:{code:'no_measurements'}},409);};
 fireEvent.click(within(sheet).getByRole('button',{name:'Guardar meta'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(await screen.findByRole('heading',{name:'Registra tu primer peso'})).toBeTruthy();
 await waitFor(()=>expect(document.activeElement).toBe(screen.getByRole('button',{name:'Añadir peso'})));
});
