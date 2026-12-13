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
 expect(chart.querySelectorAll('circle')).toHaveLength(6);expect(chart.querySelector('polyline')).not.toBeNull();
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
 const css=readCss('app/progress/body.css');
 expect(css.rules('.body-data thead',{media:'(max-width: 767px)',match:'exact'})).toContainEqual({display:'none'});
 expect(css.rules('.body-data :is(table,tbody,tr,td)',{media:'(max-width: 767px)',match:'exact'})).toContainEqual({display:'block'});
 expect(css.declarations.filter(d=>d.prop==='overflow-x'||(d.prop==='white-space'&&d.value.startsWith('nowrap')))).toEqual([]);expect(css.colors('hex')).toEqual([]);
 expect(css.lengths(prop=>prop==='width'||(prop.endsWith('-width')&&prop!=='min-width'&&prop!=='max-width')).filter(length=>length.unit==='px').every(length=>length.number<=390)).toBe(true);
});
test('the_add_sheet_is_quick_to_fill',async()=>{
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-12-10T23:30:00Z'));
 db=[m('a','2026-12-08',78.4)];
 render(<Body/>);
 fireEvent.click(await screen.findByRole('button',{name:'Añadir peso'}));
 const dialog=screen.getByRole('dialog');
 expect(dialog.className).toContain('body-sheet');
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
