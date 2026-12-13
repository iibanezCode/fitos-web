import {afterEach,expect,test,vi} from 'vitest';
import {createElement} from 'react';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {readCss} from './style-helper';
import {history} from '../app/history/api';
import {SessionHistory} from '../app/history/SessionHistory';
import {SessionDetail} from '../app/history/SessionDetail';
const replace=vi.fn();vi.mock('next/navigation',()=>({useRouter:()=>({replace})}));
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:'ready',profile:{timezone:'Europe/Madrid',units:'kg'}}),useUnits:()=> 'kg'}));
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();replace.mockClear();document.cookie='fitos_csrf=; Max-Age=0';cleanup();});
const cardio={id:'c1',started_at:'2026-12-11T09:00:00Z',routine_name:'Cardio 11 dic',free:true,kind:'cardio' as const,duration_s:1920,sets:null,volume_kg:null,distance_km:5,pace_s_per_km:384};
const strength={id:'s1',started_at:'2026-12-10T09:00:00Z',routine_name:'Torso A',free:false,kind:'strength' as const,duration_s:3600,sets:12,volume_kg:3600,distance_km:null,pace_s_per_km:null};
const entry=(over:object={})=>({exercise_id:'e1',slug:'correr',name:'Correr',custom:false,archived:false,duration_s:1500,distance_km:5,avg_hr:150,notes:'Rodaje suave',pace_s_per_km:300,...over});
const detailOf=(over:object={})=>({id:'c1',kind:'cardio',routine_id:null,routine_name:'Cardio 11 dic',free:true,started_at:'2026-12-11T09:00:00Z',finished_at:'2026-12-11T09:35:00Z',duration_s:2100,sets:null,volume_kg:null,distance_km:5,pace_s_per_km:300,exercises:[],entries:[entry(),entry({exercise_id:'e2',slug:'caminar',name:'Caminar',duration_s:600,distance_km:null,avg_hr:null,notes:null,pace_s_per_km:null})],...over});
test('history_lists_cardio_and_strength_sessions_together',async()=>{
 const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({items:[{...cardio,duration_s:1800,pace_s_per_km:360},strength],next_cursor:null})));vi.stubGlobal('fetch',fetcher);
 const page=await history.list();
 expect(fetcher.mock.calls[0][0]).toBe('/api/sessions');expect(page.items.map(i=>i.id)).toEqual(['c1','s1']);
 expect(page.items[0]).toMatchObject({kind:'cardio',duration_s:1800,sets:null,volume_kg:null,distance_km:5,pace_s_per_km:360});
 expect(page.items[1]).toMatchObject({kind:'strength',sets:12,volume_kg:3600,distance_km:null,pace_s_per_km:null});
 const lock=readFileSync('contracts.lock','utf8'),sha='bbb72c675b598753e9e7b79068345378d3a710e6008041964755a87295c2667b';
 expect(createHash('sha256').update(readFileSync('contracts/history-api.md')).digest('hex')).toBe(sha);
 expect(lock).toContain('history-api.md:\n    revision: 2a1b0928c45809de9ffe3207060304ffecc4f0b5\n    sha256: '+sha);
});
test('the_cardio_row_shows_duration_distance_and_pace',async()=>{
 vi.spyOn(history,'list').mockResolvedValue({items:[cardio,strength],next_cursor:null});
 render(createElement(SessionHistory));const row=(await screen.findByRole('heading',{name:'Cardio 11 dic'})).closest('li')!;
 expect(within(row).getByText('Cardio')).toBeTruthy();expect(within(row).getByText('32 min')).toBeTruthy();expect(within(row).getByText('5,00 km')).toBeTruthy();expect(within(row).getByText('6:24 min/km')).toBeTruthy();expect(row.textContent).not.toMatch(/series|kg/);
 const other=screen.getByRole('heading',{name:'Torso A'}).closest('li')!;expect(other.textContent).toContain('12 series · 3600 kg');expect(other.textContent).not.toContain('Cardio');
 expect(screen.getAllByRole('heading',{level:3}).map(n=>n.textContent)).toHaveLength(1);
});
test('a_cardio_row_without_distance_shows_only_the_duration',async()=>{
 const item={...cardio,id:'c2',routine_name:'Elíptica 10 dic',duration_s:2700,distance_km:null,pace_s_per_km:null};
 vi.spyOn(history,'list').mockResolvedValue({items:[item],next_cursor:null});
 const view=render(createElement(SessionHistory));const row=(await screen.findByRole('heading',{name:'Elíptica 10 dic'})).closest('li')!;
 expect(within(row).getByText('Cardio')).toBeTruthy();expect(within(row).getByText('45 min')).toBeTruthy();expect(row.textContent).not.toMatch(/km|min\/km|Sin distancia|\b0\b/);
 view.unmount();vi.spyOn(history,'get').mockResolvedValue(detailOf({id:'c2',routine_name:'Elíptica 10 dic',duration_s:2700,distance_km:null,pace_s_per_km:null,entries:[entry({duration_s:2700,distance_km:null,pace_s_per_km:null})]}) as never);
 render(createElement(SessionDetail,{id:'c2'}));expect(await screen.findByText('Sin distancia')).toBeTruthy();
});
test('the_detail_of_a_cardio_session_shows_its_entries',async()=>{
 vi.spyOn(history,'get').mockResolvedValue(detailOf() as never);
 render(createElement(SessionDetail,{id:'c1'}));expect(await screen.findByRole('heading',{level:1,name:'Cardio 11 dic'})).toBeTruthy();
 expect(screen.getByText(/11 dic 2026/)).toBeTruthy();
 const stats=screen.getByText('Duración').closest('dl')!;expect(stats.textContent).toContain('35 min');expect(stats.textContent).toContain('5,00 km');expect(stats.textContent).toContain('5:00 min/km');
 const items=screen.getAllByRole('listitem');expect(items).toHaveLength(2);
 expect(items[0].textContent).toBe('1. Correr25 min · 5,00 km · 5:00 min/km · 150 ppmRodaje suave');
 expect(items[1].textContent).toBe('2. Caminar10 min · Sin registro · Sin registro · Sin registro');
 expect(screen.queryByText(/series|Volumen/)).toBeNull();
});
test('deleting_a_cardio_session_asks_for_confirmation',async()=>{
 vi.spyOn(history,'get').mockResolvedValue(detailOf() as never);
 document.cookie='fitos_csrf=token%20csrf';const fetcher=vi.fn().mockResolvedValue(new Response(null,{status:204}));vi.stubGlobal('fetch',fetcher);
 render(createElement(SessionDetail,{id:'c1'}));fireEvent.click(await screen.findByRole('button',{name:'Eliminar sesión'}));
 const dialog=screen.getByRole('dialog');expect(dialog.textContent).toContain('Desaparecerá del Historial y de las cifras de la semana');expect(dialog.textContent).not.toContain('Última vez');expect(fetcher).not.toHaveBeenCalled();
 fireEvent.click(within(dialog).getByRole('button',{name:'Cancelar'}));expect(fetcher).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Eliminar sesión'}));fireEvent.click(screen.getByRole('dialog').querySelector('button:last-of-type')!);
 await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(1));expect(fetcher.mock.calls[0][0]).toBe('/api/sessions/c1');expect(fetcher.mock.calls[0][1]).toMatchObject({method:'DELETE'});expect(replace).toHaveBeenCalledWith('/app/entreno?segmento=sesiones');
});
test('the_cardio_history_screens_work_at_three_widths',async()=>{
 const css=readCss('app/history/history.css');
 for(const rule of ['.history-kind','.history-figures','.history-stats'])expect(css.uses(rule),rule).toBe(true);
 expect(css.colors('hex')).toEqual([]);expect(css.colors('rgb')).toEqual([]);
 expect(css.lengths(['width','min-width'],{places:['declaration']}).filter(length=>['px','rem'].includes(length.unit))).toEqual([]);
 expect(readCss('app/ui/ui.css').rules('.ui-button',{media:null,match:'exact'})).toContainEqual(expect.objectContaining({'min-height':'var(--control-height)'}));expect(css.declarations.some(d=>d.prop==='overflow-wrap'&&d.value==='anywhere')).toBe(true);expect(css.atRules).toContain('@media (max-width: 767px)');expect(css.tokens().length).toBeGreaterThan(0);
 // The history buttons and links are shared Buttons, 44 px through --control-height.
 const controls=()=>[...document.querySelectorAll('a, button')];
 vi.spyOn(history,'list').mockResolvedValue({items:[cardio,strength],next_cursor:'n2'});
 const list=render(createElement(SessionHistory));await screen.findByRole('heading',{name:'Cardio 11 dic'});
 expect(controls().length).toBeGreaterThan(2);expect(controls().filter(control=>!control.classList.contains('ui-button'))).toEqual([]);
 list.unmount();vi.spyOn(history,'get').mockResolvedValue(detailOf() as never);
 render(createElement(SessionDetail,{id:'c1'}));await screen.findByRole('heading',{level:1,name:'Cardio 11 dic'});
 expect(controls().length).toBeGreaterThan(0);expect(controls().filter(control=>!control.classList.contains('ui-button'))).toEqual([]);
});
