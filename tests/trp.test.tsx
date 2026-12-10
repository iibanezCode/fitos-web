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
