import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {Hoy} from '../app/hoy/Hoy';
import {progress,ProgressError} from '../app/progress/api';
import {history} from '../app/history/api';
import {bodyApi} from '../app/progress/body-api';
const profile=vi.hoisted(()=>({status:'ready' as 'ready'|'loading'|'error',value:{display_name:'Ana',timezone:'Europe/Madrid',units:'kg' as 'kg'|'lb'} as {display_name:string;timezone:string;units:'kg'|'lb'}|null}));
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:profile.status,profile:profile.value}),useUnits:()=>profile.value?.units??null}));
const week={week_start:'2026-12-07',week_end:'2026-12-13',sessions:0,volume_kg:0};
beforeEach(()=>{vi.spyOn(progress,'training').mockRejectedValue(new ProgressError('network_error'));vi.spyOn(bodyApi,'summary').mockResolvedValue({from:'2026-09-12',to:'2026-12-10',count:0,latest:null,change_kg:null,trend:null,trend_window_days:null,waist_chart:false,delta_14d_kg:null});});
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
