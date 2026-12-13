import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {Hoy} from '../app/hoy/Hoy';
import {progress,ProgressError} from '../app/progress/api';
import {history} from '../app/history/api';
import {bodyApi} from '../app/progress/body-api';
import {nutrition,NutritionError} from '../app/nutrition/api';
import {BodyError} from '../app/progress/body-api';
import {routines} from '../app/routines/api';
import type {NutritionDay} from '../app/nutrition/types';
import type {BodySummary,WeightGoal} from '../app/progress/body-types';
import type {TrainingProgress} from '../app/progress/types';
import {readdirSync} from 'node:fs';
import {readCss,readSource} from './style-helper';
const profile=vi.hoisted(()=>({status:'ready' as 'ready'|'loading'|'error',value:{display_name:'Ana',timezone:'Europe/Madrid',units:'kg' as 'kg'|'lb'} as {display_name:string;timezone:string;units:'kg'|'lb'}|null}));
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:profile.status,profile:profile.value}),useUnits:()=>profile.value?.units??null}));
const week={week_start:'2026-12-07',week_end:'2026-12-13',sessions:0,volume_kg:0};
// Hoy also asks for today's nutrition (NAV-041); by default the day has no entries and no target.
const emptyDay={date:'2026-12-13',readonly:false,meals:[],totals:null,target:null,remaining:null};
beforeEach(()=>{vi.spyOn(nutrition,'day').mockResolvedValue(emptyDay);vi.spyOn(progress,'training').mockRejectedValue(new ProgressError('network_error'));vi.spyOn(bodyApi,'summary').mockResolvedValue({from:'2026-09-12',to:'2026-12-10',count:0,latest:null,change_kg:null,trend:null,trend_window_days:null,waist_chart:false,delta_14d_kg:null});});
afterEach(()=>{vi.restoreAllMocks();vi.useRealTimers();cleanup();profile.status='ready';profile.value={display_name:'Ana',timezone:'Europe/Madrid',units:'kg'};});
test('hoy_shows_the_empty_state_before_any_session',async()=>{
 vi.spyOn(progress,'week').mockResolvedValue(week);vi.spyOn(progress,'today').mockResolvedValue([]);vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});render(<Hoy/>);
 expect(await screen.findByText('Tu resumen aparecerá aquí cuando registres tu primera sesión')).toBeTruthy();expect(screen.getByRole('link',{name:'Crear tu primera rutina'}).getAttribute('href')).toBe('/app/entreno?segmento=rutinas');expect(screen.queryByText('sin sesiones hoy')).toBeNull();
});
test('hoy_says_there_are_no_sessions_today',async()=>{
 vi.spyOn(progress,'week').mockResolvedValue(week);vi.spyOn(progress,'today').mockResolvedValue([]);vi.spyOn(history,'list').mockResolvedValue({items:[{id:'a',started_at:'x',duration_s:1,sets:1,volume_kg:1}],next_cursor:null});render(<Hoy/>);
 expect(await within(screen.getByRole('region',{name:'Sesiones de hoy'})).findByText('sin sesiones hoy')).toBeTruthy();expect(screen.queryByText(/Tu resumen aparecerá/)).toBeNull();expect(screen.queryByText(/0 sesiones hoy/)).toBeNull();
});
test('hoy_handles_loading_error_and_retry',async()=>{
 profile.status='loading';const w=vi.spyOn(progress,'week').mockResolvedValue({...week,sessions:1,volume_kg:40});const t=vi.spyOn(progress,'today').mockResolvedValue([]);const list=vi.spyOn(history,'list');
 const view=render(<Hoy/>);expect(w).not.toHaveBeenCalled();profile.status='ready';view.rerender(<Hoy/>);expect(await screen.findByText('sin sesiones hoy')).toBeTruthy();expect(list).not.toHaveBeenCalled();
 cleanup();t.mockRejectedValueOnce(new ProgressError('network_error')).mockResolvedValueOnce([]);render(<Hoy/>);expect(await screen.findByRole('alert')).toBeTruthy();expect(screen.queryByText('sin sesiones hoy')).toBeNull();fireEvent.click(screen.getByRole('button',{name:'Actualizar resumen'}));expect(await screen.findByText('sin sesiones hoy')).toBeTruthy();
 cleanup();w.mockRejectedValueOnce(new ProgressError('network_error'));render(<Hoy/>);expect(await screen.findByText('No disponible')).toBeTruthy();expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
 cleanup();w.mockResolvedValue(week);t.mockResolvedValue([]);list.mockRejectedValueOnce(new Error('offline'));render(<Hoy/>);await waitFor(()=>expect(screen.getByRole('alert')).toBeTruthy());expect(screen.queryByText(/Tu resumen aparecerá/)).toBeNull();
 cleanup();t.mockRejectedValueOnce(new ProgressError('expired',401));list.mockResolvedValue({items:[],next_cursor:null});render(<Hoy/>);expect(await screen.findByRole('link',{name:'Iniciar sesión'})).toBeTruthy();
});
test('hoy_greeting_uses_the_profile_time_zone',async()=>{
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-12-07T18:00:00Z'));
 profile.value={display_name:'Ana',timezone:'Pacific/Auckland',units:'kg'};
 vi.spyOn(progress,'week').mockResolvedValue(week);vi.spyOn(progress,'today').mockResolvedValue([]);vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});
 render(<Hoy/>);expect(screen.getByText('Buenos días, Ana')).toBeTruthy();expect(screen.getByText(/8 de diciembre de 2026/)).toBeTruthy();
});
test('hoy_recovers_history_when_week_or_today_fails',async()=>{
 const w=vi.spyOn(progress,'week').mockResolvedValue(week),t=vi.spyOn(progress,'today').mockRejectedValueOnce(new ProgressError('network_error'));
 const list=vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});
 render(<Hoy/>);await screen.findByText(/Tu resumen aparecerá aquí/);expect(list).toHaveBeenCalledTimes(1);expect(screen.queryByText('sin sesiones hoy')).toBeNull();expect(screen.queryByText(/0 sesiones hoy/)).toBeNull();
 cleanup();w.mockRejectedValueOnce(new ProgressError('network_error'));t.mockResolvedValue([]);render(<Hoy/>);await screen.findByText('No disponible');await waitFor(()=>expect(list).toHaveBeenCalledTimes(2));
});
test('hoy_keeps_the_week_figures_when_the_training_summary_fails',async()=>{
 vi.spyOn(progress,'week').mockResolvedValue({...week,sessions:2,volume_kg:80});vi.spyOn(progress,'today').mockResolvedValue([]);vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});render(<Hoy/>);
 expect(await screen.findByText('2 sesiones esta semana')).toBeTruthy();expect(screen.getByText('80 kg')).toBeTruthy();expect(screen.queryByText(/Objetivo:/)).toBeNull();expect(screen.queryByRole('button',{name:/semana/})).toBeNull();expect(screen.queryByRole('alert')).toBeNull();
});

// ---------------------------------------------------------------- nature-overhaul (T07)

const trainingOf=(sessions:number,target:number,streak=0):TrainingProgress=>({...week,sessions,active_days:sessions,target:{sessions_per_week:target,next:null},streak:{current_weeks:streak,best_weeks:streak}});
const target={id:'t1',source:'manual',effective_from:'2026-12-01',effective_to:null,coherence_warning:false,kcal:2180,protein:140,carbs:240,fat:70,fiber:null};
const totals={kcal:1480,protein:96,carbs:148,fat:34,fiber:null,fiber_partial:false};
const dayOf=(over:Partial<NutritionDay>):NutritionDay=>({...emptyDay,...over});
const fullDay=dayOf({totals,target,remaining:{kcal:700,protein:44,carbs:92,fat:36,fiber:null}});
const trend=[{date:'2026-11-28',weight_kg:80.1},{date:'2026-12-02',weight_kg:79.8},{date:'2026-12-06',weight_kg:79.5},{date:'2026-12-10',weight_kg:79.3}];
const bodyOf=(over:Partial<BodySummary>={}):BodySummary=>({from:'2026-09-12',to:'2026-12-13',count:8,latest:{date:'2026-12-10',weight_kg:79.3,waist_cm:null},change_kg:-1.2,trend,trend_window_days:7,waist_chart:false,delta_14d_kg:-0.6,...over});
const goalOf=(over:Partial<WeightGoal>={}):WeightGoal=>({weight_kg:77,start_kg:81.9,set_on:'2026-09-14',remaining_kg:2.3,progress:0.5,reached:false,...over});
/** Hoy with data in every card; the arguments replace one source each. */
function mount({sessions=2,today=[] as {id:string;started_at:string;routine_name:string;duration_s:number}[],training=trainingOf(sessions,3,4) as TrainingProgress|Error,day=fullDay as NutritionDay|Error,summary=bodyOf() as BodySummary|Error}={}){
 const spies={
  week:vi.spyOn(progress,'week').mockResolvedValue({...week,sessions,volume_kg:sessions?30589:0}),
  today:vi.spyOn(progress,'today').mockResolvedValue(today),
  training:training instanceof Error?vi.spyOn(progress,'training').mockRejectedValue(training):vi.spyOn(progress,'training').mockResolvedValue(training),
  day:day instanceof Error?vi.spyOn(nutrition,'day').mockRejectedValue(day):vi.spyOn(nutrition,'day').mockResolvedValue(day),
  body:summary instanceof Error?vi.spyOn(bodyApi,'summary').mockRejectedValue(summary):vi.spyOn(bodyApi,'summary').mockResolvedValue(summary),
  history:vi.spyOn(history,'list').mockResolvedValue({items:[{id:'a',started_at:'2026-12-01T10:00:00Z',duration_s:1,sets:1,volume_kg:1}],next_cursor:null}),
 };
 render(<Hoy/>);
 return spies;
}
const card=async(title:string)=>{const heading=await screen.findByRole('heading',{name:title,level:2});const section=heading.closest('section')!;await waitFor(()=>expect(section.textContent).not.toContain('Cargando'));return section;};
/** The .ts and .tsx files of app/hoy, relative to app/, read only through the style helper. */
const hoyFiles=()=>(readdirSync('app',{recursive:true}) as string[]).map(path=>path.split('\\').join('/')).filter(path=>path.startsWith('hoy/')&&/\.tsx?$/.test(path)).sort();

test('hoy_shows_the_week_against_the_target_as_a_ring',async()=>{
 mount({sessions:4});
 const entreno=await card('Entreno');
 const ring=within(entreno).getByRole('meter',{name:'Sesiones esta semana'});
 expect(ring.getAttribute('aria-valuetext')).toBe('4 de 3 sesiones');expect(ring.getAttribute('aria-valuenow')).toBe('4');expect(ring.getAttribute('aria-valuemax')).toBe('3');
 // Full, in the action color: the target met is not an excess.
 expect(ring.className).toContain('ui-ring--reached');expect(ring.className).not.toContain('ui-ring--over');
 const [dash,circle]=ring.querySelector('.ui-ring-arc')!.getAttribute('stroke-dasharray')!.split(' ').map(Number);expect(dash).toBeCloseTo(circle,5);
 expect(ring.textContent).toBe('4/3');
 expect(within(entreno).getByText('30.589 kg')).toBeTruthy();expect(within(entreno).getByText('4 sesiones esta semana')).toBeTruthy();
 cleanup();vi.restoreAllMocks();
 mount({sessions:0,training:trainingOf(0,3)});
 const empty=within(await card('Entreno')).getByRole('meter',{name:'Sesiones esta semana'});
 expect(empty.getAttribute('aria-valuetext')).toBe('0 de 3 sesiones');expect(empty.getAttribute('aria-valuenow')).toBe('0');expect(empty.querySelector('.ui-ring-arc')).toBeNull();
});

test('hoy_shows_todays_kcal_and_macros_against_the_target',async()=>{
 mount();
 const section=await card('Nutrición');
 const energy=within(section).getByRole('meter',{name:'Energía'});
 expect(energy.getAttribute('aria-valuetext')).toBe('1.480 de 2.180 kcal');expect(energy.textContent).toBe('1.480');expect(energy.className).toContain('ui-ring--within');
 expect(within(section).getByText('700 kcal restantes')).toBeTruthy();expect(within(section).getByText('de 2.180 kcal')).toBeTruthy();
 for(const [name,text] of [['Proteína','96 / 140 g'],['Carbohidratos','148 / 240 g'],['Grasas','34 / 70 g']]){
  const meter=within(section).getByRole('meter',{name});
  expect(meter.getAttribute('aria-valuetext'),name).toBe(text);
  expect(meter.closest('.ui-meter')!.textContent,name).toContain(text);
 }
 const link=within(section).getByRole('heading',{name:'Nutrición'}).closest('a')!;
 expect(link.getAttribute('href')).toBe('/app/nutricion');expect(link.contains(energy)).toBe(true);
});

test('without_a_target_hoy_shows_the_totals',async()=>{
 mount({day:dayOf({totals})});
 const section=await card('Nutrición');
 expect(within(section).getByText('1.480 kcal hoy')).toBeTruthy();
 expect(section.querySelector('.ui-macro-line')!.textContent).toBe('Proteína 96 g · Carbohidratos 148 g · Grasas 34 g');
 expect(within(section).queryAllByRole('meter')).toEqual([]);expect(section.querySelector('.ui-ring, .ui-meter')).toBeNull();
 const set=within(section).getByRole('link',{name:'Fijar un objetivo'});
 expect(set.getAttribute('href')).toBe('/app/nutricion/objetivo');expect(set.className).toContain('ui-button--tertiary');expect(set.closest('.hoy-tile-link')).toBeNull();
 expect(within(section).queryByRole('link',{name:'Añadir comida'})).toBeNull();
});

test('without_entries_hoy_offers_anadir_comida',async()=>{
 mount({day:dayOf({target})});
 let section=await card('Nutrición');
 const energy=within(section).getByRole('meter',{name:'Energía'});
 expect(energy.getAttribute('aria-valuetext')).toBe('0 de 2.180 kcal');expect(energy.querySelector('.ui-ring-arc')).toBeNull();
 expect(within(section).getByText('Aún no has registrado comidas hoy')).toBeTruthy();
 const add=within(section).getByRole('link',{name:'Añadir comida'});expect(add.getAttribute('href')).toBe('/app/nutricion/anadir');expect(add.closest('.hoy-tile-link')).toBeNull();
 expect(within(section).queryByRole('link',{name:'Fijar un objetivo'})).toBeNull();
 cleanup();vi.restoreAllMocks();
 // The day fails: the card says so with a retry, and the other cards stay.
 const spies=mount({day:new NutritionError('network_error')});
 section=await card('Nutrición');
 const alert=within(section).getByRole('alert');
 expect(alert.textContent).toContain('Comprueba tu conexión e inténtalo de nuevo.');
 expect(within(section).getByRole('heading',{name:'Nutrición'}).closest('a')!.getAttribute('href')).toBe('/app/nutricion');
 expect(within(await card('Entreno')).getByText('2 sesiones esta semana')).toBeTruthy();
 expect((await card('Progreso')).textContent).toContain('79,3 kg');
 expect(screen.getAllByRole('alert')).toHaveLength(1);
 spies.day.mockResolvedValue(fullDay);
 fireEvent.click(within(alert).getByRole('button',{name:'Reintentar'}));
 expect(await within(section).findByRole('meter',{name:'Energía'})).toBeTruthy();
 expect(spies.day).toHaveBeenCalledTimes(2);expect(spies.week).toHaveBeenCalledTimes(1);expect(spies.body).toHaveBeenCalledTimes(1);
 expect(screen.queryByRole('alert')).toBeNull();
});

test('hoy_shows_what_remains_to_the_weight_goal',async()=>{
 mount({summary:bodyOf({goal:goalOf()})});
 let section=await card('Progreso');
 expect(section.textContent).toContain('Meta 77,0 kg');expect(section.textContent).toContain('Faltan 2,3 kg');
 let meter=within(section).getByRole('meter',{name:'Meta 77,0 kg'});
 expect(meter.getAttribute('aria-valuetext')).toBe('Faltan 2,3 kg');expect(meter.getAttribute('aria-valuenow')).toBe('0.5');
 expect((meter.querySelector('.ui-meter-fill') as HTMLElement).style.inlineSize).toBe('50%');
 expect(section.querySelector('.ui-sparkline-goal')).not.toBeNull();
 cleanup();vi.restoreAllMocks();
 mount({summary:bodyOf({latest:{date:'2026-12-10',weight_kg:76.8,waist_cm:null},goal:goalOf({remaining_kg:0,progress:1,reached:true})})});
 section=await card('Progreso');
 meter=within(section).getByRole('meter',{name:'Meta 77,0 kg'});
 expect(meter.getAttribute('aria-valuetext')).toBe('Meta alcanzada');expect(section.textContent).toContain('Meta alcanzada');expect(section.textContent).not.toContain('Faltan');
 expect(meter.closest('.ui-meter')!.className).toContain('ui-meter--reached');expect((meter.querySelector('.ui-meter-fill') as HTMLElement).style.inlineSize).toBe('100%');
 cleanup();vi.restoreAllMocks();
 profile.value={display_name:'Ana',timezone:'Europe/Madrid',units:'lb'};
 mount({summary:bodyOf({goal:goalOf()})});
 section=await card('Progreso');
 expect(section.textContent).toContain('174,8 lb');expect(section.textContent).toContain('Meta 169,8 lb');expect(section.textContent).toContain('Faltan 5,1 lb');
 expect(within(section).getByRole('meter',{name:'Meta 169,8 lb'}).getAttribute('aria-valuenow')).toBe('0.5');
 cleanup();vi.restoreAllMocks();
 profile.value={display_name:'Ana',timezone:'Europe/Madrid',units:'kg'};
 mount({summary:bodyOf({goal:null})});
 section=await card('Progreso');
 expect(section.textContent).toContain('79,3 kg');expect(section.textContent).not.toMatch(/Meta|Faltan/);
 expect(within(section).queryAllByRole('meter')).toEqual([]);expect(section.querySelector('.ui-sparkline-goal')).toBeNull();
});

test('hoy_shows_no_next_session_card',async()=>{
 // Active routines, sessions this week and a streak, no session today, a day with a target and entries,
 // a body summary that loads and no failure: the only setup where only card links and the badge remain.
 const list=vi.spyOn(routines,'list').mockResolvedValue([{id:'r1',name:'Torso A',exercise_count:5,last_performed_at:'2026-12-09T10:00:00Z'}]);
 mount({summary:bodyOf({goal:goalOf()})});
 await card('Entreno');await card('Nutrición');await card('Progreso');
 await screen.findByRole('button',{name:'4 semanas'});
 expect(list).not.toHaveBeenCalled();
 expect(document.body.textContent).not.toMatch(/siguiente sesión|próxima sesión|duración estimada|estimad|Torso A/i);
 const links=screen.getAllByRole('link');
 expect(links.map(link=>link.getAttribute('href'))).toEqual(['/app/entreno?segmento=sesiones','/app/nutricion','/app/progreso']);
 for(const link of links)expect(link.classList.contains('hoy-tile-link')).toBe(true);
 expect(screen.getAllByRole('button').map(button=>button.textContent)).toEqual(['4 semanas']);
 // No Hoy source reaches the routines client.
 const files=hoyFiles();expect(files.length).toBeGreaterThan(1);
 for(const file of files)expect(readSource(`app/${file}`).mentions('routines'),file).toBe(false);
});

test('hoy_sources_never_mention_comunidad',()=>{
 // NAV-019 over every Hoy file: the pinned check in nav.test.ts reads only Hoy.tsx.
 const files=hoyFiles();
 expect(files).toContain('hoy/Hoy.tsx');expect(files).toContain('hoy/EntrenoCard.tsx');
 for(const file of files){const source=readSource(`app/${file}`);expect(source.mentions('comunidad'),file).toBe(false);expect(source.mentions('community'),file).toBe(false);}
});

test('hoy_retries_the_progreso_card',async()=>{
 const spies=mount({summary:new BodyError('network_error')});
 const section=await card('Progreso');
 expect(within(section).getByText('No disponible').closest('a')!.getAttribute('href')).toBe('/app/progreso');
 const alert=within(section).getByRole('alert');expect(alert.textContent).toContain('Comprueba tu conexión e inténtalo de nuevo.');expect(alert.textContent).not.toContain('No disponible');
 expect(within(await card('Entreno')).getByText('2 sesiones esta semana')).toBeTruthy();
 expect(within(await card('Nutrición')).getByText('700 kcal restantes')).toBeTruthy();
 spies.body.mockResolvedValue(bodyOf());
 fireEvent.click(within(alert).getByRole('button',{name:'Reintentar'}));
 await waitFor(()=>expect(section.textContent).toContain('79,3 kg'));
 expect(within(section).queryByRole('alert')).toBeNull();
 expect(spies.body).toHaveBeenCalledTimes(2);
 for(const spy of [spies.week,spies.today,spies.training,spies.day])expect(spy).toHaveBeenCalledTimes(1);
 expect(spies.history).not.toHaveBeenCalled();
 cleanup();vi.restoreAllMocks();
 mount({summary:new BodyError('expired',401)});
 expect((await within(await card('Progreso')).findByRole('link',{name:'Iniciar sesión'})).getAttribute('href')).toBe('/login');
});

test('hoy_follows_the_v3_recipes',async()=>{
 mount({summary:bodyOf({goal:goalOf()}),today:[{id:'s1',started_at:'2026-12-13T10:00:00Z',routine_name:'Fuerza',duration_s:3120}]});
 await card('Progreso');
 // Header: the date, the single h1 «Hoy» and the greeting right after it (product owner, 2026-12-13).
 const header=document.querySelector('.hoy-header')!;
 expect(header.firstElementChild!.className).toBe('hoy-date');
 const titles=screen.getAllByRole('heading',{level:1});expect(titles.map(title=>title.textContent)).toEqual(['Hoy']);
 expect(titles[0].nextElementSibling!.textContent).toMatch(/^Buen(os días|as tardes|as noches), Ana$/);
 // Three carved cards that navigate, in order, each with one card link around its title.
 const cards=[...document.querySelectorAll<HTMLElement>('.hoy-cards > section')];
 expect(cards.map(section=>section.querySelector('h2')!.textContent)).toEqual(['Entreno','Nutrición','Progreso']);
 for(const section of cards){
  expect(section.classList.contains('ui-card')&&section.classList.contains('ui-card--carved')).toBe(true);
  expect(section.querySelectorAll('.hoy-tile-link')).toHaveLength(1);
  expect(section.querySelector('h2')!.closest('a')).toBe(section.querySelector('.hoy-tile-link'));
 }
 // The streak badge is a raised secondary button; today's sessions are a carved list.
 const badge=screen.getByRole('button',{name:'4 semanas'});expect(badge.className).toContain('ui-button--secondary');expect(badge.getAttribute('aria-haspopup')).toBe('dialog');
 const day=within(screen.getByRole('region',{name:'Sesiones de hoy'}));
 expect(day.getByRole('list').className).toContain('ui-card--carved');expect(day.getByRole('listitem').className).toContain('ui-list-row');
 // Stacked below 1024 px, one row of three from there; text only in text, action or attention roles.
 const css=readCss('app/hoy/hoy.css');
 expect(css.rules('.hoy-cards',{media:null})).toContainEqual(expect.objectContaining({'grid-template-columns':'minmax(0, 1fr)'}));
 expect(css.rules('.hoy-cards',{media:'(min-width: 1024px)'})).toContainEqual(expect.objectContaining({'grid-template-columns':'repeat(3, minmax(0, 1fr))'}));
 const colors=new Set(['var(--text-primary)','var(--text-secondary)','var(--text-tertiary)','var(--action-text)','var(--attention-text)','inherit']);
 for(const declaration of css.declarations.filter(item=>item.prop==='color'))expect(colors.has(declaration.value),declaration.value).toBe(true);
 expect(css.declarations.filter(item=>item.value.includes('--surface-sunken'))).toEqual([]);
 expect(css.declarations.filter(item=>item.prop.startsWith('overflow')&&/scroll|auto/.test(item.value))).toEqual([]);
});
