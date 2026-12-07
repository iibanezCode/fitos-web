import {afterEach,expect,test,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {SessionHistory} from '../app/history/SessionHistory';
import {history,HistoryError} from '../app/history/api';
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:'ready',profile:{timezone:'Europe/Madrid',units:'kg'}}),useUnits:()=> 'kg'}));
afterEach(()=>{vi.restoreAllMocks();cleanup();});
test('history_shows_empty_error_and_retries',async()=>{
 const list=vi.spyOn(history,'list').mockResolvedValue([] as never);list.mockResolvedValueOnce({items:[],next_cursor:null});render(<SessionHistory/>);expect(await screen.findByText('Aún no hay sesiones terminadas')).toBeTruthy();cleanup();
 list.mockRejectedValueOnce(new HistoryError('network_error')).mockResolvedValueOnce({items:[],next_cursor:null});render(<SessionHistory/>);await screen.findByRole('alert');fireEvent.click(screen.getByRole('button',{name:'Volver a cargar'}));expect(await screen.findByText('Aún no hay sesiones terminadas')).toBeTruthy();
});
test('history_keeps_rows_after_next_page_failure',async()=>{
 const item={id:'a',started_at:'2026-12-07T10:00:00Z',routine_name:'Fuerza',duration_s:60,sets:3,volume_kg:200};vi.spyOn(history,'list').mockResolvedValueOnce({items:[item],next_cursor:'next'}).mockRejectedValueOnce(new Error('later')).mockResolvedValueOnce({items:[{...item,id:'b'}],next_cursor:null});
 render(<SessionHistory/>);await screen.findByText('Fuerza');fireEvent.click(screen.getByRole('button',{name:'Cargar más'}));await screen.findByRole('alert');expect(screen.getByText('Fuerza')).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Reintentar'}));await waitFor(()=>expect(screen.getAllByText('Fuerza')).toHaveLength(2));
});
