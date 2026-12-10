import {afterEach,expect,test,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {WeekProgress} from '../app/progress/WeekProgress';
import {progress,ProgressError} from '../app/progress/api';
import {history,HistoryError} from '../app/history/api';
const profile=vi.hoisted(()=>({status:'ready' as 'ready'|'loading'|'error',value:{timezone:'Europe/Madrid',units:'kg' as 'kg'|'lb'} as {timezone:string;units:'kg'|'lb'}|null}));
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:profile.status,profile:profile.value}),useUnits:()=>profile.value?.units??null}));
const week={week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:100};
afterEach(()=>{vi.restoreAllMocks();cleanup();profile.status='ready';profile.value={timezone:'Europe/Madrid',units:'kg'};});
test('progreso_shows_the_weekly_entreno_segment',async()=>{
 vi.spyOn(progress,'week').mockResolvedValue(week);vi.spyOn(progress,'target').mockResolvedValue({sessions_per_week:3,next:{sessions_per_week:4,effective_from:'2026-12-14'}});const list=vi.spyOn(history,'list');render(<WeekProgress/>);
 expect(await screen.findByText('100 kg')).toBeTruthy();expect(screen.getByText(/Objetivo: 3 sesiones por semana/).textContent).toMatch(/Desde el lunes, 14 de diciembre: 4 sesiones por semana/);expect(screen.queryByRole('button')).toBeNull();expect(screen.queryByRole('link',{name:/objetivo/i})).toBeNull();expect(screen.getByText('2')).toBeTruthy();expect(screen.getByText(/7 dic.*13 dic/)).toBeTruthy();expect(screen.getByRole('heading',{name:'Entreno'})).toBeTruthy();expect(list).not.toHaveBeenCalled();expect(screen.queryByText(/racha|cuerpo|nutrición/i)).toBeNull();
});
test('progreso_handles_empty_loading_error_and_units',async()=>{
 vi.spyOn(progress,'target').mockRejectedValue(new Error('offline'));
 profile.status='loading';profile.value=null;const weekCall=vi.spyOn(progress,'week').mockResolvedValue({...week,sessions:0,volume_kg:0});const list=vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});
 const view=render(<WeekProgress/>);expect(weekCall).not.toHaveBeenCalled();profile.status='ready';profile.value={timezone:'Europe/Madrid',units:'kg'};view.rerender(<WeekProgress/>);expect(await screen.findByText('Aún no hay progreso')).toBeTruthy();expect(screen.getByRole('link',{name:'Ver entrenos'}).getAttribute('href')).toBe('/app/entreno?segmento=sesiones');
 cleanup();list.mockResolvedValue({items:[{id:'a',started_at:'x',duration_s:1,sets:1,volume_kg:1}],next_cursor:null});render(<WeekProgress/>);expect(await screen.findByText('Sin sesiones esta semana')).toBeTruthy();
 cleanup();weekCall.mockRejectedValueOnce(new ProgressError('network_error')).mockResolvedValueOnce(week);render(<WeekProgress/>);await screen.findByRole('alert');fireEvent.click(screen.getByRole('button',{name:'Actualizar progreso'}));expect(await screen.findByText('100 kg')).toBeTruthy();
 cleanup();weekCall.mockRejectedValueOnce(new ProgressError('expired',401));render(<WeekProgress/>);expect(await screen.findByRole('link',{name:'Iniciar sesión'})).toBeTruthy();expect(screen.queryByRole('button',{name:'Actualizar progreso'})).toBeNull();
 cleanup();profile.status='error';profile.value=null;weekCall.mockResolvedValue({...week,sessions:1});render(<WeekProgress/>);expect(await screen.findByText('100 kg')).toBeTruthy();
 cleanup();profile.status='ready';profile.value={timezone:'Europe/Madrid',units:'lb'};render(<WeekProgress/>);await waitFor(()=>expect(screen.getByText('220,5 lb')).toBeTruthy());
});
test('progreso_retries_failed_history_and_handles_its_401',async()=>{
 vi.spyOn(progress,'week').mockResolvedValue({...week,sessions:0,volume_kg:0});
 const list=vi.spyOn(history,'list').mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({items:[],next_cursor:null});
 render(<WeekProgress/>);await screen.findByRole('alert');expect(screen.queryByText('Aún no hay progreso')).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Actualizar progreso'}));expect(await screen.findByText('Aún no hay progreso')).toBeTruthy();expect(list).toHaveBeenCalledTimes(2);
 cleanup();list.mockRejectedValueOnce(new HistoryError('expired',401));render(<WeekProgress/>);expect(await screen.findByRole('link',{name:'Iniciar sesión'})).toBeTruthy();expect(screen.queryByRole('button',{name:'Actualizar progreso'})).toBeNull();
});
