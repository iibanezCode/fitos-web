import {afterEach,expect,test,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {SessionHistory} from '../app/history/SessionHistory';
import {history,HistoryError} from '../app/history/api';
const profileState=vi.hoisted(()=>({status:'ready' as 'ready'|'loading'|'error',profile:{timezone:'Europe/Madrid',units:'kg' as 'kg'|'lb'} as {timezone:string;units:'kg'|'lb'}|null}));
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>profileState,useUnits:()=>profileState.profile?.units??null}));
afterEach(()=>{vi.restoreAllMocks();profileState.status='ready';profileState.profile={timezone:'Europe/Madrid',units:'kg'};cleanup();});
test('history_shows_empty_error_and_retries',async()=>{
 const list=vi.spyOn(history,'list').mockResolvedValue([] as never);list.mockResolvedValueOnce({items:[],next_cursor:null});render(<SessionHistory/>);expect(await screen.findByText('Aún no hay sesiones terminadas')).toBeTruthy();cleanup();
 list.mockRejectedValueOnce(new HistoryError('network_error')).mockResolvedValueOnce({items:[],next_cursor:null});render(<SessionHistory/>);await screen.findByRole('alert');fireEvent.click(screen.getByRole('button',{name:'Volver a cargar'}));expect(await screen.findByText('Aún no hay sesiones terminadas')).toBeTruthy();
});
test('history_keeps_rows_after_next_page_failure',async()=>{
 const item={id:'a',started_at:'2026-12-07T10:00:00Z',routine_name:'Fuerza',duration_s:60,sets:3,volume_kg:200};vi.spyOn(history,'list').mockResolvedValueOnce({items:[item],next_cursor:'next'}).mockRejectedValueOnce(new Error('later')).mockResolvedValueOnce({items:[{...item,id:'b'}],next_cursor:null});
 render(<SessionHistory/>);await screen.findByText('Fuerza');fireEvent.click(screen.getByRole('button',{name:'Cargar más'}));await screen.findByRole('alert');expect(screen.getByText('Fuerza')).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Reintentar'}));await waitFor(()=>expect(screen.getAllByText('Fuerza')).toHaveLength(2));
});

test('history_waits_for_profile_before_grouping',async()=>{
 profileState.status='loading';profileState.profile=null;const list=vi.spyOn(history,'list').mockResolvedValue({items:[{id:'one',started_at:'2026-12-06T23:30:00Z',routine_name:'Fuerza',duration_s:60,sets:1,volume_kg:100}],next_cursor:null});
 const view=render(<SessionHistory/>);expect(screen.getByRole('status').textContent).toContain('Cargando');expect(list).not.toHaveBeenCalled();expect(screen.queryByRole('heading',{level:3})).toBeNull();
 profileState.status='ready';profileState.profile={timezone:'Europe/Madrid',units:'kg'};view.rerender(<SessionHistory/>);await screen.findByText('Fuerza');expect(list).toHaveBeenCalledTimes(1);expect(screen.getByText(/7 dic 2026/)).toBeTruthy();
});
test('history_falls_back_to_madrid_and_kg_after_profile_error',async()=>{
 profileState.status='error';profileState.profile=null;vi.spyOn(history,'list').mockResolvedValue({items:[{id:'one',started_at:'2026-12-06T23:30:00Z',routine_name:'Fuerza',duration_s:60,sets:1,volume_kg:100}],next_cursor:null});
 render(<SessionHistory/>);await screen.findByText('Fuerza');expect(screen.getByText(/7 dic 2026/)).toBeTruthy();expect(screen.getByText('1 series · 100 kg')).toBeTruthy();
});
test('history_formats_volume_in_profile_units',async()=>{
 profileState.profile={timezone:'Europe/Madrid',units:'lb'};vi.spyOn(history,'list').mockResolvedValue({items:[{id:'one',started_at:'2026-12-07T10:00:00Z',routine_name:'Fuerza',duration_s:60,sets:1,volume_kg:100}],next_cursor:null});
 render(<SessionHistory/>);await screen.findByText('Fuerza');expect(screen.getByText('1 series · 220.5 lb')).toBeTruthy();
});
test('history_401_has_login_link_without_retry',async()=>{
 vi.spyOn(history,'list').mockRejectedValue(new HistoryError('expired',401));render(<SessionHistory/>);expect(await screen.findByRole('link',{name:'Iniciar sesión'})).toBeTruthy();expect(screen.queryByRole('button',{name:'Volver a cargar'})).toBeNull();
});
